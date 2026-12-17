// Opens the real page in the Chrome or Edge on this computer and reads what it drew (see support/page.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const model = require("../skills/decisionflow/assets/template/decisionflow/model.js");
const { skip, launches, example, embed, draw, pdfText } = require("./support/page.js");
const pixels = require("./support/png.js");

const opts = { skip };

// A row of n columns, one short card each, linked in a chain: a very wide, very short map.
function wide(n, heading) {
  const lines = ["# Wide", "- date: 2026-10-08"];
  for (let c = 0; c < n; c++) lines.push("## " + (heading && c === 2 ? heading : "Column " + c), `### c${c} | ${c ? "decision" : "start"} | S`, "D" + c, ...(c ? ["- when: Approved 1 Oct"] : []));
  lines.push("## Links");
  for (let c = 0; c + 1 < n; c++) lines.push(`- c${c} -> c${c + 1}`);
  return lines.join("\n");
}

// The number of pages and the size of the first one, read from the PDF's bytes.
function pdfPages(buf) {
  const s = buf.toString("latin1");
  const box = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/.exec(s);
  return { pages: (s.match(/\/Type\s*\/Page[^s]/g) || []).length, w: box && Number(box[1]), h: box && Number(box[2]) };
}

test("the browser found really runs", opts, () => {
  assert.ok(launches(), "Chrome or Edge was found but did not run headless");
});

test("the examples draw, with every card, line and label", opts, () => {
  const cases = [["cedar-clinic-overview.md", 10, 5, 5], ["cedar-clinic-overview-shared.md", 9, 5, 5], ["cedar-clinic-prd.md", 11, 8, 3]];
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
  assert.equal(full.copy, "private");
  const shared = draw(example("cedar-clinic-overview-shared.md"));
  assert.ok(!shared.banner, "the shared copy says Not for sharing");
  assert.equal(shared.copy, "shared");
  assert.ok(!shared.body.includes("Server keys"), "the shared page shows the private card");
});

test("the shared copy made by share() carries no private marker: not in its text, its whole page or its PDF's words", opts, () => {
  const owner = example("cedar-clinic-overview.md").replace("Server keys are given directly to the IT lead", "PRIVATE-MARKER-7731");
  assert.match(draw(owner).body, /PRIVATE-MARKER-7731/);                 // the owner's own copy shows it
  const check = (text, label) => {
    for (const query of ["", "view=private"]) {                          // an address switch shows nothing more
      const d = draw(text, { pdf: true, query });
      assert.equal(d.state, "ready", label + ": " + d.problems.join(" | "));
      assert.ok(!d.dom.includes("PRIVATE-MARKER-7731"), label + ": the whole page (text copy included) holds the marker");
      const words = pdfText(d.pdf);
      if (words !== null) {
        assert.ok(words.includes("Microsoft 365") || words.includes("Microsoft"), label + ": the PDF's words were not read");
        assert.ok(!words.includes("PRIVATE-MARKER-7731"), label + ": the PDF's words hold the marker");
      }
    }
  };
  const first = model.share(owner);
  assert.deepEqual(first.problems, []);
  assert.ok(!first.text.includes("PRIVATE-MARKER-7731"));
  check(first.text, "first share");
  // The refresh: the owner marks the server card private too; the shared copy is made again from the owner's copy.
  const refreshedOwner = owner.replace("- alone: The IT document gives no reason or link for it.\n",
    "- alone: The IT document gives no reason or link for it.\n- private: yes\n");
  assert.notEqual(refreshedOwner, owner);
  const again = model.share(refreshedOwner, ["PRIVATE-MARKER-7731", "clinic's own server"]);
  assert.deepEqual(again.problems, []);
  assert.deepEqual(again.removed.sort(), ["keys", "server"]);
  check(again.text, "refresh");
  // On both addresses, the refreshed set must not show the card made private, in the whole page or the PDF's
  // words; the old set does, which proves each check can see it.
  const has = (d, words) => d.dom.includes(words) || d.dom.includes(words.replace("'", "&#39;"));
  const norm = (t) => t.replace(/\s+/g, " ").replace(/[’‘]/g, "'");
  for (const query of ["", "view=private"]) {
    const fresh = draw(again.text, { pdf: true, query }), old = draw(first.text, { pdf: true, query });
    assert.ok(has(old, "clinic's own server"), query + ": the old page should show the card");
    assert.ok(!has(fresh, "clinic's own server"), query + ": the refreshed page still shows the card made private");
    const oldWords = pdfText(old.pdf), freshWords = pdfText(fresh.pdf);
    if (oldWords === null) { console.log("# pdftotext not found: the PDF word checks did not run"); continue; }
    assert.ok(norm(oldWords).includes("own server"), query + ": the check cannot see the card in the old PDF, so it proves nothing");
    assert.ok(!norm(freshWords).includes("own server"), query + ": the refreshed PDF still shows the card made private");
    assert.ok(norm(freshWords).includes("text-message service"), query + ": the refreshed PDF's words were not read");
  }
  // A shared copy that still holds a private card is refused and draws nothing of it.
  const bad = first.text.replace("## Still open", "### leak | decision | IT v1\nPRIVATE-MARKER-7731\n- when: Approved 10 Oct\n- private: yes\n\n## Still open")
    .replace("## Links\n", "## Links\n- login -> leak\n");
  const r = draw(bad);
  assert.equal(r.state, "refused");
  assert.ok(r.problems.some((p) => p.includes("this is the shared copy")));
  assert.ok(!r.body.replace(/<li>[^<]*<\/li>/g, "").includes("PRIVATE-MARKER-7731"), "the refused page draws the private card");
});

test("a stale or missing shared picture is caught: a picture must be the one its text draws", opts, () => {
  // The same text drawn on the same computer gives the same picture, byte for byte, so a picture is checked by
  // drawing its text again. The refreshed set's picture passes; the old set's picture, or none, fails.
  const owner = example("cedar-clinic-overview.md");
  const first = model.share(owner).text;
  const again = model.share(owner.replace("- alone: The IT document gives no reason or link for it.\n",
    "- alone: The IT document gives no reason or link for it.\n- private: yes\n"), ["clinic's own server"]).text;
  assert.ok(first && again && first !== again);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-bundle-"));
  try {
    const oldPng = path.join(dir, "old.png"), freshPng = path.join(dir, "fresh.png"), check = path.join(dir, "check.png");
    draw(first, { png: oldPng });
    draw(again, { png: freshPng });
    const belongs = (text, png) => {
      if (!fs.existsSync(png)) return false;
      draw(text, { png: check });
      return fs.readFileSync(check).equals(fs.readFileSync(png));
    };
    assert.ok(belongs(again, freshPng), "the refreshed picture does not match its own text");
    assert.ok(!belongs(again, oldPng), "the old picture passed as the refreshed one");
    assert.ok(!belongs(again, path.join(dir, "absent.png")), "a missing picture passed");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a shared folder with its own page files draws on its own", opts, () => {
  const shared = example("cedar-clinic-overview-shared.md");
  const prepare = (doc) => {
    fs.mkdirSync(path.join(doc, "shared"));
    fs.cpSync(path.join(doc, "decisionflow"), path.join(doc, "shared/decisionflow"), { recursive: true });
    fs.copyFileSync(path.join(doc, "map.html"), path.join(doc, "shared/map.html"));
    fs.rmSync(path.join(doc, "decisionflow"), { recursive: true });    // nothing from the owner's folder is used
  };
  const d = draw(shared, { prepare, at: "shared/map.html" });
  assert.equal(d.state, "ready", d.problems.join(" | "));
  // Without its own page files, the page in shared/ never draws (the steps say to copy them).
  const lost = draw(shared, { prepare: (doc) => { fs.mkdirSync(path.join(doc, "shared")); fs.copyFileSync(path.join(doc, "map.html"), path.join(doc, "shared/map.html")); }, at: "shared/map.html" });
  assert.equal(lost.state, "none");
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

test("a column heading wider than its column is refused; an ordinary long heading wraps", opts, () => {
  const d = draw(wide(6, "W".repeat(40)));
  assert.equal(d.state, "refused");
  assert.ok(d.problems.some((p) => /^Line \d+: the column heading "W{40}" is wider than its column/.test(p)), d.problems.join(" | "));
  assert.equal(draw(wide(6, "What it must do in the first release")).state, "ready");
});

test("a font that does not load is a refusal that names the file", opts, () => {
  const d = draw(example("cedar-clinic-prd.md"), { prepare: (doc) => fs.rmSync(path.join(doc, "decisionflow/fonts/PlusJakartaSans-Regular.ttf")) });
  assert.equal(d.state, "refused");
  assert.ok(d.problems.some((p) => p.includes("PlusJakartaSans-Regular.ttf did not load")), d.problems.join(" | "));
});

test("a refused page lists problems and is never marked ready", opts, () => {
  const d = draw("# Broken\n- date: 2026-13-01\n");
  assert.equal(d.state, "refused");
  assert.ok(d.problems.length >= 2);
  assert.ok(!/class="board"/.test(d.body));
});

test("printing gives one page the size of the map: the overview, the PRD, a wide and a tall map", opts, () => {
  const tall = ["# Tall", "- date: 2026-10-08", "## One"];
  for (let k = 0; k < 12; k++) tall.push(`### t${k} | ${k ? "decision" : "start"} | S`, "A card " + k, "- why: " + "A reason that wraps over lines. ".repeat(6).trim(), ...(k ? ["- when: Approved 1 Oct"] : []));
  tall.push("## Two", "### u | decision | S", "U", "- when: Approved 1 Oct", "## Links");
  for (let k = 0; k < 11; k++) tall.push(`- t${k} -> t${k + 1}`);
  tall.push("- t0 -> u");
  const cases = [["shared overview", example("cedar-clinic-overview-shared.md")], ["PRD", example("cedar-clinic-prd.md")], ["six columns", wide(6)], ["tall", tall.join("\n")]];
  for (const [name, text] of cases) {
    const d = draw(text, { pdf: true });
    assert.equal(d.state, "ready", name + ": " + d.problems.join(" | "));
    const p = pdfPages(d.pdf);
    assert.equal(p.pages, 1, name + ": the PDF has " + p.pages + " pages");
    assert.ok(Math.abs(p.w - d.size[0] * 0.75) <= 1.5, `${name}: PDF width ${p.w} pt for a ${d.size[0]} px map`);
    assert.ok(Math.abs(p.h - d.size[1] * 0.75) <= 1.5, `${name}: PDF height ${p.h} pt for a ${d.size[1]} px map`);
  }
});

test("cli pictures hold the Cedar footer pixels in both looks, at twice the map's size, repeatably", opts, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-png-"));
  try {
    function measureFooter() {
      const observer = new MutationObserver(() => {
        if (document.documentElement.dataset.decisionflow !== "ready") return;
        observer.disconnect();
        const range = document.createRange();
        range.selectNodeContents(document.querySelector(".foot"));
        const r = range.getBoundingClientRect();
        document.documentElement.dataset.footerBox = JSON.stringify([r.left, r.top, r.right, r.bottom]);
      });
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-decisionflow"] });
    }
    const prepare = (doc) => {
      const file = path.join(doc, "map.html");
      fs.appendFileSync(file, "\n<script>(" + measureFooter.toString() + ")();</script>\n");
    };
    for (const name of ["cedar-clinic-overview.md", "cedar-clinic-overview-hand.md"]) {
      const png = path.join(dir, name + ".png"), again = path.join(dir, "again.png");
      const text = example(name), d = draw(text, { png, prepare });
      assert.equal(d.state, "ready", name + ": " + d.problems.join(" | "));
      const buf = fs.readFileSync(png), p = pixels(buf);
      assert.deepEqual([p.width, p.height], d.size.map(n => n * 2));
      const box = /data-footer-box="([^"]+)"/.exec(d.dom);
      assert.ok(box, name + ": footer was not measured");
      const bounds = JSON.parse(box[1].replace(/&quot;/g, '"'));
      assert.ok(bounds[1] > d.size[1] - 100, "the probe must inspect the bottom of the map");
      assert.ok(p.ink(bounds) > 100, name + ": the footer's lettering is missing from the bottom pixels");
      draw(text, { png: again, prepare });
      assert.deepEqual(fs.readFileSync(again), buf, name + ": same-input PNG bytes changed");
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the page names the same lines as the reader, even for a file that starts with a blank line", opts, () => {
  for (const lead of ["", "\n"]) {
    const text = lead + example("cedar-clinic-prd.md").replace("## What it must do", "## \u3164What it must do");
    const fromNode = model.read(text).problems[0];
    const d = draw(text);
    assert.equal(d.state, "refused");
    assert.equal(d.problems[0], fromNode, "the page and the reader disagree on the line");
  }
});

test("cli print makes one-page PDF and picture from the page, seals them, and the shared check accepts only that seal", opts, () => {
  const { spawnSync } = require("node:child_process");
  const { TEMPLATE, BROWSER } = require("./support/page.js");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-seal-"));
  try {
    const folder = path.join(dir, "shared", "my prd");          // a space in the path, as in real projects
    fs.mkdirSync(folder, { recursive: true });
    fs.cpSync(path.join(TEMPLATE, "decisionflow"), path.join(folder, "decisionflow"), { recursive: true });
    const text = example("cedar-clinic-prd.md");
    fs.writeFileSync(path.join(folder, "map.md"), text.replace(/\n/g, "\r\n"));
    fs.writeFileSync(path.join(folder, "map.html"), embed(fs.readFileSync(path.join(TEMPLATE, "map.html"), "utf8"), text).replace(/\r\n?/g, "\n"));
    fs.writeFileSync(path.join(dir, "private-words.md"), "");
    const cli = (...a) => spawnSync(process.execPath, [path.join(TEMPLATE, "decisionflow/cli.js"), ...a], { cwd: dir, encoding: "utf8" });
    const pr = cli("print", "shared/my prd", BROWSER);
    assert.equal(pr.status, 0, pr.stdout + pr.stderr);
    for (const f of ["map.pdf", "map.png", "map.seal"]) assert.ok(fs.existsSync(path.join(folder, f)), f + " missing");
    // The prints are the drawn page: one PDF page at the map's size, and a picture twice its size.
    const d = draw(text);
    const pdf = fs.readFileSync(path.join(folder, "map.pdf")).toString("latin1");
    assert.equal((pdf.match(/\/Type\s*\/Page[^s]/g) || []).length, 1, "the sealed PDF is not one page");
    const box = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/.exec(pdf);
    assert.ok(Math.abs(Number(box[1]) - d.size[0] * 0.75) <= 1.5 && Math.abs(Number(box[2]) - d.size[1] * 0.75) <= 1.5, "the sealed PDF is not the map's size");
    const png = fs.readFileSync(path.join(folder, "map.png"));
    assert.equal(png.readUInt32BE(16), d.size[0] * 2); assert.equal(png.readUInt32BE(20), d.size[1] * 2);
    // One sealed map and one without prints: the passing message counts both.
    const plain = path.join(dir, "shared", "overview");
    fs.mkdirSync(plain);
    fs.cpSync(path.join(TEMPLATE, "decisionflow"), path.join(plain, "decisionflow"), { recursive: true });
    const other = example("cedar-clinic-overview-shared.md");
    fs.writeFileSync(path.join(plain, "map.md"), other);
    fs.writeFileSync(path.join(plain, "map.html"), embed(fs.readFileSync(path.join(TEMPLATE, "map.html"), "utf8"), other));
    const both = cli("shared-check", ".");
    assert.equal(both.status, 0, both.stdout);
    assert.match(both.stdout, /2 shared map\(s\) read and checked: .* 1 with prints that match their seal, 1 without prints/);
    fs.appendFileSync(path.join(folder, "map.pdf"), " ");                  // the PDF is no longer the sealed one
    const r = cli("shared-check", ".");
    assert.equal(r.status, 1); assert.match(r.stdout, /map\.pdf is not the file that was sealed/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

const withLook = (text, look) => text.replace(/^(# .*)$/m, "$1\n- look: " + look);

test("hand draws the Cedar cards, words, links and banner with repeatable pen marks", opts, () => {
  const text = example("cedar-clinic-overview-hand.md");
  const clean = draw(example("cedar-clinic-overview.md"));
  const explicit = draw(withLook(example("cedar-clinic-overview.md"), "clean"));
  assert.equal(explicit.body, clean.body);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-hand-repeat-"));
  try {
    const first = path.join(dir, "first.png"), second = path.join(dir, "second.png");
    const hand = draw(text, { png: first });
    assert.equal(hand.state, "ready", hand.problems.join(" | "));
    assert.deepEqual(hand.cards, clean.cards);
    assert.deepEqual(hand.labels, clean.labels);
    assert.equal(hand.wires, clean.wires);
    assert.equal(hand.banner, true);
    assert.equal((hand.body.match(/class="hand-swatch"/g) || []).length, 6);
    assert.equal((hand.body.match(/class="hand-arrow"/g) || []).length, hand.wires);
    assert.match(hand.body, /class="wire to-open"[^]*?stroke-dasharray="7 6"/);
    assert.match(hand.body, /class="from"><span><span class="tape-text">PRD v2, What it is<\/span><\/span>/);
    assert.match(hand.body, /class="word">Not doing/);
    assert.doesNotMatch(hand.body, /class="word">(?:The idea|Decision)</);
    assert.equal(draw(text, { png: second }).body, hand.body);
    assert.deepEqual(fs.readFileSync(first), fs.readFileSync(second), "same map PNG bytes");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("hand keeps an explicit kind word on an idea or decision card", opts, () => {
  const text = withLook(wide(2).replace("D0\n", "D0\n- label: Our idea\n")
    .replace("D1\n", "D1\n- label: Our choice\n"), "hand");
  const d = draw(text);
  assert.equal(d.state, "ready", d.problems.join(" | "));
  assert.match(d.body, /class="word">Our idea</);
  assert.match(d.body, /class="word">Our choice</);
});

test("hand keeps the widest 40-character sources on one line in both tape positions", opts, () => {
  const wideSource = "M".repeat(40), fractionSource = "¾".repeat(40), shortSource = "Meeting 1";
  const text = [
    "# Long source", "- date: 2026-10-08", "- look: hand", "## Decisions",
    `### a | start | ${wideSource}`, "First",
    `### b | decision | ${wideSource}`, "Second", "- when: Approved 1 Oct",
    `### c | decision | ${fractionSource}`, "Third", "- when: Approved 1 Oct",
    `### d | decision | ${shortSource}`, "Fourth", "- when: Approved 1 Oct",
    "## Links", "- a -> b: next", "- c -> b: back up", "- c -> d: last"
  ].join("\n");
  assert.deepEqual(model.read(text).problems, []);

  // Record the browser layout after the page finishes. Undo each tape's rotation for the
  // measurement so it does not inflate the line height or project the text past its paper.
  function captureTape() {
    const observer = new MutationObserver(() => {
      if (document.documentElement.dataset.decisionflow !== "ready") return;
      observer.disconnect();
      const metrics = Array.from(document.querySelectorAll(".card .k .from"), (tape) => {
        const paper = tape.firstElementChild;
        const words = paper.querySelector(".tape-text") || paper;
        const textRange = document.createRange();
        textRange.selectNodeContents(words);
        const side = getComputedStyle(tape).justifySelf;
        const saved = tape.style.transform;
        tape.style.transform = "none";
        const font = getComputedStyle(words);
        const paperStyle = getComputedStyle(paper);
        const textBox = textRange.getBoundingClientRect(), tapeBox = paper.getBoundingClientRect();
        const metrics = {
          source: words.textContent,
          side,
          fontSize: parseFloat(font.fontSize),
          lines: new Set(Array.from(textRange.getClientRects(), (rect) => rect.top)).size,
          height: paper.offsetHeight,
          oneLineHeight: parseFloat(font.lineHeight) + parseFloat(paperStyle.paddingTop) + parseFloat(paperStyle.paddingBottom),
          fits: textBox.left >= tapeBox.left + parseFloat(paperStyle.paddingLeft) - 0.5 &&
            textBox.right <= tapeBox.right - parseFloat(paperStyle.paddingRight) + 0.5
        };
        tape.style.transform = saved;
        return metrics;
      });
      const result = document.createElement("script");
      result.type = "application/json";
      result.id = "tape-metrics";
      result.textContent = JSON.stringify(metrics);
      document.body.appendChild(result);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-decisionflow"] });
  }
  const d = draw(text, { prepare: (doc) => {
    const html = path.join(doc, "map.html");
    fs.writeFileSync(html, fs.readFileSync(html, "utf8")
      .replace("</body>", `<script>(${captureTape})();</script></body>`));
  } });
  assert.equal(d.state, "ready", d.problems.join(" | "));
  assert.equal(d.wires, 3, "wide strips must leave room for links in both directions");
  assert.deepEqual(d.labels, ["next", "back up", "last"]);

  const result = /<script type="application\/json" id="tape-metrics">([^]*?)<\/script>/.exec(d.dom);
  assert.ok(result, "tape measurements missing from the drawn page");
  const metrics = JSON.parse(result[1]);
  assert.deepEqual(metrics.map((tape) => [tape.source, tape.side]), [
    [wideSource, "start"], [wideSource, "end"], [fractionSource, "start"], [shortSource, "end"]
  ]);
  for (const tape of metrics) {
    const label = tape.side + " tape for " + tape.source;
    assert.equal(tape.lines, 1, label);
    assert.ok(Math.abs(tape.height - tape.oneLineHeight) <= 1, label + " is taller than one line");
    assert.ok(tape.fits, label + " is clipped by the tape");
    assert.ok(tape.fontSize >= 12, label + " is below the readable floor");
  }
  assert.equal(metrics[3].fontSize, 17, "a short source retains the normal tape size");
});

test("hand names the card line if its source still cannot fit the tape", opts, () => {
  const text = [
    "# Tape", "- date: 2026-10-08", "- look: hand", "## A",
    `### a | start | ${"M".repeat(40)}`, "First"
  ].join("\n");
  assert.deepEqual(model.read(text).problems, []);
  // Constrain only the disposable hand template so this does not depend on installed fallback fonts.
  const d = draw(text, { prepare: (doc) => {
    fs.appendFileSync(path.join(doc, "decisionflow/hand.css"), '\nhtml[data-look="hand"] { --col: 100px; }\n');
  } });
  assert.equal(d.state, "refused");
  assert.ok(d.problems.includes("Line 5: the source is too long for its tape; shorten it."), d.problems.join(" | "));
  assert.doesNotMatch(d.body, /id="card-a"/, "a refused tape is not drawn");
});

test("both looks give the same reader and drawing refusals", opts, () => {
  const crossing = [
    "# Cross", "- date: 2026-10-08",
    "## Left", "### a1 | start | S", "A1", "### a2 | decision | S", "A2", "- when: Approved 1 Oct",
    "## Right", "### b1 | decision | S", "B1", "- when: Approved 1 Oct", "### b2 | decision | S", "B2", "- when: Approved 1 Oct",
    "## Links", "- a1 -> b2: down", "- a2 -> b1: up"
  ].join("\n");
  const cases = [
    [wide(2).replace("2026-10-08", "2026-02-30"), /not a real day/],
    [wide(3, "W".repeat(40)), /wider than its column/],
    [wide(2) + ": " + "W".repeat(18), /no free place/],
    [crossing, /crosses/]
  ];
  for (const [text, reason] of cases) {
    const clean = draw(withLook(text, "clean"));
    const hand = draw(withLook(text, "hand"));
    assert.equal(clean.state, "refused");
    assert.match(clean.problems.join(" "), reason);
    assert.equal(hand.state, "refused");
    assert.deepEqual(hand.problems, clean.problems);
  }
});

test("hand refuses crowded arrowheads that the clean layout allows", opts, () => {
  const lines = ["# Many links", "- date: 2026-10-08", "## Sources"];
  for (let i = 0; i < 12; i++) lines.push(`### a${i} | start | S`, "A");
  lines.push("## Result", "### b | decision | S", "B", "- when: Approved 1 Oct", "## Links");
  for (let i = 0; i < 12; i++) lines.push(`- a${i} -> b`);
  const text = lines.join("\n");
  assert.equal(draw(text).state, "ready");
  const hand = draw(withLook(text, "hand"));
  assert.equal(hand.state, "refused");
  assert.match(hand.problems.join(" "), /pen line "a\d+ -> b" touches "a\d+ -> b"/);
});

test("hand refuses each missing handwriting face by filename", opts, () => {
  const text = withLook(wide(2), "hand");
  for (const name of ["kalam-latin-400", "kalam-latin-700", "caveat-latin-500", "caveat-latin-700"]) {
    const file = name + "-normal.woff2";
    const d = draw(text, { prepare: (doc) => fs.unlinkSync(path.join(doc, "decisionflow/fonts", file)) });
    assert.equal(d.state, "refused");
    assert.ok(d.problems.some((p) => p.includes(file + " did not load")), d.problems.join(" | "));
  }
});

test("cli print makes one sealed hand page and matching picture", opts, () => {
  const { spawnSync } = require("node:child_process");
  const { TEMPLATE, BROWSER } = require("./support/page.js");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-hand-print-"));
  try {
    const folder = path.join(dir, "shared", "hand");
    fs.cpSync(TEMPLATE, folder, { recursive: true });
    const text = model.share(example("cedar-clinic-overview-hand.md")).text;
    fs.writeFileSync(path.join(folder, "map.md"), text);
    const html = path.join(folder, "map.html");
    fs.writeFileSync(html, embed(fs.readFileSync(html, "utf8"), text).replace(/\r\n?|\n/g, "\r\n"));
    fs.writeFileSync(path.join(dir, "private-words.md"), "");
    const cli = (...args) => spawnSync(process.execPath, [path.join(TEMPLATE, "decisionflow/cli.js"), ...args], { cwd: dir, encoding: "utf8" });
    const print = cli("print", "shared/hand", BROWSER);
    assert.equal(print.status, 0, print.stdout + print.stderr);
    const d = draw(text);
    assert.equal(d.state, "ready", d.problems.join(" | "));
    assert.equal(d.banner, false);
    const { pages, w, h } = pdfPages(fs.readFileSync(path.join(folder, "map.pdf")));
    assert.equal(pages, 1);
    assert.ok(Math.abs(w - d.size[0] * 0.75) <= 1.5 && Math.abs(h - d.size[1] * 0.75) <= 1.5);
    const png = fs.readFileSync(path.join(folder, "map.png"));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], d.size.map((n) => n * 2));
    assert.ok(fs.existsSync(path.join(folder, "map.seal")));
    const check = cli("shared-check", ".");
    assert.equal(check.status, 0, check.stdout + check.stderr);
    assert.match(check.stdout, /1 with prints that match their seal/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
