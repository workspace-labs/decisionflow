// The reader's rules, one by one: each good shape is read, each bad one is refused with its line named.
const test = require("node:test");
const assert = require("node:assert/strict");
const model = require("../skills/decisionflow/assets/template/decisionflow/model.js");
const { example } = require("./support/page.js");

// A small valid map, built from parts so a test can change one thing.
function map({ head = "", cards = null, links = null } = {}) {
  return [
    "# A map", "- date: 2026-10-08", head, "",
    "## One", "",
    ...(cards || ["### a | start | PRD v1, Why", "The idea", "", "### b | decision | PRD v1, M1", "A decision", "- when: Approved 8 Oct"]),
    "", "## Links", ...(links || ["- a -> b: so"])
  ].join("\n");
}
const ok = (text) => { const r = model.read(text); assert.deepEqual(r.problems, []); return r.map; };
const refused = (text, ...parts) => {
  const r = model.read(text);
  assert.equal(r.map, null, "expected a refusal");
  for (const p of parts) assert.ok(r.problems.some((x) => x.includes(p)), `no problem mentions "${p}":\n${r.problems.join("\n")}`);
  return r.problems;
};

test("the three examples are read without a problem", () => {
  for (const f of ["cedar-clinic-overview.md", "cedar-clinic-overview-shared.md", "cedar-clinic-prd.md"]) ok(example(f));
});

test("a small map is read into columns, cards and links", () => {
  const m = ok(map());
  assert.equal(m.title, "A map");
  assert.equal(m.columns[0].cards.length, 2);
  assert.deepEqual(m.links.map((l) => [l.from, l.to, l.label]), [["a", "b", "so"]]);
});

test("a BOM, Windows line endings, trailing spaces and extra blank lines read the same", () => {
  // Line numbers move with the two blank lines added at the top; everything else must be identical.
  const strip = (m) => JSON.parse(JSON.stringify(m, (k, v) => (k === "line" ? undefined : v)));
  const plain = ok(map());
  const messy = ok("﻿\n\n" + map().split("\n").map((l) => l + "  ").join("\r\n") + "\r\n\r\n");
  assert.deepEqual(strip(messy), strip(plain));
});

test("a title, a source or a label may hold the separators as plain text", () => {
  const m = ok(map({
    cards: ["### a | start | PRD: M7", "Booking | staff -> review: yes", "", "### b | decision | PRD v1, M1", "B", "- when: Approved 8 Oct"],
    links: ["- a -> b: then -> review"]
  }));
  assert.equal(m.columns[0].cards[0].title, "Booking | staff -> review: yes");
  assert.equal(m.columns[0].cards[0].from, "PRD: M7");
  assert.equal(m.links[0].label, "then -> review");
});

test("lengths are counted in characters a reader sees", () => {
  const label = "é".repeat(18);
  ok(map({ links: ["- a -> b: " + label] }));
  refused(map({ links: ["- a -> b: " + label + "é"] }), "19 characters long; the most is 18");
  assert.equal(model.count("👍🏽"), 1);                 // an emoji with a skin tone is one character to a reader
  assert.equal(model.count("e\u0301"), 1);             // a letter and a separate accent are one
  const accents = "e\u0301".repeat(46);
  ok(map({ cards: ["### a | start | PRD v1", accents, "", "### b | decision | PRD v1, M1", "B", "- when: Approved 8 Oct"] }));
});

test("the heading: title first, a real date, no unknown or repeated lines", () => {
  refused(map().replace("# A map", "A map"), "must start with its title");
  refused(map().replace("- date: 2026-10-08", "- date: 2026-02-30"), "not a real day");
  refused(map().replace("- date: 2026-10-08", "- date: 8 Oct"), "not a real day");
  refused(map().replace("- date: 2026-10-08\n", ""), "write \"- date: YYYY-MM-DD\"");
  ok(map().replace("- date: 2026-10-08", "- date: 2028-02-29"));
  refused(map({ head: "- owner: me" }), "only \"- about:\"");
  refused(map({ head: "- about: x\n- about: y" }), "written twice");
  refused(map({ head: "- copy: public" }), "takes only \"shared\"");
});

test("look is optional, takes clean or hand, and is refused by line if invalid or repeated", () => {
  assert.equal(ok(map()).look, "clean");
  assert.equal(ok(map({ head: "- look: clean" })).look, "clean");
  assert.equal(ok(map({ head: "- look: hand" })).look, "hand");
  for (const value of ["Hand", "plain", "hand drawn"])
    assert.deepEqual(refused(map({ head: "- look: " + value })), ['Line 3: "- look:" takes only "hand" or "clean".']);
  assert.match(refused(map({ head: "- look:" }))[0], /^Line 3: "- look:" is empty/);
  for (const first of ["- look: clean", "- look: hand", "- look: plain", "- look:"])
    assert.ok(refused(map({ head: first + "\n- look: hand" })).includes('Line 4: "- look:" is written twice.'));
});

test("card lines: three parts, a real kind, an id, a source and a title", () => {
  refused(map({ cards: ["### a | start", "T"] }), "has 2");
  refused(map({ cards: ["### a | start | PRD | v1", "T"] }), "has 4");
  refused(map({ cards: ["### A_1 | start | PRD v1", "T"] }), "only lower-case");
  refused(map({ cards: ["###  | start | PRD v1", "T"] }), "one space after");
  refused(map({ cards: ["### | start | PRD v1", "T"] }), "has 2");
  refused(map({ cards: ["### a | idea | PRD v1", "T"] }), "not a kind of card");
  refused(map({ cards: ["### a | start |  ", "T"] }), "has 2");
  refused(map({ cards: ["### a | start | PRD v1", "- why: x"] }), "needs its title before");
  refused(map({ cards: ["### a | start | PRD v1"] }), "has no title");
  refused(map({ cards: ["### a | start | PRD v1", "T", "Another title"] }), "already has its title");
  refused(map({ cards: ["### a | start | PRD v1", "T", "", "### a | start | PRD v1", "U"] }), "already used on line");
  refused(map({ cards: ["### a | start | PRD v1", "#1 priority"] }), "one space after");
  refused(map({ cards: ["### a | start | PRD v1", "-not a title"] }), "may not begin with \"-\"");
});

test("card fields: known keys, once each, not empty, private only yes", () => {
  const card = (...lines) => map({ cards: ["### a | start | PRD v1", "T", ...lines, "", "### b | decision | PRD v1, M1", "B", "- when: Approved 8 Oct"] });
  refused(card("- owner: x"), "is not read on a card");
  refused(card("- why: x", "- why: y"), "written twice");
  refused(card("- why:"), "is empty");
  refused(card("- privat: yes"), "is not read on a card");   // a misspelled privacy field fails visibly
  refused(card("- private: true"), "takes only \"yes\"");
  ok(card("- see: frameflow, screen 6", "- label: Goal"));
});

test("a decided card needs when; open and start do not", () => {
  refused(map({ cards: ["### a | start | PRD v1", "T", "", "### b | decision | PRD v1, M1", "B"] }), "needs a \"- when:\" line");
  for (const kind of ["not", "later", "changed"])
    refused(map({ cards: ["### a | start | PRD v1", "T", "", `### b | ${kind} | PRD v1, M1`, "B", "- was: old (until 1 Oct)"] }), "needs a \"- when:\"");
  ok(map({ cards: ["### a | start | PRD v1", "T", "", "### b | open | TRD v5 (draft)", "Which database"] }));
});

test("history: changed needs was, several was lines stay in order, only changed and open may have them", () => {
  refused(map({ cards: ["### a | start | PRD v1", "T", "", "### b | changed | PRD v2, M1", "40 minutes", "- when: Approved 2 Nov"] }), "needs a \"- was:\"");
  const m = ok(map({ cards: ["### a | start | PRD v1", "T", "", "### b | changed | PRD v3, M1", "40 minutes", "- when: Approved 2 Nov",
    "- was: 20 minutes (until 8 Oct)", "- was: 30 minutes (until 2 Nov)"] }));
  assert.deepEqual(m.columns[0].cards[1].was, ["20 minutes (until 8 Oct)", "30 minutes (until 2 Nov)"]);
  ok(map({ cards: ["### a | start | PRD v1", "T", "", "### b | open | PRD v4, M1", "How long a visit is", "- was: 40 minutes (until 9 Nov)"] }));
  refused(map({ cards: ["### a | start | PRD v1", "T", "- was: x"] }), "only a changed card or a reopened");
  const was = (n) => Array.from({ length: n }, (_, i) => `- was: v${i} (until ${i + 1} Oct)`);
  ok(map({ cards: ["### a | start | PRD v1", "T", "", "### b | changed | PRD v9, M1", "B", "- when: Approved 2 Nov", ...was(20)] }));
  refused(map({ cards: ["### a | start | PRD v1", "T", "", "### b | changed | PRD v9, M1", "B", "- when: Approved 2 Nov", ...was(21)] }), "more than 20");
  refused(map({ cards: ["### a | start | PRD v1", "T", "", "### b | changed | PRD v2, M1", "B", "- when: Approved 2 Nov", "- was: old"] }), "ends with the real day it stopped being true");
  for (const bad of ["old (until someday)", "old (until 32 Oct)", "old (until 2026-02-30)", "old (until 8 October)"])
    refused(map({ cards: ["### a | start | PRD v1", "T", "", "### b | changed | PRD v2, M1", "B", "- when: Approved 2 Nov", "- was: " + bad] }), "real day");
  for (const good of ["old (until 8 Oct)", "old (until 8 Oct 2026)", "old (until 2026-10-08)"])
    ok(map({ cards: ["### a | start | PRD v1", "T", "", "### b | changed | PRD v2, M1", "B", "- when: Approved 2 Nov", "- was: " + good] }));
});

test("links: known ids, not to itself, once per pair in either direction, not out of an open card", () => {
  refused(map({ links: ["- a -> z: so"] }), "no card has that id");
  refused(map({ links: ["- a -> a"] }), "cannot link to itself");
  refused(map({ links: ["- a -> b: so", "- b -> a: back"] }), "already linked on line");
  refused(map({ links: ["- a -> b:"] }), "but no label");
  refused(map({ links: ["- a => b"] }), "a link is written");
  ok(map({ links: ["- a -> b"] }));
  refused(map({ cards: ["### a | open | PRD v1", "Q", "", "### b | decision | PRD v1, M1", "B", "- when: Approved 8 Oct"], links: ["- a -> b"] }), "starts at the open card");
});

test("the link rule: next column or very next card only", () => {
  const three = (links) => [
    "# M", "- date: 2026-10-08",
    "## One", "### a | start | S", "A", "### a2 | decision | S", "A2", "- when: Approved 1 Oct", "### a3 | decision | S", "A3", "- when: Approved 1 Oct",
    "## Two", "### b | decision | S", "B", "- when: Approved 1 Oct",
    "## Three", "### c | decision | S", "C", "- when: Approved 1 Oct",
    "## Links", ...links
  ].join("\n");
  ok(three(["- a -> a2", "- a2 -> a3", "- a -> b", "- b -> c"]));
  ok(three(["- a -> a2", "- a3 -> a2", "- b -> a", "- c -> b"]));       // either direction
  refused(three(["- a -> a2", "- a -> a3", "- a -> b", "- b -> c"]), "not next to each other");
  refused(three(["- a -> a2", "- a2 -> a3", "- a -> c", "- b -> c"]), "2 columns apart");
});

test("every card connects, unless the map has one card", () => {
  refused(map({ links: [] }), "has no link", "\"a\"", "\"b\"");
  ok(["# One card", "- date: 2026-10-08", "## Only", "### a | start | Meeting 1", "The idea", "## Links"].join("\n"));
  ok(["# One card", "- date: 2026-10-08", "## Only", "### a | start | Meeting 1", "The idea"].join("\n"));
});

test("sections: cards sit under a column, links come last and once, no stray lines", () => {
  refused(map().replace("## One", ""), "must sit under a column");
  refused(map() + "\n## Two\n### c | decision | S\nC\n- when: Approved 1 Oct", "must be the last section");
  refused(map() + "\n## Links\n", "second \"## Links\"");
  refused(map().replace("## One\n", "## One\nstray words\n"), "under a column heading, write cards");
  refused(map().replace("## One", "##"), "needs a heading");
  refused(map().replace("- date: 2026-10-08", "- date: 2026-10-08\n<!-- note -->"), "cannot carry");
  refused(map().replace("The idea", "The </script> idea"), "cannot carry");
  refused("", "empty");
});

test("the shared copy may not hold a private card", () => {
  const priv = map({ cards: ["### a | start | PRD v1", "T", "", "### b | decision | PRD v1, M1", "SECRET-MARKER-1", "- when: Approved 8 Oct", "- private: yes"] });
  assert.equal(model.privates(ok(priv)), 1);
  refused(priv.replace("- date: 2026-10-08", "- date: 2026-10-08\n- copy: shared"), "this is the shared copy");
  const shared = model.read(example("cedar-clinic-overview-shared.md"));
  assert.equal(model.privates(shared.map), 0);
  assert.ok(!example("cedar-clinic-overview-shared.md").includes("Server keys"), "the private card's words are in the shared copy");
});

test("limits: columns, cards in a column, cards in a map", () => {
  const cols = (n, per) => {
    const lines = ["# Big", "- date: 2026-10-08"];
    for (let c = 0; c < n; c++) { lines.push("## C" + c); for (let k = 0; k < per; k++) lines.push(`### c${c}-${k} | decision | S`, "T", "- when: Approved 1 Oct"); }
    lines.push("## Links");
    for (let c = 0; c < n; c++) for (let k = 0; k + 1 < per; k++) lines.push(`- c${c}-${k} -> c${c}-${k + 1}`);
    return lines.join("\n");
  };
  ok(cols(5, 12));                                         // 60 cards: the most
  refused(cols(7, 1), "7 columns; the most is 6");
  refused(cols(1, 13), "13 cards; the most is 12");
  refused(cols(6, 11), "66 cards; the most is 60");
});

test("no line may start with a space or tab: an indented privacy line is never a title", () => {
  refused(map({ cards: ["### a | start | PRD v1", "  - private: yes", "", "### b | decision | PRD v1, M1", "B", "- when: Approved 8 Oct"] }), "starts with a space or a tab");
  refused(map().replace("- date:", "\t- date:"), "starts with a space or a tab");
  ok(map() + "\n   \n\t\n");                                   // lines of only spaces or tabs are blank lines
  ok(map().replace("- when: Approved 8 Oct", "- when:\tApproved 8 Oct"));      // a tab after the colon is read
  refused(map().replace("- when: Approved 8 Oct", "- when:\u00a0Approved 8 Oct"), "another kind of space");
  refused(map().replace("- date: 2026-10-08", "- date:\t\u00a02026-10-08"), "another kind of space");   // a tab, then a non-breaking space
  ok(map().replace("- date: 2026-10-08", "- date: \t 2026-10-08"));                                     // spaces and tabs only
});

test("a draft is never decided; start and open cards carry no approval date", () => {
  for (const kind of ["decision", "not", "later", "start"])
    refused(map({ cards: ["### a | start | PRD v1", "T", "", `### b | ${kind} | TRD v5 (draft)`, "B", ...(kind === "start" ? [] : ["- when: Approved 8 Oct"])] }), "comes from a draft");
  ok(map({ cards: ["### a | start | PRD v1", "T", "", "### b | open | TRD v5 (Draft)", "Which database"] }));
  refused(map({ cards: ["### a | start | PRD v1", "T", "- when: Approved 8 Oct", "", "### b | decision | PRD v1, M1", "B", "- when: Approved 8 Oct"] }), "a start card has no approval date");
  refused(map({ cards: ["### a | start | PRD v1", "T", "", "### b | open | PRD v1", "Q", "- when: Approved 8 Oct"] }), "a open card has no approval date");
});

test("a reopened card keeps the last approved value as history", () => {
  const m = ok(map({ cards: ["### a | start | PRD v1", "T", "", "### b | open | PRD v4, M1", "How long a visit is",
    "- was: 20 minutes (until 8 Oct)", "- was: 40 minutes (until 9 Nov)"] }));
  assert.deepEqual(m.columns[0].cards[1].was, ["20 minutes (until 8 Oct)", "40 minutes (until 9 Nov)"]);
});

test("ids are ordinary names, even ones JavaScript uses itself", () => {
  ok(["# One card", "- date: 2026-10-08", "## Only", "### constructor | start | Meeting 1", "The idea"].join("\n"));
  refused(map({ links: ["- a -> b", "- a -> constructor"] }), "no card has that id");
  refused(map({ links: ["- a -> b", "- toString -> b"] }), "no card has that id");
});

test("a bad date names its line", () => {
  refused(map().replace("- date: 2026-10-08", "- date: 2026-02-30"), "Line 2: the date");
});

test("boundaries named by the reviewer: lower-case links heading, bare pipes, ### with no space, exact limits", () => {
  // "## links" in lower case is an ordinary column heading; only "## Links" starts the links.
  ok(map().replace("## One", "## links").replace("## Links", "## Links"));
  refused(map({ cards: ["### a|start|PRD v1", "T"] }), "has 1");
  refused(map({ cards: ["###a | start | PRD v1", "T"] }), "one space after");
  ok(map({ links: ["- a -> b: " + "x".repeat(18)] }));
  ok(map({ cards: ["### " + "a".repeat(20) + " | start | S", "T", "", "### b | decision | S", "B", "- when: Approved 1 Oct"], links: ["- " + "a".repeat(20) + " -> b"] }));
  refused(map({ cards: ["### " + "a".repeat(21) + " | start | S", "T", "", "### b | decision | S", "B", "- when: Approved 1 Oct"], links: ["- " + "a".repeat(21) + " -> b"] }), "21 characters long; the most is 20");
  refused(map({ cards: ["### a | start | PRD v1", "T", "- was: x (until 1 Oct)"] }), "only a changed card or a reopened");
});

test("alone: only with no link, and it lets a card stand without one", () => {
  ok(map({ links: [], cards: ["### a | start | PRD v1", "T", "- alone: The PRD names no link", "", "### b | decision | PRD v1, M1", "B", "- when: Approved 8 Oct", "- alone: The PRD names no link"] }));
  refused(map({ cards: ["### a | start | PRD v1", "T", "- alone: none", "", "### b | decision | PRD v1, M1", "B", "- when: Approved 8 Oct"] }), "has links, so take its \"- alone:\"");
  refused(map({ links: [] }), "has no link", "Never invent a link");
});

test("share() removes every private card and every link that touches one, and nothing else", () => {
  const owner = example("cedar-clinic-overview.md");
  const r = model.share(owner);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.removed, ["keys"]);
  assert.equal(r.text, example("cedar-clinic-overview-shared.md"), "the shared example is not what share() makes");
  assert.ok(!r.text.includes("Server keys") && !/^### keys /m.test(r.text));
  assert.equal(model.privates(model.read(r.text).map), 0);
  // A card made private on a refresh: if it leaves a card with no link, the shared copy is refused and NO text comes back.
  const refreshed = owner.replace("### login | decision | IT v1, Login\nThe front desk signs in with Microsoft 365\n", "### login | decision | IT v1, Login\nPRIVATE-MARKER-41\n- private: yes\n");
  const again = model.share(refreshed);
  assert.deepEqual(again.removed.sort(), ["keys", "login"]);
  assert.equal(again.text, null, "a refused shared copy still returned text to write");
  assert.ok(again.problems.some((p) => p.includes("\"trd\" has no link")));
  assert.equal(model.share("# Broken").text, null);                 // a map with problems is not shared at all
});

test("the hand overview differs only by its look and share() keeps either look line as written", () => {
  const owner = example("cedar-clinic-overview.md");
  const hand = example("cedar-clinic-overview-hand.md");
  const date = "- date: 2026-10-10";
  assert.equal(hand, owner.replace(date, date + "\n- look: hand"));
  assert.equal(ok(hand).look, "hand");
  const expected = example("cedar-clinic-overview-shared.md");
  for (const look of ["hand", "clean"]) {
    const line = "- look:\t " + look + "  ";
    const shared = model.share(owner.replace(date, line + "\n" + date));
    assert.deepEqual(shared.problems, []);
    assert.deepEqual(shared.removed, ["keys"]);
    assert.equal(shared.text, expected.replace(date, line + "\n" + date));
    assert.equal(ok(shared.text).look, look);
  }
});

test("share() refuses a shared copy that still holds a listed private word, anywhere, naming the line", () => {
  const owner = example("cedar-clinic-overview.md")
    .replace("- by: The clinic manager", "- by: RND2-KEY-7731 and the clinic manager")
    .replace("- m4 -> login: desk signs in", "- m4 -> login: RND2-LABEL-7950");
  const free = model.share(owner);                                  // nothing listed: the reader cannot know
  assert.ok(free.text.includes("RND2-KEY-7731") && free.text.includes("RND2-LABEL-7950"));
  const checked = model.share(owner, ["rnd2-key-7731", "RND2-LABEL-7950", " "]);
  assert.equal(checked.text, null);
  assert.ok(checked.problems.some((p) => /line 4: it still holds the private words "rnd2-key-7731"/.test(p)), checked.problems.join(" | "));
  assert.ok(checked.problems.some((p) => p.includes("\"RND2-LABEL-7950\"")));
  assert.deepEqual(model.share(example("cedar-clinic-overview.md"), ["RND2-KEY-7731", "RND2-LABEL-7950"]).problems, []);
});

test("share() keeps every untouched line exactly, including blank lines; a removed card takes its own blank lines", () => {
  const owner = ["# M", "", "", "", "- date: 2026-10-08", "", "## C", "### a | start | S", "A mentions b", "- alone: The documents name no link", "", "",
    "### b | decision | S", "B", "- when: Approved 1 Oct", "- alone: The documents name no link", "- private: yes", "", "## Links"].join("\r\n");
  const r = model.share("﻿" + owner);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.removed, ["b"]);
  assert.equal(r.text, ["# M", "", "", "", "- date: 2026-10-08", "- copy: shared", "", "## C", "### a | start | S", "A mentions b",
    "- alone: The documents name no link", "", "", "## Links"].join("\n"));
});

test("headings take exactly one space; only \"## Links\" starts the links", () => {
  refused(map().replace("## Links", "##  Links"), "one space after");
  refused(map().replace("# A map", "#  A map"), "one space after");
  refused(map().replace("## One", "##\tOne"), "one space after");
  ok(map().replace("## One", "## Links to other maps"));       // a column may be called anything else
});

test("round 3: named-month history days are real calendar days", () => {
  const card = (v) => map({ cards: ["### a | start | PRD v1", "T", "", "### b | changed | PRD v2, M1", "B", "- when: Approved 2 Nov", "- was: " + v] });
  for (const bad of ["x (until 31 Apr)", "x (until 29 Feb 2026)", "x (until 0 Oct)", "x (until 31 Jun 2027)"]) refused(card(bad), "real day");
  for (const good of ["x (until 30 Apr)", "x (until 29 Feb)", "x (until 29 Feb 2028)", "x (until 31 Dec 2026)", "x (until 2028-02-29)"]) ok(card(good));
});

test("round 3: any mix of spaces after a heading's # signs is refused; the field help names alone", () => {
  for (const bad of ["# \tA map", "# A map"]) refused(map().replace("# A map", bad), "one space after");
  for (const bad of ["## \tOne", "## One", "##  One"]) refused(map().replace("## One", bad), "one space after");
  refused(map().replace("## Links", "## \tLinks"), "one space after");
  refused(map({ cards: ["### \ta | start | PRD v1", "T"] }), "one space after");
  refused(map({ cards: ["### a | start | PRD v1", "T", "- owner: x"] }), "see, alone or private");
});

test("round 3: a listed private word is found however its letters are stored", () => {
  const owner = example("cedar-clinic-overview.md").replace("- by: The clinic manager", "- by: Café-7731 and the clinic manager");
  for (const listed of ["CAFÉ-7731", "café-7731", "Café-7731", "ＣＡＦＥ́-7731"]) {
    const r = model.share(owner, [listed]);
    assert.equal(r.text, null, "not refused for " + JSON.stringify(listed));
    assert.ok(r.problems.some((p) => p.startsWith("Shared copy, line 4:")), r.problems.join(" | "));
  }
  assert.deepEqual(model.share(owner, []).problems, []);         // an empty list checks nothing: the owner reads
});

test("round 4: an invisible character after a heading's space or a field's colon is refused", () => {
  for (const z of ["​", "⁠", "﻿"]) {
    refused(map().replace("# A map", "# " + z + "A map"), "one space after");
    refused(map().replace("## One", "## " + z + "One"), "one space after");
    refused(map().replace("- date: 2026-10-08", "- date: " + z + "2026-10-08"), "another kind of space");
  }
});

test("round 4: a listed Greek word is found in any case, the final sigma included", () => {
  const owner = example("cedar-clinic-overview.md").replace("- by: The clinic manager", "- by: ΟΣ-7731 and the clinic manager");
  for (const listed of ["οσ-7731", "ος-7731", "ΟΣ-7731"]) assert.equal(model.share(owner, [listed]).text, null, "not refused for " + listed);
});

test("round 5: ß and ẞ are one letter to the word check; marks cannot start a heading or a field", () => {
  const base = example("cedar-clinic-overview.md");
  for (const [put, listed] of [["STRAẞE-7731", "straße-7731"], ["straße-7731", "STRAẞE-7731"]])
    assert.equal(model.share(base.replace("- by: The clinic manager", "- by: " + put + " and the clinic manager"), [listed]).text, null, put + " / " + listed);
  for (const z of ["͏", "️", "́"]) {
    refused(map().replace("# A map", "# " + z + "A map"), "one space after");
    refused(map().replace("## One", "## " + z + "One"), "one space after");
    refused(map({ head: "- about: " + z + "x" }), "another kind of space");
  }
  ok(map({ head: "- about: «Quoted» Ünïcode, é and é after a letter" }));
});

test("round 6: characters that draw as nothing cannot start or fill a heading, a title or a field", () => {
  for (const z of ["ㅤ", "⠀", "ᅟ", "ﾠ", "　"]) {
    refused(map().replace("# A map", "# " + z), "one space after");
    refused(map().replace("# A map", "# " + z + "A map"), "one space after");
    refused(map().replace("## One", "## " + z + "One"), "one space after");
    refused(map({ head: "- about: " + z + "x" }), "another kind of space");
    refused(map({ cards: ["### a | start | PRD v1", z + "T", "", "### b | decision | PRD v1, M1", "B", "- when: Approved 8 Oct"] }),
      z === "\u3000" ? "starts with a space" : "starts with a visible character");   // a wide space is caught as an indent
  }
});

test("round 6: the private-words list is read one word per line, and leaks() finds them with the line", () => {
  assert.deepEqual(model.readWords("# Private words\n\n- own server\n-x\n- Café 77  \r\nnot a word\n"), ["own server", "Café 77"]);
  const shared = example("cedar-clinic-overview-shared.md");
  assert.deepEqual(model.leaks(shared, ["nothing-like-this"]), []);
  const found = model.leaks(shared, model.readWords("- OWN SERVER\n"), "shared/overview/map.md");
  assert.ok(found.length === 1 && found[0].startsWith("shared/overview/map.md, line "), found.join(" | "));
});
