/* PNG export using the installed Chrome/Edge's DevTools pipe. No network port, window-border guesses,
   image resizing or dependencies. Node 18+. Kept out of the page: this is only used by cli.js print. */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

module.exports = async function capture(browser, url, size) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-capture-"));
  const child = spawn(browser, ["--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars",
    "--remote-debugging-pipe", "--user-data-dir=" + profile, "about:blank"],
  { stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"], windowsHide: true });
  let next = 0, buffer = "", failure = null, exited = false, diagnostic = "";
  const pending = new Map();
  const loaded = new Set();
  function fail(error) {
    failure = failure || error;
    for (const entry of pending.values()) { clearTimeout(entry.timer); entry.reject(failure); }
    pending.clear();
  }
  const closed = new Promise((resolve) => child.once("close", (code) => {
    exited = true;
    fail(new Error("The capture browser closed (" + code + ")." + (diagnostic ? " " + diagnostic.trim() : "")));
    resolve();
  }));
  child.on("error", fail);
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (text) => { diagnostic = (diagnostic + text).slice(-2000); });
  child.stdio[3].on("error", fail);
  child.stdio[4].on("error", fail);
  child.stdio[4].setEncoding("utf8");
  child.stdio[4].on("data", (part) => {
    buffer += part;
    let end;
    while ((end = buffer.indexOf("\0")) >= 0) {
      const text = buffer.slice(0, end);
      buffer = buffer.slice(end + 1);
      let message;
      try { message = JSON.parse(text); } catch (e) { fail(new Error("The browser sent an unreadable capture reply.")); return; }
      // Navigation can finish before Page.navigate's reply reaches the pipe. Remember the loader's
      // load event, never an earlier about:blank event, before evaluating the map's document.
      let key = message.id;
      if (message.method === "Page.lifecycleEvent" && message.params.name === "load") {
        key = "load:" + message.sessionId + ":" + message.params.loaderId;
        loaded.add(key);
      }
      const entry = pending.get(key);
      if (!entry) continue; // Events do not answer a command.
      pending.delete(key);
      clearTimeout(entry.timer);
      if (message.error) entry.reject(new Error(message.error.message));
      else entry.resolve(message.result);
    }
  });
  function send(method, params = {}, sessionId, timeout = 20000) {
    if (failure) return Promise.reject(failure);
    return new Promise((resolve, reject) => {
      const id = ++next;
      const timer = setTimeout(() => fail(new Error("The browser did not answer " + method + ".")), timeout);
      pending.set(id, { resolve, reject, timer });
      child.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + "\0");
    });
  }
  try {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const page = (method, params) => send(method, params, sessionId);
    const [width, height] = size;
    await page("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false });
    await page("Page.enable");
    await page("Page.setLifecycleEventsEnabled", { enabled: true });
    const navigation = await page("Page.navigate", { url });
    if (navigation.errorText) throw new Error(navigation.errorText);
    if (!navigation.loaderId) throw new Error("The browser did not start the map navigation.");
    const loadKey = "load:" + sessionId + ":" + navigation.loaderId;
    if (!loaded.has(loadKey)) await new Promise((resolve, reject) => {
      const timer = setTimeout(() => fail(new Error("The map page did not finish loading.")), 20000);
      pending.set(loadKey, { resolve, reject, timer });
    });
    // Wait for this page's own font/layout verdict, then two painted frames. A viewport override is in
    // CSS pixels; the PNG is in device pixels. Check the actual viewport and the title/footer bounds too.
    const measured = await page("Runtime.evaluate", {
      awaitPromise: true, returnByValue: true,
      expression: `(async () => {
        const root = document.documentElement;
        if (!root.dataset.decisionflow) await new Promise(resolve => {
          const observer = new MutationObserver(() => {
            if (root.dataset.decisionflow) { observer.disconnect(); clearTimeout(timer); resolve(); }
          });
          const timer = setTimeout(() => { observer.disconnect(); resolve(); }, 10000);
          observer.observe(root, { attributes: true, attributeFilter: ["data-decisionflow"] });
        });
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const board = document.querySelector(".board"), foot = document.querySelector(".foot");
        const nodes = [...document.querySelectorAll(".top h1, .card, .foot")];
        const inside = nodes.every(node => {
          const r = node.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.left >= 0 && r.top >= 0 &&
            r.right <= innerWidth + 0.01 && r.bottom <= innerHeight + 0.01;
        });
        const r = board && board.getBoundingClientRect();
        return { state: root.dataset.decisionflow, size: root.dataset.size,
          viewport: [innerWidth, innerHeight, devicePixelRatio], inside,
          board: r && [r.x, r.y, Math.ceil(r.width), Math.ceil(r.height)],
          footer: foot && foot.textContent, title: !!document.querySelector(".top h1") };
      })()`
    });
    const m = measured.result && measured.result.value;
    if (measured.exceptionDetails || !m || m.state !== "ready" || m.size !== size.join("x") ||
        JSON.stringify(m.viewport) !== JSON.stringify([width, height, 2]) || !m.inside || !m.footer || !m.title ||
        JSON.stringify(m.board) !== JSON.stringify([0, 0, width, height]))
      throw new Error("The capture page did not fit the whole map, title to footer, at its declared size.");
    const shot = await page("Page.captureScreenshot", { format: "png", fromSurface: true,
      captureBeyondViewport: true, clip: { x: 0, y: 0, width, height, scale: 1 } });
    const png = Buffer.from(shot.data || "", "base64");
    if (png.length < 45 || !png.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")) ||
        png.toString("ascii", 12, 16) !== "IHDR" || png.readUInt32BE(16) !== width * 2 ||
        png.readUInt32BE(20) !== height * 2 || !png.subarray(-12).equals(Buffer.from("0000000049454e44ae426082", "hex")))
      throw new Error("The browser did not return a complete PNG at twice the map's size.");
    return png;
  } finally {
    if (!exited && !failure) { try { await send("Browser.close", {}, undefined, 5000); } catch (e) { /* close below */ } }
    if (!exited) {
      let timer;
      await Promise.race([closed, new Promise(resolve => { timer = setTimeout(resolve, 5000); })]);
      clearTimeout(timer);
      if (!exited) { child.kill(); await closed; }
    }
    fs.rmSync(profile, { recursive: true, force: true });
  }
};
