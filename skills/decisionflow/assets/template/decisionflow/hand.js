/* The hand look's pen marks and link routes. The renderer owns page structure and refusal messages. */
(function () {
  "use strict";

  const layout = window.Decisionflow.layout;

  // A nonzero, stable seed per shape. Adding a different card or link cannot reshuffle these seeds.
  function seed(key, role) {
    let value = 2166136261;
    for (const char of role + ":" + key) value = Math.imul(value ^ char.codePointAt(0), 16777619);
    return (value >>> 0) % 2147483646 + 1;
  }

  function pen(svg, board) {
    const styles = getComputedStyle(board);
    const colour = (key) => styles.getPropertyValue("--hand-" + key).trim();
    const pens = {
      start: colour("ink"), decision: colour("ink"), not: colour("red"),
      changed: colour("green"), open: colour("amber"), later: colour("purple")
    };

    function frame(layer, box, kind, id, swatch) {
      const rough = window.rough.svg(layer);
      const drawing = rough.rectangle(1, 1, box.w - 2, box.h - 2, {
        seed: seed(id, swatch ? "swatch" : "frame"), stroke: pens[kind],
        strokeWidth: kind === "start" ? (swatch ? 2.1 : 2.8) : 1.6,
        roughness: 1, maxRandomnessOffset: 1.3, bowing: 0.7,
        disableMultiStroke: kind === "start" || kind === "open",
        strokeLineDash: kind === "open" ? (swatch ? [5, 3] : [9, 7]) : undefined
      });
      drawing.setAttribute("stroke-linecap", "round");
      drawing.setAttribute("stroke-linejoin", "round");
      layer.appendChild(drawing);
      return drawing.getBBox();
    }

    function card(node, box, kind, id) {
      const layer = svg("svg", { "class": "hand-frame", width: box.w, height: box.h, "aria-hidden": "true" });
      node.prepend(layer);
      const edge = frame(layer, box, kind, id, false);
      if (kind === "not") {
        const rough = window.rough.svg(layer);
        const x = box.w - 20, y = box.h - 19;
        const mark = { stroke: pens.not, strokeWidth: 2, roughness: 0.65, disableMultiStroke: true };
        layer.appendChild(rough.line(x - 6, y - 6, x + 6, y + 6, Object.assign({ seed: seed(id, "x-down") }, mark)));
        layer.appendChild(rough.line(x - 6, y + 6, x + 6, y - 6, Object.assign({ seed: seed(id, "x-up") }, mark)));
      }
      const left = Math.min(0, edge.x - 1.4), top = Math.min(0, edge.y - 1.4);
      return { x: box.x + left, y: box.y + top, w: Math.max(box.w, edge.x + edge.width + 1.4) - left,
        h: Math.max(box.h, edge.y + edge.height + 1.4) - top };
    }

    function swatches() {
      board.querySelectorAll(".key i").forEach((node) => {
        const kind = node.className;
        const box = { w: 26, h: 17 };
        const layer = svg("svg", { "class": "hand-swatch", width: box.w, height: box.h, "aria-hidden": "true" });
        node.appendChild(layer);
        frame(layer, box, kind, kind, true);
      });
    }

    function wire(layer, path, end, direction, key, open) {
      const rough = window.rough.svg(layer);
      const options = { stroke: colour("line"), roughness: 0.85, bowing: 1,
        maxRandomnessOffset: 0.85, preserveVertices: true, disableMultiStroke: open };
      const body = rough.generator.path(path, Object.assign({
        seed: seed(key, "wire"), strokeWidth: 1.5, strokeLineDash: open ? [7, 6] : undefined
      }, options));
      const [x, y] = end, [dx, dy] = direction;
      const arrow = rough.generator.linearPath([
        [x - 10 * dx + 5 * dy, y - 10 * dy - 5 * dx], end,
        [x - 10 * dx - 5 * dy, y - 10 * dy + 5 * dx]
      ], Object.assign({}, options, { seed: seed(key, "arrow"), strokeWidth: 1.7, disableMultiStroke: true }));
      function paint(drawing, cls) {
        const group = rough.draw(drawing);
        group.setAttribute("class", cls);
        group.setAttribute("stroke-linecap", "round");
        group.setAttribute("stroke-linejoin", "round");
        layer.appendChild(group);
        return drawing.sets.flatMap((set) => layout.strokePieces(set.ops, drawing.options.strokeWidth));
      }
      const bodyInk = paint(body, open ? "wire to-open" : "wire");
      const arrowInk = paint(arrow, "hand-arrow");
      return { ink: bodyInk.concat(arrowInk), arrowInk: arrowInk };
    }

    return { card: card, swatches: swatches, wire: wire };
  }

  // Side ports fan out in the order of their destinations. This leaves each link its own arrowhead
  // when several links share a card. The clean look's original centred ports stay as they were.
  function routes(links, boxes, frames, tape) {
    const sides = new Map();
    const routes = links.map((link) => {
      const a = boxes[link.from], b = boxes[link.to], target = frames[link.to];
      const dx = Math.sign(b.x - a.x), dy = dx ? 0 : Math.sign(b.y - a.y);
      const route = { start: [a.x + a.w / 2, a.y + a.h / 2], end: [b.x + b.w / 2, b.y + b.h / 2],
        direction: [dx, dy] };
      if (dx) {
        route.start[0] = dx > 0 ? a.x + a.w : a.x;
        route.end[0] = (dx > 0 ? target.x : target.x + target.w) - 5 * dx;
        port(link.from, dx, a, b, route.start);
        port(link.to, -dx, b, a, route.end);
      } else {
        const lower = dy > 0 ? b : a, strip = tape[dy > 0 ? link.to : link.from];
        const centre = lower.x + lower.w / 2;
        const left = strip.x - lower.x, right = lower.x + lower.w - strip.x - strip.w;
        // The vertical route passes the lower card's tape before meeting its top edge.
        const x = centre < strip.x - 6 || centre > strip.x + strip.w + 6 ? centre
          : left > right ? lower.x + left / 2 : lower.x + lower.w - right / 2;
        route.start = [x, dy > 0 ? a.y + a.h : a.y];
        route.end = [x, (dy > 0 ? target.y : target.y + target.h) - 5 * dy];
      }
      return route;
    });
    function port(id, side, card, target, point) {
      const key = id + ":" + side;
      if (!sides.has(key)) sides.set(key, []);
      sides.get(key).push({ card: card, target: target.y + target.h / 2, point: point });
    }
    sides.forEach((ports) => {
      if (ports.length < 2) return;
      ports.sort((a, b) => a.target - b.target);
      const span = Math.min(12 * (ports.length - 1), ports[0].card.h - 30);
      ports.forEach((port, i) => { port.point[1] += span * (i / (ports.length - 1) - 0.5); });
    });
    return routes;
  }

  window.Decisionflow.hand = { pen: pen, routes: routes };
})();
