// Preloaded only by capture.test.js: simulate the installed browser at its process/DevTools boundary.
// This checks the shipped CLI's failure handling; it is not evidence of a real browser capture.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { EventEmitter } = require("node:events");
const { PassThrough } = require("node:stream");
const { deflateSync } = require("node:zlib");
const cp = require("node:child_process");
const mode = process.env.DECISIONFLOW_CAPTURE_CASE;
const width = 640, height = 480;

function chunk(type, data) {
  const tag = Buffer.from(type), bytes = Buffer.concat([tag, data]);
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  const length = Buffer.alloc(4), sum = Buffer.alloc(4);
  length.writeUInt32BE(data.length); sum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, bytes, sum]);
}
function picture(w, h) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(w); header.writeUInt32BE(h, 4); header[8] = 8; header[9] = 2;
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.alloc((w * 3 + 1) * h))), chunk("IEND", Buffer.alloc(0))]);
}

cp.spawnSync = (_, args) => {
  assert.ok(args.includes("--headless=new"));
  if (args.includes("--dump-dom")) return { status: 0, stdout: '<html data-decisionflow="ready" data-size="640x480"></html>' };
  const pdf = args.find(a => a.startsWith("--print-to-pdf="));
  assert.ok(pdf);
  fs.writeFileSync(pdf.slice("--print-to-pdf=".length), "synthetic PDF");
  return { status: mode === "pdf-error" ? 1 : 0 };
};
cp.spawn = (_, args, options) => {
  assert.ok(args.includes("--remote-debugging-pipe"));
  assert.ok(!args.some(a => /remote-debugging-port|no-sandbox/.test(a)));
  assert.deepEqual(options.stdio, ["ignore", "ignore", "pipe", "pipe", "pipe"]);
  const child = new EventEmitter();
  child.stderr = new PassThrough();
  child.stdio = [null, null, child.stderr, new PassThrough(), new PassThrough()];
  const close = () => child.emit("close", 0);
  child.kill = () => { setImmediate(close); };
  let incoming = "";
  child.stdio[3].setEncoding("utf8");
  child.stdio[3].on("data", part => {
    incoming += part;
    let end;
    while ((end = incoming.indexOf("\0")) >= 0) {
      const message = JSON.parse(incoming.slice(0, end));
      incoming = incoming.slice(end + 1);
      setImmediate(() => {
        let result = {}, error;
        switch (message.method) {
          case "Target.createTarget": result = { targetId: "target" }; break;
          case "Target.attachToTarget": assert.equal(message.params.flatten, true); result = { sessionId: "session" }; break;
          case "Emulation.setDeviceMetricsOverride":
            assert.deepEqual(message.params, { width, height, deviceScaleFactor: 2, mobile: false }); break;
          case "Page.navigate":
            result = { frameId: "frame", loaderId: "map-loader" };
            child.stdio[4].write(JSON.stringify({ method: "Page.lifecycleEvent", sessionId: "session",
              params: { name: "load", loaderId: "map-loader" } }) + "\0");
            break;
          case "Runtime.evaluate":
            result = { result: { value: { state: "ready", size: "640x480", viewport: [width, height, 2],
              inside: true, board: [0, 0, width, height], footer: "Synthetic footer", title: true } } };
            if (mode === "viewport") result.result.value.viewport[1] -= 1;
            if (mode === "footer") result.result.value.footer = "";
            break;
          case "Page.captureScreenshot": {
            assert.equal(message.sessionId, "session");
            assert.deepEqual(message.params, { format: "png", fromSurface: true, captureBeyondViewport: true,
              clip: { x: 0, y: 0, width, height, scale: 1 } });
            if (mode === "closed") { close(); return; }
            if (mode === "protocol-error") error = { message: "Synthetic capture refusal" };
            let png = picture(width * 2 + (mode === "size" ? 2 : 0), height * 2);
            if (mode === "truncated") png = png.subarray(0, -12);
            result = { data: png.toString("base64") };
            break;
          }
        }
        // Interleaved event and fragmented replies exercise pipe framing without relying on chunk boundaries.
        const response = JSON.stringify({ method: "Synthetic.event" }) + "\0" + JSON.stringify({ id: message.id, result, error }) + "\0";
        child.stdio[4].write(response.slice(0, 9));
        child.stdio[4].write(response.slice(9));
        if (message.method === "Browser.close") setImmediate(close);
      });
    }
  });
  return child;
};
