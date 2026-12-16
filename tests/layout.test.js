// The drawing checks as plain geometry, each tried alone with made-up boxes, so switching one check off fails
// its own test (Codex review 1, F12).
const test = require("node:test");
const assert = require("node:assert/strict");
const layout = require("../skills/decisionflow/assets/template/decisionflow/layout.js");

const box = (x, y, w, h) => ({ x, y, w, h });
const bounds = { w: 1000, h: 1000 };

test("hits: overlap, touching within the pad, and clear", () => {
  assert.ok(layout.hits(box(0, 0, 10, 10), box(5, 5, 10, 10)));
  assert.ok(layout.hits(box(0, 0, 10, 10), box(11, 0, 10, 10), 2));
  assert.ok(!layout.hits(box(0, 0, 10, 10), box(13, 0, 10, 10), 2));
});

test("crossings: opposite orders cross; same order, a shared card or another gap do not", () => {
  const a = { gap: 1, ly: 100, ry: 300 }, b = { gap: 1, ly: 300, ry: 100 };
  assert.equal(layout.crossings([a, b]).length, 1);
  assert.equal(layout.crossings([a, { gap: 1, ly: 300, ry: 400 }]).length, 0);
  assert.equal(layout.crossings([a, { gap: 1, ly: 100, ry: 50 }]).length, 0);       // they share the left card: they meet
  assert.equal(layout.crossings([a, { gap: 2, ly: 300, ry: 100 }]).length, 0);
});

test("freeSpot: the first place that covers nothing", () => {
  const spots = [box(100, 100, 50, 20), box(100, 200, 50, 20)];
  assert.deepEqual(layout.freeSpot(spots, [], [], [], bounds), spots[0]);
});

test("freeSpot: a place on a card is skipped, and none left is null", () => {
  const spots = [box(100, 100, 50, 20), box(100, 200, 50, 20)];
  assert.deepEqual(layout.freeSpot(spots, [box(90, 90, 80, 40)], [], [], bounds), spots[1]);
  assert.equal(layout.freeSpot(spots, [box(0, 0, 500, 500)], [], [], bounds), null);
});

test("freeSpot: a place on another label is skipped, and none left is null", () => {
  const spots = [box(100, 100, 50, 20), box(100, 200, 50, 20)];
  assert.deepEqual(layout.freeSpot(spots, [], [box(110, 105, 50, 20)], [], bounds), spots[1]);
  assert.equal(layout.freeSpot(spots, [], [box(110, 105, 50, 20), box(110, 205, 50, 20)], [], bounds), null);
});

test("freeSpot: a place on another line is skipped, and none left is null", () => {
  const spots = [box(100, 100, 50, 20), box(100, 200, 50, 20)];
  const dot = (x, y) => box(x - 1, y - 1, 2, 2);
  assert.deepEqual(layout.freeSpot(spots, [], [], [dot(120, 110)], bounds), spots[1]);
  assert.equal(layout.freeSpot(spots, [], [], [dot(120, 110), dot(120, 210)], bounds), null);
});

test("freeSpot: a place past the board's edge is skipped", () => {
  const spots = [box(-5, 100, 50, 20), box(980, 200, 50, 20), box(100, 990, 50, 20), box(100, 300, 50, 20)];
  assert.deepEqual(layout.freeSpot(spots, [], [], [], bounds), spots[3]);
});

test("touches: a line over another card is named; its own two cards are not", () => {
  const dots = [box(49, 49, 2, 2), box(149, 49, 2, 2)];
  const blocked = [{ id: "a", r: box(0, 0, 60, 100) }, { id: "c", r: box(140, 0, 60, 100) }];
  assert.equal(layout.touches(dots, blocked, ["a", "b"]), "c");
  assert.equal(layout.touches(dots, blocked, ["a", "c"]), "");
  assert.equal(layout.touches([box(149, 49, 2, 2)], [{ id: "", r: box(140, 0, 60, 100) }], ["a", "b"]), "the title, key or footer");
});
