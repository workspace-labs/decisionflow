// Independent pixel reader for Chrome/Edge's 8-bit RGB/RGBA PNGs. Node built-ins only.
const assert = require("node:assert/strict");
const { inflateSync } = require("node:zlib");

module.exports = function pixels(png) {
  assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  assert.equal(png[24], 8, "expected 8-bit PNG");
  assert.ok(png[25] === 2 || png[25] === 6, "expected RGB or RGBA PNG");
  assert.equal(png[28], 0, "expected noninterlaced PNG");
  const channels = png[25] === 6 ? 4 : 3, stride = width * channels, parts = [];
  for (let at = 8; at < png.length;) {
    const size = png.readUInt32BE(at), type = png.toString("ascii", at + 4, at + 8);
    if (type === "IDAT") parts.push(png.subarray(at + 8, at + 8 + size));
    at += size + 12;
  }
  const raw = inflateSync(Buffer.concat(parts));
  assert.equal(raw.length, (stride + 1) * height, "incomplete PNG scanlines");
  const data = Buffer.alloc(stride * height);
  const paeth = (a, b, c) => {
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    assert.ok(filter <= 4, "unknown PNG filter");
    for (let x = 0; x < stride; x++) {
      const at = y * stride + x;
      const a = x >= channels ? data[at - channels] : 0;
      const b = y ? data[at - stride] : 0, c = y && x >= channels ? data[at - stride - channels] : 0;
      const predictor = filter === 0 ? 0 : filter === 1 ? a : filter === 2 ? b : filter === 3 ? Math.floor((a + b) / 2) : paeth(a, b, c);
      data[at] = (raw[y * (stride + 1) + x + 1] + predictor) & 255;
    }
  }
  return { width, height, ink: (box) => {
    let count = 0;
    for (let y = Math.max(0, Math.floor(box[1] * 2)); y < Math.min(height, Math.ceil(box[3] * 2)); y++)
      for (let x = Math.max(0, Math.floor(box[0] * 2)); x < Math.min(width, Math.ceil(box[2] * 2)); x++) {
        const at = (y * width + x) * channels;
        if (data[at] < 150 && data[at + 1] < 150 && data[at + 2] < 160 && (channels === 3 || data[at + 3] > 200)) count++;
      }
    return count;
  } };
};
