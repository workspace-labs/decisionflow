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
  function freeSpot(spots, blocked, placed, otherDots, bounds, otherInk) {
    for (var i = 0; i < spots.length; i++) {
      var box = spots[i];
      if (box.x < 0 || box.y < 0 || box.x + box.w > bounds.w || box.y + box.h > bounds.h) continue;
      if (blocked.some(function (b) { return hits(box, b, 2); })) continue;
      if (placed.some(function (q) { return hits(box, q, 2); })) continue;
      if (otherDots.some(function (d) { return hits(box, d, 1); })) continue;
      if (otherInk && otherInk.some(function (stroke) { return inkTouchesBox(stroke, box); })) continue;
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

  function pointDistance(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], length2 = dx * dx + dy * dy;
    var t = length2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length2)) : 0;
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }

  function midpoint(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }

  /* The SVG paints these same Rough.js operations. Each cubic sits in its control points' convex hull,
     so if both controls are within 0.35 px of the chord, the whole curve is too. Cover that chord with
     the deviation plus the full radius of the round stroke. Split less flat cubics in half and repeat.
     Checking the whole stroke for a dashed path also covers every dash, conservatively. */
  function strokePieces(ops, width) {
    var pieces = [], start;
    function piece(a, b, radius) {
      var box = { x: Math.min(a[0], b[0]) - radius, y: Math.min(a[1], b[1]) - radius,
        w: Math.abs(b[0] - a[0]) + 2 * radius, h: Math.abs(b[1] - a[1]) + 2 * radius };
      pieces.push({ a: a, b: b, radius: radius, box: box });
    }
    function cubic(a, c, d, b) {
      var deviation = Math.max(pointDistance(c, a, b), pointDistance(d, a, b));
      if (deviation <= 0.35) { piece(a, b, width / 2 + deviation); return; }
      var ac = midpoint(a, c), cd = midpoint(c, d), db = midpoint(d, b);
      var acd = midpoint(ac, cd), cdb = midpoint(cd, db), middle = midpoint(acd, cdb);
      cubic(a, ac, acd, middle);
      cubic(middle, cdb, db, b);
    }
    ops.forEach(function (op) {
      var d = op.data;
      if (op.op === "move") { start = d; return; }
      var end = d.slice(-2);
      if (op.op === "bcurveTo") cubic(start, d.slice(0, 2), d.slice(2, 4), end);
      else piece(start, end, width / 2);
      start = end;
    });
    return pieces;
  }

  // Clip the chord to the box expanded by the stroke radius. Square corners safely overestimate contact.
  function inkTouchesBox(stroke, box) {
    return stroke.some(function (p) {
      var lo = 0, hi = 1;
      return [ [box.x, box.w], [box.y, box.h] ].every(function (axis, i) {
        var from = p.a[i], delta = p.b[i] - from;
        var min = axis[0] - p.radius, max = axis[0] + axis[1] + p.radius;
        if (!delta) return from >= min && from <= max;
        var t1 = (min - from) / delta, t2 = (max - from) / delta;
        lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2));
        return lo <= hi;
      });
    });
  }

  function side(a, b, p) { return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); }

  function inkMeets(first, second) {
    return first.some(function (p) {
      return second.some(function (q) {
        if (!hits(p.box, q.box, 0.001)) return false;
        if (side(p.a, p.b, q.a) * side(p.a, p.b, q.b) < 0 &&
            side(q.a, q.b, p.a) * side(q.a, q.b, p.b) < 0) return true;
        return Math.min(pointDistance(p.a, q.a, q.b), pointDistance(p.b, q.a, q.b),
          pointDistance(q.a, p.a, p.b), pointDistance(q.b, p.a, p.b)) <= p.radius + q.radius;
      });
    });
  }

  var api = { LABEL_SPOTS: LABEL_SPOTS, hits: hits, crossings: crossings, freeSpot: freeSpot, touches: touches,
    strokePieces: strokePieces, inkTouchesBox: inkTouchesBox, inkMeets: inkMeets };
  root.Decisionflow = root.Decisionflow || {};
  root.Decisionflow.layout = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
