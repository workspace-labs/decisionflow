/* decisionflow: draws the map read by model.js, checks what it drew with layout.js, or lists the reasons it
   cannot be drawn. Every word is set as text, never as markup. */
(function () {
  "use strict";

  var model = window.Decisionflow.model;
  var layout = window.Decisionflow.layout;
  var NS = "http://www.w3.org/2000/svg";
  var WEIGHTS = ["400", "600", "700", "800"];
  var FONT_FILES = { "400": "Regular", "600": "SemiBold", "700": "Bold", "800": "ExtraBold" };
  var HAND_FONTS = [["Kalam", 400], ["Kalam", 700], ["Caveat", 500], ["Caveat", 700]].map(function (f) {
    return { spec: f[1] + " 14px " + f[0], file: f[0].toLowerCase() + "-latin-" + f[1] + "-normal.woff2" };
  });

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

  function card(k, hand) {
    var c = el("article", "card " + k.kind);
    c.id = "card-" + k.id;
    var top = el("div", "k");
    if (!hand || k.label || (k.kind !== "start" && k.kind !== "decision"))
      top.appendChild(el("span", "word", model.word(k)));
    var from = el("span", "from", hand ? "" : k.from);
    if (hand) {
      var paper = el("span");
      paper.appendChild(el("span", "tape-text", k.from));
      from.appendChild(paper);
    }
    top.appendChild(from);
    if (hand && k.kind === "open") {
      var question = el("span", "hand-question", "?");
      question.setAttribute("aria-hidden", "true");
      top.appendChild(question);
    }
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

  function board(v, hand) {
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
      c.cards.forEach(function (k) { col.appendChild(card(k, hand)); });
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

  function curveBetween(x1, y1, x2, y2, horizontal) {
    var c = horizontal ? (x2 - x1) / 2 : (y2 - y1) / 2;
    return "M" + x1 + "," + y1 + " C" + (horizontal ? x1 + c : x1) + "," + (horizontal ? y1 : y1 + c) +
      " " + (horizontal ? x2 - c : x2) + "," + (horizontal ? y2 : y2 - c) + " " + x2 + "," + y2;
  }

  // The curve between two neighbouring cards: side to side across a column gap (control points in the gap's
  // middle, so the curve never leaves the gap), or straight down the gap between two cards in a column.
  function curve(A, B) {
    if (B.x > A.x + A.w - 1) return curveBetween(A.x + A.w, A.y + A.h / 2, B.x, B.y + B.h / 2, true);
    if (B.x + B.w < A.x + 1) return curveBetween(A.x, A.y + A.h / 2, B.x + B.w, B.y + B.h / 2, true);
    var down = B.y > A.y;
    return curveBetween(A.x + A.w / 2, down ? A.y + A.h : A.y, B.x + B.w / 2, down ? B.y : B.y + B.h, false);
  }

  function dotsOf(path) {
    var out = [], L = path.getTotalLength();
    for (var d = 0; d <= L; d += 4) { var q = path.getPointAtLength(d); out.push({ x: q.x - 1, y: q.y - 1, w: 2, h: 2 }); }
    return out;
  }

  function wires(b, v, problems, hand) {
    var origin = b.getBoundingClientRect();
    var bounds = { w: b.scrollWidth, h: b.scrollHeight };
    var s = svg("svg", { "class": "wires", width: bounds.w, height: bounds.h, "aria-hidden": "true" });
    var defs = svg("defs");
    var mk = svg("marker", { id: "arrow", viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" });
    mk.appendChild(svg("path", { d: "M0,0 L10,5 L0,10 z", "class": "head" }));
    defs.appendChild(mk); s.appendChild(defs);
    b.insertBefore(s, b.firstChild);

    var boxes = Object.create(null), byId = Object.create(null), blocked = [];
    var frames = Object.create(null), tape = Object.create(null);
    var pen = hand && hand.pen(svg, b);
    v.columns.forEach(function (c) { c.cards.forEach(function (k) { byId[k.id] = k; }); });
    if (pen) pen.swatches();
    Array.prototype.forEach.call(b.querySelectorAll(".card"), function (c) {
      var id = c.id.slice(5), r = rect(c, origin);
      boxes[id] = r;
      frames[id] = pen ? pen.card(c, r, byId[id].kind, id) : r;
      blocked.push({ id: id, r: frames[id] });
      if (pen) {
        var strip = rect(c.querySelector(".from"), origin);
        tape[id] = { x: strip.x - 9, y: strip.y - 9, w: strip.w + 18, h: strip.h + 18 };
        blocked.push({ id: "", name: "the source tape on " + id, r: tape[id] });
      }
      c.setAttribute("data-box", [r.x, r.y, r.w, r.h].map(Math.round).join(","));
    });
    Array.prototype.forEach.call(b.querySelectorAll(".top, .foot, .banner, .col h2"), function (n) { blocked.push({ id: "", r: rect(n, origin) }); });
    var blockedBoxes = blocked.map(function (o) { return o.r; });

    // Lines across a gap whose cards are in opposite orders cross (ADR 0002).
    var across = v.links.map(function (l) {
      var A = boxes[l.from], B = boxes[l.to];
      if (Math.abs(A.x - B.x) < 1) return null;
      var left = A.x < B.x ? A : B, right = A.x < B.x ? B : A;
      return { link: l, gap: Math.round(left.x), ly: left.y + left.h / 2, ry: right.y + right.h / 2 };
    }).filter(Boolean);
    var crossings = new Set();
    layout.crossings(across).forEach(function (pair) {
      var a = pair[0].link, c = pair[1].link;
      crossings.add(a.line + ":" + c.line);
      problems.push("Lines " + a.line + " and " + c.line + ": the line \"" + a.from + " -> " + a.to + "\" crosses \"" + c.from + " -> " + c.to +
        "\". Swap the order of two cards in one column so the lines run side by side.");
    });

    var routes = hand && hand.routes(v.links, boxes, frames, tape);
    var drawn = v.links.map(function (l, i) {
      var open = byId[l.to].kind === "open";
      if (pen) {
        var r = routes[i];
        var d = curveBetween(r.start[0], r.start[1], r.end[0], r.end[1], r.direction[0] !== 0);
        var ink = pen.wire(s, d, r.end, r.direction, l.from + ">" + l.to, open);
        var guide = svg("path", { d: d, visibility: "hidden" });
        s.appendChild(guide);
        return { link: l, path: guide, dots: [], ink: ink.ink, arrowInk: ink.arrowInk };
      }
      var p = svg("path", { d: curve(boxes[l.from], boxes[l.to]), "class": "wire" + (open ? " to-open" : ""), "marker-end": "url(#arrow)" });
      s.appendChild(p);
      return { link: l, path: p, dots: dotsOf(p) };
    });

    if (pen) drawn.forEach(function (w, i) {
      drawn.slice(i + 1).forEach(function (o) {
        if (!crossings.has(w.link.line + ":" + o.link.line) && layout.inkMeets(w.ink, o.ink))
          problems.push("Lines " + w.link.line + " and " + o.link.line + ": the pen line \"" + w.link.from + " -> " + w.link.to +
            "\" touches \"" + o.link.from + " -> " + o.link.to + "\". Move a card so the lines run clear of each other.");
      });
    });

    var placed = [];
    drawn.forEach(function (w) {
      var l = w.link;
      // The line itself, past its two ends, must stay clear of every card but its own two (ADR 0002).
      var crossed;
      if (pen) {
        var hit = blocked.find(function (o) { return o.id !== l.from && o.id !== l.to && layout.inkTouchesBox(w.ink, o.r); });
        crossed = hit && (hit.name || hit.id || "the title, key or footer");
      } else {
        crossed = layout.touches(w.dots.slice(2, -2), blocked, [l.from, l.to]);
      }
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
      var others = pen ? [] : drawn.filter(function (o) { return o !== w; }).flatMap(function (o) { return o.dots; });
      var otherInk = pen && drawn.map(function (o) { return o === w ? o.arrowInk : o.ink; });
      var box = layout.freeSpot(spots, blockedBoxes, placed, others, bounds, otherInk);
      if (!box) {
        problems.push("Line " + l.line + ": the label \"" + l.label + "\" between \"" + l.from + "\" and \"" + l.to +
          "\" has no free place on its line: it would cover a card, another line, another label or the edge. Shorten it, leave it out, or move a card.");
        box = spots[0];
      }
      t.setAttribute("x", box.tx); t.setAttribute("y", box.ty);
      bg.setAttribute("x", box.x); bg.setAttribute("y", box.y); bg.setAttribute("width", box.w); bg.setAttribute("height", box.h);
      placed.push(box);
    });
    if (pen) drawn.forEach(function (w) { w.path.remove(); });
  }

  // A column heading longer than its column wraps; a word that still reaches past the column is refused (F07).
  function headings(b, v, problems) {
    Array.prototype.forEach.call(b.querySelectorAll(".col"), function (col, i) {
      var h = col.querySelector("h2");
      if (h.scrollWidth > col.clientWidth + 1)
        problems.push("Line " + v.columns[i].line + ": the column heading \"" + v.columns[i].title + "\" is wider than its column. Shorten it, or use words with spaces between them.");
    });
  }

  // The tape stays on one line. Keep the handwriting at its normal size whenever it fits.
  function fitSources(v, problems) {
    v.columns.forEach(function (col) { col.cards.forEach(function (card, i) {
      var node = document.getElementById("card-" + card.id);
      var tape = node.querySelector(".from");
      var paper = tape.firstElementChild, ink = paper.firstElementChild;
      var style = getComputedStyle(paper);
      var available = parseFloat(style.width) - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      var width = parseFloat(getComputedStyle(ink).width);
      var size = parseFloat(style.fontSize);
      // The two computed widths can round differently when serialized to CSS pixels.
      var limit = available + 0.02;
      while (width > limit && size > 12) {
        size -= 1;
        tape.style.fontSize = size + "px";
        width = parseFloat(getComputedStyle(ink).width);
      }
      if (width > limit) {
        // Scale only the writing, leaving the torn edges and padding in place. The floor fits
        // the widest bundled glyphs while keeping the height of the letters intact.
        var scale = available / width;
        if (scale < 0.67) {
          problems.push("Line " + card.line + ": the source is too long for its tape; shorten it.");
          return;
        }
        ink.style.transform = "scaleX(" + scale + ")";
      }
      var above = col.cards[i - 1];
      if (above && parseFloat(style.width) > 0.75 * tape.parentElement.clientWidth &&
          v.links.some(function (l) { return l.label &&
            ((l.from === above.id && l.to === card.id) || (l.from === card.id && l.to === above.id)); }))
        node.setAttribute("data-wide-tape-link", "");
    }); });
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

  function start(read, fontProblems) {
    if (fontProblems.length) return refuse(fontProblems);
    if (!read.map) return refuse(read.problems);
    var v = read.map;
    var hand = v.look === "hand";
    if (hand && !window.Decisionflow.hand)
      return refuse(["The drawing file decisionflow/hand.js did not load. Copy the whole decisionflow folder next to this page."]);
    if (hand && !window.rough)
      return refuse(["The drawing file decisionflow/rough.js did not load. Copy the whole decisionflow folder next to this page."]);
    var problems = [];
    // A roomier hand layout must not allow a map that would fail the original drawing checks.
    if (hand) {
      var clean = board(v, false);
      headings(clean, v, problems);
      wires(clean, v, problems, null);
      clean.remove();
      if (problems.length) return refuse(problems);
    }
    document.documentElement.setAttribute("data-look", v.look);
    document.title = v.title;
    document.documentElement.setAttribute("data-copy", v.copy === "shared" ? "shared" : model.privates(v) ? "private" : "plain");
    var b = board(v, hand);
    if (hand) fitSources(v, problems);
    if (!problems.length) {
      headings(b, v, problems);
      wires(b, v, problems, hand ? window.Decisionflow.hand : null);
    }
    if (problems.length) { b.remove(); return refuse(problems); }
    size(b);
    finish("ready");
  }

  /* Draw only after every font weight the page uses has loaded, so each card is measured at its final size.
     A font that does not load is a clear refusal, not a quietly different map (F09). */
  function go() {
    var source = document.getElementById("map");
    // Drop the opening script tag's line break so refusals retain the text copy's line numbers.
    var read = model.read(source ? source.textContent.replace(/^\r?\n/, "") : "");
    var hand = read.map && read.map.look === "hand";
    var fonts = WEIGHTS.map(function (w) {
      return { spec: w + ' 14px "DF Sans"', file: "PlusJakartaSans-" + FONT_FILES[w] + ".ttf" };
    });
    if (hand) fonts = fonts.concat(HAND_FONTS);
    if (!document.fonts || !document.fonts.load) {
      return start(read, hand ? ["This browser cannot check the hand look's font files. Open the page in a current browser."] : []);
    }
    var loads = fonts.map(function (font) {
      return document.fonts.load(font.spec).then(function (faces) { return faces.length ? "" : font.file; }, function () { return font.file; });
    });
    Promise.all(loads).then(function (missing) {
      start(read, missing.filter(Boolean).map(function (file) {
        return "The font file decisionflow/fonts/" + file + " did not load. Copy the whole decisionflow folder, fonts included, next to this page.";
      }));
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
