/* decisionflow: the drawing checks, as plain geometry. No page access here (no `document`), so Node's tests
   can try each check alone with made-up boxes. render.js measures the page and asks these questions. */
(function (root) {
  "use strict";

  // Where a label may sit along its line, as a share of the line's length, tried in this order.
  var LABEL_SPOTS = [0.5, 0.38, 0.62, 0.28, 0.72];

  // Do two boxes {x, y, w, h} overlap, with pad pixels of air around them?
  function hits(a, b, pad) {
    pad = pad || 0;
    return a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
  }

  /* Lines across the same column gap cross when their cards are in opposite orders on the two sides.
     Each line is { id, gap, ly, ry }: which gap (any value shared by lines in one gap), and the heights where
     it leaves the left side and meets the right side. Lines that share a card on one side meet; they do not
     cross. Returns the pairs [a, b] that cross. */
  function crossings(lines) {
    var out = [];
    for (var i = 0; i < lines.length; i++) for (var j = i + 1; j < lines.length; j++) {
      var a = lines[i], c = lines[j];
      if (a.gap !== c.gap) continue;
      var dl = a.ly - c.ly, dr = a.ry - c.ry;
      if (Math.abs(dl) < 1 || Math.abs(dr) < 1) continue;
      if (dl * dr < 0) out.push([a, c]);
    }
    return out;
  }

  /* The first free place for one label. spots: the label's box at each place along its line, in order.
     It must stay inside bounds {w, h}, and clear of every box in blocked (cards, title, footer), every label
     already placed, and every dot of every other line. Returns the free box, or null. */
  function freeSpot(spots, blocked, placed, otherDots, bounds) {
    for (var i = 0; i < spots.length; i++) {
      var box = spots[i];
      if (box.x < 0 || box.y < 0 || box.x + box.w > bounds.w || box.y + box.h > bounds.h) continue;
      if (blocked.some(function (b) { return hits(box, b, 2); })) continue;
      if (placed.some(function (q) { return hits(box, q, 2); })) continue;
      if (otherDots.some(function (d) { return hits(box, d, 1); })) continue;
      return box;
    }
    return null;
  }

  // Which box in blocked (each {id, r}) does a line's dots touch, other than its own two cards? "" if none.
  function touches(dots, blocked, own) {
    for (var i = 0; i < dots.length; i++) for (var j = 0; j < blocked.length; j++) {
      var o = blocked[j];
      if (own.indexOf(o.id) < 0 && hits(dots[i], o.r, 1)) return o.id || "the title, key or footer";
    }
    return "";
  }

  var api = { LABEL_SPOTS: LABEL_SPOTS, hits: hits, crossings: crossings, freeSpot: freeSpot, touches: touches };
  root.Decisionflow = root.Decisionflow || {};
  root.Decisionflow.layout = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
