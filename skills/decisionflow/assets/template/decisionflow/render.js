/* decisionflow: draws the map read by model.js, checks what it drew with layout.js, or lists the reasons it
   cannot be drawn. The only file that touches the page. Every word is set with textContent, never as markup. */
(function () {
  "use strict";

  var model = window.Decisionflow.model;
  var layout = window.Decisionflow.layout;
  var NS = "http://www.w3.org/2000/svg";
  var WEIGHTS = ["400", "600", "700", "800"];
  var FONT_FILES = { "400": "Regular", "600": "SemiBold", "700": "Bold", "800": "ExtraBold" };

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
    if (k.alone) c.appendChild(el("p", "alone", "Not linked: " + k.alone));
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

  // The curve between two neighbouring cards: side to side across a column gap (control points in the gap's
  // middle, so the curve never leaves the gap), or straight down the gap between two cards in a column.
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

  function dotsOf(path) {
    var out = [], L = path.getTotalLength();
    for (var d = 0; d <= L; d += 4) { var q = path.getPointAtLength(d); out.push({ x: q.x - 1, y: q.y - 1, w: 2, h: 2 }); }
    return out;
  }

  function wires(b, v, problems) {
    var origin = b.getBoundingClientRect();
    var bounds = { w: b.scrollWidth, h: b.scrollHeight };
    var s = svg("svg", { "class": "wires", width: bounds.w, height: bounds.h, "aria-hidden": "true" });
    var defs = svg("defs");
    var mk = svg("marker", { id: "arrow", viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" });
    mk.appendChild(svg("path", { d: "M0,0 L10,5 L0,10 z", "class": "head" }));
    defs.appendChild(mk); s.appendChild(defs);
    b.insertBefore(s, b.firstChild);

    var boxes = Object.create(null), byId = Object.create(null), blocked = [];
    Array.prototype.forEach.call(b.querySelectorAll(".card"), function (c) {
      var id = c.id.slice(5), r = rect(c, origin);
      boxes[id] = r; blocked.push({ id: id, r: r });
      c.setAttribute("data-box", [r.x, r.y, r.w, r.h].map(Math.round).join(","));
    });
    Array.prototype.forEach.call(b.querySelectorAll(".top, .foot, .banner, .col h2"), function (n) { blocked.push({ id: "", r: rect(n, origin) }); });
    var blockedBoxes = blocked.map(function (o) { return o.r; });
    v.columns.forEach(function (c) { c.cards.forEach(function (k) { byId[k.id] = k; }); });

    // Lines across a gap whose cards are in opposite orders cross (ADR 0002).
    var across = v.links.map(function (l) {
      var A = boxes[l.from], B = boxes[l.to];
      if (Math.abs(A.x - B.x) < 1) return null;
      var left = A.x < B.x ? A : B, right = A.x < B.x ? B : A;
      return { link: l, gap: Math.round(left.x), ly: left.y + left.h / 2, ry: right.y + right.h / 2 };
    }).filter(Boolean);
    layout.crossings(across).forEach(function (pair) {
      var a = pair[0].link, c = pair[1].link;
      problems.push("Lines " + a.line + " and " + c.line + ": the line \"" + a.from + " -> " + a.to + "\" crosses \"" + c.from + " -> " + c.to +
        "\". Swap the order of two cards in one column so the lines run side by side.");
    });

    var drawn = v.links.map(function (l) {
      var p = svg("path", { d: curve(boxes[l.from], boxes[l.to]), "class": "wire" + (byId[l.to].kind === "open" ? " to-open" : ""), "marker-end": "url(#arrow)" });
      s.appendChild(p);
      return { link: l, path: p, dots: null };
    });
    drawn.forEach(function (w) { w.dots = dotsOf(w.path); });

    var placed = [];
    drawn.forEach(function (w) {
      var l = w.link;
      // The line itself, past its two ends, must stay clear of every card but its own two (ADR 0002).
      var crossed = layout.touches(w.dots.slice(2, -2), blocked, [l.from, l.to]);
      if (crossed) problems.push("Line " + l.line + ": the line from \"" + l.from + "\" to \"" + l.to + "\" would cross \"" + crossed + "\". Move a card so the two sit side by side.");
      if (!l.label) return;
      var g = svg("g", { "class": "label" }), bg = svg("rect", { rx: "4" }), t = svg("text", { "text-anchor": "middle" });
      t.textContent = l.label;
      g.appendChild(bg); g.appendChild(t); s.appendChild(g);
      var length = w.path.getTotalLength();
      var spots = layout.LABEL_SPOTS.map(function (f) {
        var m = w.path.getPointAtLength(length * f);
        t.setAttribute("x", m.x); t.setAttribute("y", m.y + 4);
        var tb = t.getBBox();
        return { x: tb.x - 5, y: tb.y - 2, w: tb.width + 10, h: tb.height + 4, tx: m.x, ty: m.y + 4 };
      });
      var others = [];
      drawn.forEach(function (o) { if (o !== w) others = others.concat(o.dots); });
      var box = layout.freeSpot(spots, blockedBoxes, placed, others, bounds);
      if (!box) {
        problems.push("Line " + l.line + ": the label \"" + l.label + "\" between \"" + l.from + "\" and \"" + l.to +
          "\" has no free place on its line: it would cover a card, another line, another label or the edge. Shorten it, leave it out, or move a card.");
        box = spots[0];
      }
      t.setAttribute("x", box.tx); t.setAttribute("y", box.ty);
      bg.setAttribute("x", box.x); bg.setAttribute("y", box.y); bg.setAttribute("width", box.w); bg.setAttribute("height", box.h);
      placed.push(box);
    });
  }

  // A column heading longer than its column wraps; a word that still reaches past the column is refused (F07).
  function headings(b, v, problems) {
    Array.prototype.forEach.call(b.querySelectorAll(".col"), function (col, i) {
      var h = col.querySelector("h2");
      if (h.scrollWidth > col.clientWidth + 1)
        problems.push("Line " + v.columns[i].line + ": the column heading \"" + v.columns[i].title + "\" is wider than its column. Shorten it, or use words with spaces between them.");
    });
  }

  /* One printed page the size of the map. The page box is set to the board's whole-pixel size, and in print the
     page holds exactly that box with nothing around it, so no fraction of a pixel spills onto a second page. */
  function size(b) {
    var r = b.getBoundingClientRect();
    var w = Math.ceil(r.width), h = Math.ceil(r.height);
    var st = document.createElement("style");
    st.textContent = "@page { size: " + w + "px " + h + "px; margin: 0; }" +
      "@media print { html, body { width: " + w + "px; height: " + h + "px; overflow: hidden; } .board { width: " + w + "px; height: " + h + "px; } }";
    document.head.appendChild(st);
    document.documentElement.setAttribute("data-size", w + "x" + h);
  }

  function start(fontProblems) {
    if (fontProblems.length) return refuse(fontProblems);
    var source = document.getElementById("map");
    // The page puts one line break after the opening script tag; it is not part of the text copy, so line
    // numbers match the file (and a file that starts with its own blank line keeps it).
    var read = model.read(source ? source.textContent.replace(/^\r?\n/, "") : "");
    if (!read.map) return refuse(read.problems);
    var v = read.map;
    document.title = v.title;
    document.documentElement.setAttribute("data-copy", v.copy === "shared" ? "shared" : model.privates(v) ? "private" : "plain");
    var b = board(v);
    var problems = [];
    headings(b, v, problems);
    wires(b, v, problems);
    if (problems.length) { b.remove(); return refuse(problems); }
    size(b);
    finish("ready");
  }

  /* Draw only after every font weight the page uses has loaded, so each card is measured at its final size.
     A font that does not load is a clear refusal, not a quietly different map (F09). */
  function go() {
    if (!document.fonts || !document.fonts.load) return start([]);
    var loads = WEIGHTS.map(function (w) {
      return document.fonts.load(w + " 14px \"DF Sans\"").then(function (faces) { return faces.length ? "" : w; }, function () { return w; });
    });
    Promise.all(loads).then(function (missing) {
      start(missing.filter(Boolean).map(function (w) {
        return "The font file decisionflow/fonts/PlusJakartaSans-" + FONT_FILES[w] + ".ttf did not load. Copy the whole decisionflow folder, fonts included, next to this page.";
      }));
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
