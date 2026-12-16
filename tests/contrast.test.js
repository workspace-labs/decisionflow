// Every text colour in the page's style is readable on every background it is drawn on: at least 4.5:1 (WCAG AA).
// The colours are read from decisionflow.css itself, so a change there is checked here.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const css = fs.readFileSync(path.join(__dirname, "../skills/decisionflow/assets/template/decisionflow/decisionflow.css"), "utf8");
const vars = Object.fromEntries([...css.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test("every text colour reaches 4.5:1 where it is used", () => {
  const white = "#ffffff";
  const pairs = [
    ["ink on the paper", vars.ink, vars.paper], ["ink on a card", vars.ink, white],
    ["body text on a card", vars.body, white], ["quiet text on a card", vars.mid, white],
    ["quiet text on the paper (labels, key, footer)", vars.mid, vars.paper],
    ["quiet text on an open card", vars.mid, vars["open-bg"]], ["body text on an open card", vars.body, vars["open-bg"]],
    ["Decision", vars.decision, white], ["Changed", vars.changed, white], ["Not doing", vars.not, white],
    ["Later", vars.later, white], ["Still open", vars.open, vars["open-bg"]],
    ["the Not for sharing line", vars.not, "#fde8e6"]
  ];
  for (const [what, fg, bg] of pairs) {
    assert.ok(fg && bg, "a colour is missing for: " + what);
    const r = ratio(fg, bg);
    assert.ok(r >= 4.5, `${what}: ${r.toFixed(2)}:1 (${fg} on ${bg})`);
  }
});

test("hand lettering reaches 4.5:1 on its paper, card, tape, highlight and privacy banner", () => {
  const hand = fs.readFileSync(path.join(__dirname, "../skills/decisionflow/assets/template/decisionflow/hand.css"), "utf8");
  const colours = Object.fromEntries([...hand.matchAll(/--hand-([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
  // The highlight over a dot is darker than the highlight over plain paper. The darkest tape
  // layers (10% shading and 5% grain) over e7d8ae still leave each channel above cfc096.
  const pairs = [
    ["ink on paper", colours.ink, colours.paper],
    ["ink over a dot", colours.ink, colours.dot],
    ["ink on card", colours.ink, colours.card],
    ["heading ink on the highlight over a dot", colours.ink, "#edd779"],
    ["pencil on paper and link labels", colours.pencil, colours.paper],
    ["pencil over a dot", colours.pencil, colours.dot],
    ["pencil on card", colours.pencil, colours.card],
    ["not doing", colours.red, colours.card],
    ["changed", colours.green, colours.card],
    ["still open and the question mark", colours["amber-text"], colours.card],
    ["later", colours.purple, colours.card],
    ["source on tape", colours["tape-ink"], colours.tape],
    ["source at the tape's darkest grain", colours["tape-ink"], "#cfc096"],
    ["Not for sharing", colours["banner-ink"], colours.banner]
  ];
  for (const [what, fg, bg] of pairs) {
    assert.ok(fg && bg, "a colour is missing for: " + what);
    const r = ratio(fg, bg);
    assert.ok(r >= 4.5, `${what}: ${r.toFixed(2)}:1 (${fg} on ${bg})`);
  }
});
