// Opens the real page in the Chrome or Edge on this computer and reads what it drew (see support/page.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { skip, launches, example, draw } = require("./support/page.js");

const opts = { skip };

test("the browser found really runs", opts, () => {
  assert.ok(launches(), "Chrome or Edge was found but did not run headless");
});

test("the examples draw, with every card, line and label", opts, () => {
  const cases = [["cedar-clinic-overview.md", 13, 10, 9], ["cedar-clinic-overview-shared.md", 12, 9, 8], ["cedar-clinic-prd.md", 11, 10, 10]];
  for (const [file, cards, wires, labels] of cases) {
    const d = draw(example(file));
    assert.equal(d.state, "ready", file + ": " + d.problems.join(" | "));
    assert.equal(d.cards.length, cards, file + " cards");
    assert.equal(d.wires, wires, file + " lines");
    assert.equal(d.labels.length, labels, file + " labels");
    assert.equal(d.size.length, 2, file + " has no measured size");
  }
});

test("a copy with a private card says Not for sharing; the shared copy does not, and holds none of its words", opts, () => {
  const full = draw(example("cedar-clinic-overview.md"));
  assert.ok(full.banner, "the full copy has no Not for sharing line");
  assert.match(full.body, /Not for sharing: this copy holds 1 private card/);
  const shared = draw(example("cedar-clinic-overview-shared.md"));
  assert.ok(!shared.banner, "the shared copy says Not for sharing");
  for (const words of ["Server keys", "keys", "kept by IT"]) assert.ok(!shared.body.includes(words), "the shared page shows: " + words);
});

test("a private marker never reaches a shared page: not in its source, its drawing or its print", opts, () => {
  const text = example("cedar-clinic-overview.md").replace("Server keys go straight to the IT lead", "PRIVATE-MARKER-7731");
  assert.match(draw(text).body, /PRIVATE-MARKER-7731/);                  // the owner's own copy shows it
  const sharedText = example("cedar-clinic-overview-shared.md");
  assert.ok(!sharedText.includes("PRIVATE-MARKER-7731"));
  const d = draw(sharedText, { pdf: true });
  assert.equal(d.state, "ready");
  assert.ok(!d.body.includes("PRIVATE-MARKER-7731") && !d.pdf.includes("PRIVATE-MARKER-7731"));
  // A shared copy that still holds a private card is refused, and draws nothing of it.
  const bad = sharedText.replace("## Still open", "### leak | decision | IT v1\nPRIVATE-MARKER-7731\n- when: Approved 10 Oct\n- private: yes\n\n## Still open")
    .replace("## Links\n", "## Links\n- edge -> leak\n");
  const r = draw(bad);
  assert.equal(r.state, "refused");
  assert.ok(r.problems.some((p) => p.includes("this is the shared copy")));
  assert.ok(!r.body.replace(/<li>[^<]*<\/li>/g, "").includes("PRIVATE-MARKER-7731"), "the refused page draws the private card");
});

test("text is shown as text: markup, ampersands and quotes are never read as markup", opts, () => {
  const text = example("cedar-clinic-prd.md").replace("Book a 20-minute visit", "<b>Book</b> & \"go\" <img src=x onerror=alert(1)>");
  const d = draw(text);
  assert.equal(d.state, "ready", d.problems.join(" | "));
  assert.ok(d.body.includes("&lt;b&gt;Book&lt;/b&gt; &amp; \"go\" &lt;img src=x onerror=alert(1)&gt;"), "the title was not drawn as plain text");
  assert.ok(!/<img /.test(d.body), "markup from the text copy became a real element");
});

test("two crossing lines are refused, naming both lines", opts, () => {
  const text = [
    "# Cross", "- date: 2026-10-08",
    "## L", "### a1 | start | S", "A1", "### a2 | decision | S", "A2", "- when: Approved 1 Oct",
    "## R", "### b1 | decision | S", "B1", "- when: Approved 1 Oct", "### b2 | decision | S", "B2", "- when: Approved 1 Oct",
    "## Links", "- a1 -> a2", "- a1 -> b2: down", "- a2 -> b1: up", "- b1 -> b2"
  ].join("\n");
  const d = draw(text);
  assert.equal(d.state, "refused");
  assert.ok(d.problems.some((p) => /Lines \d+ and \d+: the line "a1 -> b2" crosses "a2 -> b1"/.test(p)), d.problems.join(" | "));
  // The same map with the two cards swapped draws.
  const fixed = text.replace("- a1 -> b2: down", "- a1 -> b1: down").replace("- a2 -> b1: up", "- a2 -> b2: up");
  assert.equal(draw(fixed).state, "ready");
});

test("a label too wide for its gap is refused: it would cover a card", opts, () => {
  const text = (label) => [
    "# Wide", "- date: 2026-10-08",
    "## L", "### a | start | S", "A",
    "## R", "### b | decision | S", "B", "- when: Approved 1 Oct",
    "## Links", "- a -> b: " + label
  ].join("\n");
  assert.equal(draw(text("so")).state, "ready");
  const d = draw(text("WWWWWWWWWWWWWWWWWW"));
  assert.equal(d.state, "refused");
  assert.ok(d.problems.some((p) => p.includes("has no free place on its line")), d.problems.join(" | "));
});

test("labels that would sit on each other are refused", opts, () => {
  // One card fans out to four short neighbours: every place on the four lines is taken by another label or line.
  const text = [
    "# Fan", "- date: 2026-10-08",
    "## L", "### a | start | S", "A",
    "## R",
    "### b1 | decision | S", "B1", "- when: Approved 1 Oct", "### b2 | decision | S", "B2", "- when: Approved 1 Oct",
    "### b3 | decision | S", "B3", "- when: Approved 1 Oct", "### b4 | decision | S", "B4", "- when: Approved 1 Oct",
    "## Links", "- a -> b1: MMMMMMMMMMMM", "- a -> b2: MMMMMMMMMMMM", "- a -> b3: MMMMMMMMMMMM", "- a -> b4: MMMMMMMMMMMM"
  ].join("\n");
  const d = draw(text);
  assert.equal(d.state, "refused");
  assert.ok(d.problems.some((p) => p.includes("has no free place on its line")), d.problems.join(" | "));
});

test("a refused page lists problems and is never marked ready", opts, () => {
  const d = draw("# Broken\n- date: 2026-13-01\n");
  assert.equal(d.state, "refused");
  assert.ok(d.problems.length >= 2);
  assert.ok(!/class="board"/.test(d.body));
});

test("printing gives one page, the size of the map", opts, () => {
  const d = draw(example("cedar-clinic-overview-shared.md"), { pdf: true });
  const pdf = d.pdf.toString("latin1");
  assert.equal((pdf.match(/\/Type\s*\/Page[^s]/g) || []).length, 1, "the PDF does not have exactly one page");
  const box = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/.exec(pdf);
  assert.ok(box, "no page size in the PDF");
  const [w, h] = d.size;                       // CSS pixels; a PDF point is 4/3 of a pixel
  assert.ok(Math.abs(Number(box[1]) - w * 0.75) <= 1.5, `PDF width ${box[1]} pt for a ${w} px map`);
  assert.ok(Math.abs(Number(box[2]) - h * 0.75) <= 1.5, `PDF height ${box[2]} pt for a ${h} px map`);
});

test("a picture at the map's size holds the whole map", opts, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-png-"));
  try {
    const png = path.join(dir, "map.png");
    const d = draw(example("cedar-clinic-prd.md"), { png });
    const buf = fs.readFileSync(png);
    const [w, h] = [buf.readUInt32BE(16), buf.readUInt32BE(20)];
    assert.equal(w, d.size[0] * 2);
    assert.equal(h, d.size[1] * 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
