/* decisionflow: draws the map read by model.js, or the list of reasons it cannot be drawn.
   The only file that touches the page. Every piece of text is set with textContent, never as markup. */
(function () {
  "use strict";

  var model = window.Decisionflow.model;
  var NS = "http://www.w3.org/2000/svg";
  // Where a label may sit along its line, tried in this order until it covers nothing.
  var LABEL_SPOTS = [0.5, 0.38, 0.62, 0.28, 0.72];

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null && text !== "") e.textContent = text;
    return e;
  }
  function svg(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }

  function finish(state) { document.documentElement.setAttribute("data-decisionflow", state); }

  function refuse(problems) {
    document.title = "Map refused";
    var box = el("main", "refused");
    box.appendChild(el("h1", "", "This map cannot be drawn yet"));
    box.appendChild(el("p", "", "Fix these lines in the text copy, then open the page again:"));
    var ol = el("ol", "problems");
    problems.forEach(function (p) { ol.appendChild(el("li", "", p)); });
    box.appendChild(ol);
    document.body.appendChild(box);
    finish("refused");
  }

  function card(k) {
    var c = el("article", "card " + k.kind);
    c.id = "card-" + k.id;
    var top = el("div", "k");
    top.appendChild(el("span", "word", model.word(k)));
    top.appendChild(el("span", "from", k.from));
    c.appendChild(top);
    c.appendChild(el("h3", "", k.title));
    k.was.forEach(function (old) { var w = el("p", "was"); w.appendChild(el("b", "", "Was: ")); w.appendChild(document.createTextNode(old)); c.appendChild(w); });
    if (k.why) c.appendChild(el("p", "why", k.why));
    if (k.when || k.see) {
      var f = el("div", "f");
      if (k.when) f.appendChild(el("span", "", k.when));
      if (k.see) f.appendChild(el("span", "see", "See: " + k.see));
      c.appendChild(f);
    }
    return c;
  }

  function key() {
    var k = el("div", "key");
    [["start", "The idea"], ["decision", "Decision"], ["changed", "Changed"], ["not", "Not doing"], ["later", "Later"], ["open", "Still open"]]
      .forEach(function (p) { var s = el("span"); s.appendChild(el("i", p[0])); s.appendChild(document.createTextNode(p[1])); k.appendChild(s); });
    return k;
  }

  function board(v) {
    var b = el("main", "board");
    var hidden = model.privates(v);
    if (hidden)
      b.appendChild(el("div", "banner", "Not for sharing: this copy holds " + hidden + " private card" + (hidden === 1 ? "" : "s") +
        ". Share only the shared copy, made without them."));
    var top = el("header", "top");
    var words = el("div");
    words.appendChild(el("h1", "", v.title));
    if (v.about) words.appendChild(el("p", "", v.about));
    if (v.selection) words.appendChild(el("p", "selection", v.selection));
    top.appendChild(words);
    top.appendChild(key());
    b.appendChild(top);
    var wrap = el("div", "cols");
    v.columns.forEach(function (c) {
      var col = el("section", "col");
      col.appendChild(el("h2", "", c.title));
      c.cards.forEach(function (k) { col.appendChild(card(k)); });
      wrap.appendChild(col);
    });
    b.appendChild(wrap);
    var foot = [v.by, v.date].filter(Boolean).join(" · ");
    b.appendChild(el("footer", "foot", foot + (foot ? " · " : "") + "Drawn with decisionflow " + model.VERSION));
    document.body.appendChild(b);
    return b;
  }

  function rect(node, origin) {
    var r = node.getBoundingClientRect();
    return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
  }
  function hits(a, b, pad) {
    pad = pad || 0;
    return a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
  }

  // The curve between two neighbouring cards: side to side across a column gap, or bottom to top in a column.
  function curve(A, B) {
    var x1, y1, x2, y2, c;
    if (B.x > A.x + A.w - 1) { x1 = A.x + A.w; y1 = A.y + A.h / 2; x2 = B.x; y2 = B.y + B.h / 2; c = (x2 - x1) / 2;
      return "M" + x1 + "," + y1 + " C" + (x1 + c) + "," + y1 + " " + (x2 - c) + "," + y2 + " " + x2 + "," + y2; }
    if (B.x + B.w < A.x + 1) { x1 = A.x; y1 = A.y + A.h / 2; x2 = B.x + B.w; y2 = B.y + B.h / 2; c = (x1 - x2) / 2;
      return "M" + x1 + "," + y1 + " C" + (x1 - c) + "," + y1 + " " + (x2 + c) + "," + y2 + " " + x2 + "," + y2; }
    var down = B.y > A.y;
    x1 = A.x + A.w / 2; y1 = down ? A.y + A.h : A.y; x2 = B.x + B.w / 2; y2 = down ? B.y : B.y + B.h; c = (y2 - y1) / 2;
    return "M" + x1 + "," + y1 + " C" + x1 + "," + (y1 + c) + " " + x2 + "," + (y2 - c) + " " + x2 + "," + y2;
  }

  function wires(b, v, problems) {
    var origin = b.getBoundingClientRect();
    var s = svg("svg", { "class": "wires", width: b.scrollWidth, height: b.scrollHeight, "aria-hidden": "true" });
    var defs = svg("defs");
    var mk = svg("marker", { id: "arrow", viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" });
    mk.appendChild(svg("path", { d: "M0,0 L10,5 L0,10 z", "class": "head" }));
    defs.appendChild(mk); s.appendChild(defs);
    b.insertBefore(s, b.firstChild);

    var boxes = {}, cards = [];
    Array.prototype.forEach.call(b.querySelectorAll(".card"), function (c) {
      var r = rect(c, origin); boxes[c.id.slice(5)] = r; cards.push({ id: c.id.slice(5), r: r });
      c.setAttribute("data-box", [r.x, r.y, r.w, r.h].map(Math.round).join(","));
    });
    var byId = {};
    v.columns.forEach(function (c) { c.cards.forEach(function (k) { byId[k.id] = k; }); });

    // Where nothing may be drawn over: every card, the title area and the footer.
    var blocked = cards.map(function (c) { return { id: c.id, r: c.r }; });
    Array.prototype.forEach.call(b.querySelectorAll(".top, .foot, .banner, .col h2"), function (n) { blocked.push({ id: "", r: rect(n, origin) }); });
    var placed = [], drawn = [];
    crossings(v, boxes, problems);
    v.links.forEach(function (l) {
      var A = boxes[l.from], B = boxes[l.to];
      var p = svg("path", { d: curve(A, B), "class": "wire" + (byId[l.to].kind === "open" ? " to-open" : ""), "marker-end": "url(#arrow)" });
      s.appendChild(p);
      drawn.push({ link: l, path: p });
    });
    drawn.forEach(function (w) { w.dots = []; var L = w.path.getTotalLength(); for (var d = 0; d <= L; d += 4) { var q = w.path.getPointAtLength(d); w.dots.push({ x: q.x - 1, y: q.y - 1, w: 2, h: 2 }); } });
    drawn.forEach(function (w) {
      var l = w.link, p = w.path;
      // The line itself, sampled every few pixels, must stay clear of every card but its own two (ADR 0002).
      var len = p.getTotalLength(), crossed = "";
      for (var d = 6; d < len - 6 && !crossed; d += 4) {
        var q = p.getPointAtLength(d), dot = { x: q.x - 1, y: q.y - 1, w: 2, h: 2 };
        blocked.forEach(function (o) { if (!crossed && o.id !== l.from && o.id !== l.to && hits(dot, o.r, 1)) crossed = o.id || "the title or footer"; });
      }
      if (crossed) problems.push("Line " + l.line + ": the line from \"" + l.from + "\" to \"" + l.to + "\" would cross \"" + crossed + "\". Move a card so the two sit side by side.");
      if (!l.label) return;
      var g = svg("g", { "class": "label" }), bg = svg("rect", { rx: "4" }), t = svg("text", { "text-anchor": "middle" });
      t.textContent = l.label;
      g.appendChild(bg); g.appendChild(t); s.appendChild(g);
      var length = p.getTotalLength(), ok = null, box = null;
      for (var i = 0; i < LABEL_SPOTS.length && !ok; i++) {
        var m = p.getPointAtLength(length * LABEL_SPOTS[i]);
        t.setAttribute("x", m.x); t.setAttribute("y", m.y + 4);
        var tb = t.getBBox();
        box = { x: tb.x - 5, y: tb.y - 2, w: tb.width + 10, h: tb.height + 4 };
        var inside = box.x >= 0 && box.y >= 0 && box.x + box.w <= b.scrollWidth && box.y + box.h <= b.scrollHeight;
        var onWire = drawn.some(function (o) { return o !== w && o.dots.some(function (dt) { return hits(box, dt, 1); }); });
        var clash = !inside || onWire || blocked.some(function (c) { return hits(box, c.r, 2); }) || placed.some(function (q) { return hits(box, q, 2); });
        if (!clash) ok = box;
      }
      bg.setAttribute("x", box.x); bg.setAttribute("y", box.y); bg.setAttribute("width", box.w); bg.setAttribute("height", box.h);
      if (!ok) problems.push("Line " + l.line + ": the label \"" + l.label + "\" between \"" + l.from + "\" and \"" + l.to +
        "\" has no free place on its line: it would cover a card, another line, another label or the edge. Shorten it, leave it out, or move a card.");
      placed.push(box);
    });
  }

  /* Two lines across the same column gap cross when their cards are in opposite orders on the two sides
     (A above C on the left, but B below D on the right). The curves are drawn so that this is the only way. */
  function crossings(v, boxes, problems) {
    var across = v.links.map(function (l) {
      var A = boxes[l.from], B = boxes[l.to];
      if (Math.abs(A.x - B.x) < 1) return null;
      var left = A.x < B.x ? A : B, right = A.x < B.x ? B : A;
      return { l: l, gap: Math.round(left.x), ly: left.y + left.h / 2, ry: right.y + right.h / 2 };
    }).filter(Boolean);
    for (var i = 0; i < across.length; i++) for (var j = i + 1; j < across.length; j++) {
      var a = across[i], c = across[j];
      if (a.gap !== c.gap) continue;
      var dl = a.ly - c.ly, dr = a.ry - c.ry;
      if (Math.abs(dl) < 1 || Math.abs(dr) < 1) continue;   // they share a card on one side: they meet, not cross
      if (dl * dr < 0) problems.push("Lines " + a.l.line + " and " + c.l.line + ": the line \"" + a.l.from + " -> " + a.l.to + "\" crosses \"" +
        c.l.from + " -> " + c.l.to + "\". Swap the order of two cards in one column so the lines run side by side.");
    }
  }

  function size(b) {
    var w = Math.ceil(b.scrollWidth), h = Math.ceil(b.scrollHeight);
    var st = document.createElement("style");
    st.textContent = "@page { size: " + w + "px " + h + "px; margin: 0; }";
    document.head.appendChild(st);
    document.documentElement.setAttribute("data-size", w + "x" + h);
  }

  function start() {
    var source = document.getElementById("map");
    var read = model.read(source ? source.textContent : "");
    if (!read.map) return refuse(read.problems);
    var v = read.map;
    document.title = v.title;
    document.documentElement.setAttribute("data-copy", v.copy === "shared" ? "shared" : model.privates(v) ? "private" : "plain");
    var b = board(v);
    var problems = [];
    wires(b, v, problems);
    if (problems.length) { b.remove(); return refuse(problems); }
    size(b);
    finish("ready");
  }

  function go() {
    // Draw only after every font weight the page uses has loaded, so each card is measured at its final size.
    // (document.fonts.ready alone can resolve before a font has even started loading.)
    if (!document.fonts || !document.fonts.load) return start();
    var weights = ["400", "600", "700", "800"].map(function (w) { return document.fonts.load(w + " 14px \"DF Sans\""); });
    Promise.all(weights).then(start, start);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
