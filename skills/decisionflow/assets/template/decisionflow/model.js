/* decisionflow: reads the text copy of a decision map, or refuses it in plain words.
   No page access here (no `document`), so the same file runs in a browser and in Node's tests.
   The shape it reads is documented in references/map-format.md. */
(function (root) {
  "use strict";

  var VERSION = "0.2.1";

  var KINDS = ["start", "decision", "changed", "not", "later", "open"];
  var WORDS = { start: "The idea", decision: "Decision", changed: "Changed", not: "Not doing", later: "Later", open: "Still open" };
  // A decided card must say when it was approved: the evidence that it is a decision, not a draft (ADR 0005).
  var NEEDS_WHEN = ["decision", "changed", "not", "later"];
  // "was" keeps history: required on a changed card, allowed on an open card (a decision reopened).
  var MAY_HAVE_WAS = ["changed", "open"];
  var HEAD_KEYS = ["about", "selection", "by", "date", "copy", "look"];
  var CARD_KEYS = ["why", "when", "was", "label", "see", "alone", "private"];
  // Kinds that carry no approval date: the idea itself, and what is not decided.
  var NO_WHEN = ["start", "open"];
  var DRAFT = /\bdraft\b/i;
  // The day a value stopped being true: "(until 8 Oct)", "(until 8 Oct 2026)" or "(until 2026-10-08)".
  var MONTHS = "Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec";
  var UNTIL = new RegExp("\\(until (?:([1-9]|[12]\\d|3[01]) (" + MONTHS + ")(?: \\d{4})?|(\\d{4}-\\d{2}-\\d{2}))\\)$");
  var LIMITS = {
    title: 80, about: 220, selection: 160, by: 60, column: 40, id: 20, from: 40, cardTitle: 90,
    why: 220, when: 60, was: 160, label: 30, see: 60, alone: 80, linkLabel: 18
  };
  var MAX = { columns: 6, cardsPerColumn: 12, cards: 60, links: 120, was: 20 };
  var ID = /^[a-z0-9-]+$/;

  /* Characters are counted as the reader sees them: an accented letter is one whether it is stored as one
     code or as a letter and an accent, and an emoji with a skin tone is one. Intl.Segmenter does this in Node
     16+ and current browsers; without it, code points are counted (an accent written separately counts twice). */
  var segmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("en", { granularity: "grapheme" }) : null;
  function count(s) {
    if (segmenter) { var n = 0, it = segmenter.segment(s)[Symbol.iterator](); while (!it.next().done) n++; return n; }
    return Array.from(s).length;
  }

  function clean(text) {
    return String(text == null ? "" : text).replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  }

  function realDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return false;
    var y = +m[1], mo = +m[2], d = +m[3];
    var days = [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return mo >= 1 && mo <= 12 && d >= 1 && d <= days[mo - 1];
  }

  // "(until 8 Oct)", "(until 8 Oct 2026)" or "(until 2026-10-08)", each a real calendar day. Without a year,
  // 29 Feb is allowed (some year has it); with one, the year decides.
  function realUntil(value) {
    var u = UNTIL.exec(value);
    if (!u) return false;
    if (u[3]) return realDate(u[3]);
    var month = MONTHS.split("|").indexOf(u[2]) + 1, year = (/ (\d{4})\)$/.exec(value) || [])[1];
    var day = ("0" + u[1]).slice(-2), mm = ("0" + month).slice(-2);
    return realDate((year || "2024") + "-" + mm + "-" + day);
  }

  // "- key: value" → [key, value]; anything else → null. The key is lower-case letters only; after the colon
  // come one or more spaces or tabs (map-format.md, "How lines are read").
  /* A visible character: a letter, digit, punctuation mark or symbol that is not one of the characters that
     draw as nothing (Hangul fillers, the blank Braille pattern, wide and narrow spaces). */
  var BLANKS = /[\u115F\u1160\u3164\uFFA0\u2800\u2000-\u200A\u202F\u205F\u3000]/;
  var SEEN = /[\p{L}\p{N}\p{P}\p{S}]/u;
  function visibleStart(t) { var c = Array.from(t)[0] || ""; return SEEN.test(c) && !BLANKS.test(c); }
  function hasVisible(t) { return Array.from(t).some(function (c) { return SEEN.test(c) && !BLANKS.test(c); }); }

  function field(line) {
    var m = /^- ([a-z]+):(?:[ \t]+(.*))?$/.exec(line);
    if (!m) return null;
    if (m[2] && !(visibleStart(m[2]) && hasVisible(m[2]))) return null;   // the value starts with a visible character
    return [m[1], m[2] || ""];
  }

  /* Reads the text copy. Returns { map, problems }: map is null when there are problems.
     Each problem is one plain sentence that names the line it is about. */
  function read(text) {
    var lines = clean(text).split("\n");
    var problems = [];
    var map = { title: "", about: "", selection: "", by: "", date: "", copy: "", look: "", columns: [], links: [] };
    var where = "top";            // top | head | column | card | links
    var column = null, card = null, linksAt = 0, sawTitle = false;
    var cardsById = Object.create(null);   // no inherited names: an id such as "constructor" is an ordinary id
    var dateLine = 0, sawLook = false;

    function say(n, msg) { problems.push("Line " + n + ": " + msg); }
    function tooLong(n, what, value, limit) {
      var c = count(value);
      if (c > limit) say(n, what + " is " + c + " characters long; the most is " + limit + ".");
    }
    function closeCard() {
      if (!card) return;
      var at = "Line " + card.line + ": ";
      if (!card.title) problems.push(at + "the card \"" + card.id + "\" has no title on the line after it.");
      if (card.kind === "changed" && !card.was.length)
        problems.push(at + "the changed card \"" + card.id + "\" needs a \"- was:\" line saying what it was before.");
      if (card.was.length && MAY_HAVE_WAS.indexOf(card.kind) < 0)
        problems.push(at + "only a changed card or a reopened (open) card has \"- was:\" lines; \"" + card.id + "\" is " + card.kind + ".");
      if (NEEDS_WHEN.indexOf(card.kind) >= 0 && !card.when)
        problems.push(at + "the " + card.kind + " card \"" + card.id + "\" needs a \"- when:\" line saying when it was approved, for example \"Approved 8 Oct\". A choice that is not approved yet is an open card.");
      if (NO_WHEN.indexOf(card.kind) >= 0 && card.when)
        problems.push(at + "a " + card.kind + " card has no approval date; take \"- when:\" off \"" + card.id + "\", or make it a decided kind if it really was approved.");
      if (card.kind !== "open" && DRAFT.test(card.from))
        problems.push(at + "\"" + card.id + "\" comes from a draft (\"" + card.from + "\"), so it can only be an open card. A draft is not a decision.");
      card = null;
    }

    lines.forEach(function (raw, i) {
      var n = i + 1;
      var line = raw.replace(/[ \t]+$/, "");
      if (!line.trim()) return;
      if (/^\s/.test(line)) { say(n, "the line starts with a space or a tab. Every line starts at the left edge, so nothing indented is read as something else."); return; }
      var hm = /^(#{1,3})([^#][\s\S]*)$/.exec(line);
      if (hm && !(hm[2].charAt(0) === " " && visibleStart(hm[2].slice(1)))) { say(n, "write one space after the \"#\" signs of a heading, no more."); if (!sawTitle) { sawTitle = true; where = "head"; } return; }
      if (/<!--|<\/script/i.test(line)) { say(n, "the text holds \"<!--\" or \"</script\", which the page cannot carry. Write it another way."); return; }

      if (!sawTitle) {
        sawTitle = true; where = "head";
        var t = /^# (.+)$/.exec(line);
        if (!t) { say(n, "the map must start with its title, a line that begins with \"# \"."); return; }
        map.title = t[1].trim(); tooLong(n, "The title", map.title, LIMITS.title);
        if (!hasVisible(map.title)) say(n, "the title has no visible words.");
        return;
      }

      if (/^## /.test(line) || line === "##") {
        closeCard();
        var heading = line.slice(3);
        if (heading === "Links") {
          if (linksAt) say(n, "there is a second \"## Links\" section (the first is on line " + linksAt + "); keep all links in one.");
          linksAt = linksAt || n; where = "links"; column = null; return;
        }
        if (linksAt) say(n, "\"## Links\" must be the last section; this column comes after it.");
        if (!heading) say(n, "a column needs a heading after \"## \".");
        tooLong(n, "The column heading", heading, LIMITS.column);
        column = { title: heading, cards: [], line: n };
        map.columns.push(column); where = "column"; return;
      }

      if (/^### /.test(line)) {
        closeCard();
        if (where !== "column" && where !== "card") { say(n, "a card must sit under a column (a line that begins with \"## \")."); return; }
        var parts = line.slice(4).split(" | ").map(function (p) { return p.trim(); });
        if (parts.length !== 3) { say(n, "a card line has three parts joined by \" | \": id | kind | where it is written. This one has " + parts.length + "."); return; }
        var id = parts[0], kind = parts[1], from = parts[2];
        if (!id) say(n, "the card has no id before the first \" | \".");
        else if (!ID.test(id)) say(n, "the id \"" + id + "\" may use only lower-case letters, digits and \"-\".");
        tooLong(n, "The id", id, LIMITS.id);
        if (KINDS.indexOf(kind) < 0) say(n, "\"" + kind + "\" is not a kind of card; use one of: " + KINDS.join(", ") + ".");
        if (!from) say(n, "the card \"" + id + "\" must say where it is written (the third part), for example \"PRD v2, M7\".");
        tooLong(n, "Where it is written", from, LIMITS.from);
        if (id && cardsById[id]) say(n, "the id \"" + id + "\" is already used on line " + cardsById[id].line + ".");
        card = { id: id, kind: kind, from: from, title: "", why: "", when: "", was: [], label: "", see: "", alone: "", private: false, line: n, column: map.columns.length - 1, seen: {} };
        if (id && !cardsById[id]) cardsById[id] = card;
        column.cards.push(card); where = "card"; return;
      }

      if (/^- [a-z]+:/.test(line) && !field(line)) { say(n, "after the colon, write ordinary spaces or tabs and then the words; this line has another kind of space there."); return; }
      if (/^#/.test(line)) { say(n, "only \"# \" (the title), \"## \" (a column or Links) and \"### \" (a card) start a heading."); return; }

      if (where === "head") {
        var h = field(line);
        if (!h || HEAD_KEYS.indexOf(h[0]) < 0) { say(n, "under the title only \"- about:\", \"- selection:\", \"- by:\", \"- date:\", \"- copy:\" and \"- look:\" are read; this line is not one of them."); return; }
        if (h[0] === "look" ? sawLook : map[h[0]]) { say(n, "\"- " + h[0] + ":\" is written twice."); return; }
        if (h[0] === "look") sawLook = true;
        if (!h[1]) { say(n, "\"- " + h[0] + ":\" is empty; write its words or leave the line out."); return; }
        if (h[0] === "copy" && h[1] !== "shared") { say(n, "\"- copy:\" takes only \"shared\"."); return; }
        if (h[0] === "look" && h[1] !== "hand" && h[1] !== "clean") { say(n, "\"- look:\" takes only \"hand\" or \"clean\"."); return; }
        if (h[0] === "date") dateLine = n;
        map[h[0]] = h[1]; if (LIMITS[h[0]]) tooLong(n, "\"" + h[0] + "\"", h[1], LIMITS[h[0]]);
        return;
      }

      if (where === "column") { say(n, "under a column heading, write cards (lines that begin with \"### \")."); return; }

      if (where === "card") {
        var f = field(line);
        if (!f) {
          if (/^-/.test(line)) { say(n, "this line begins with \"-\" but is not \"- key: value\"; a card's title may not begin with \"-\"."); return; }
          if (card.title) { say(n, "the card \"" + card.id + "\" already has its title; put more words in \"- why:\"."); return; }
          if (!visibleStart(line)) { say(n, "a card's title starts with a visible character."); return; }
          card.title = line.trim(); tooLong(n, "The card title", card.title, LIMITS.cardTitle); return;
        }
        if (!card.title) { say(n, "the card \"" + card.id + "\" needs its title before any \"- key:\" line."); return; }
        var key = f[0], value = f[1];
        if (CARD_KEYS.indexOf(key) < 0) { say(n, "\"- " + key + ":\" is not read on a card; use why, when, was, label, see, alone or private."); return; }
        if (key !== "was" && card.seen[key]) { say(n, "\"- " + key + ":\" is written twice on the card \"" + card.id + "\"."); return; }
        card.seen[key] = true;
        if (key === "private") {
          if (value !== "yes") say(n, "\"- private:\" takes only \"yes\"; leave the line out for a shared card.");
          card.private = value === "yes"; return;
        }
        if (!value) { say(n, "\"- " + key + ":\" is empty; write its words or leave the line out."); return; }
        tooLong(n, "\"" + key + "\"", value, LIMITS[key]);
        if (key === "was") {
          if (card.was.length >= MAX.was) say(n, "the card \"" + card.id + "\" has more than " + MAX.was + " \"- was:\" lines; keep the full history in the document and ask the owner how to show it.");
          if (!realUntil(value)) say(n, "a \"- was:\" line ends with the real day it stopped being true, in brackets: \"20 minutes (until 8 Oct)\", \"(until 8 Oct 2026)\" or \"(until 2026-10-08)\".");
          card.was.push(value); return;
        }
        card[key] = value;
        return;
      }

      if (where === "links") {
        var m = /^- (\S+) -> ([^\s:]+)(:(?: (.*))?)?$/.exec(line);
        if (!m) { say(n, "a link is written \"- from-id -> to-id: label\" (or without \": label\")."); return; }
        var label = (m[4] || "").trim();
        if (m[3] && !label) { say(n, "the link has \":\" but no label; write the label or leave the \":\" out."); return; }
        tooLong(n, "The link's label", label, LIMITS.linkLabel);
        map.links.push({ from: m[1], to: m[2], label: label, line: n });
        return;
      }
    });
    closeCard();

    if (!sawTitle) problems.push("The map is empty: write its title on the first line, \"# Title\".");
    if (!map.date) problems.push("Under the title, write \"- date: YYYY-MM-DD\", the day of the decisions the map shows.");
    else if (!realDate(map.date)) problems.push("Line " + dateLine + ": the date \"" + map.date + "\" is not a real day written YYYY-MM-DD.");

    if (!map.columns.length) problems.push("The map has no column: write \"## \" and a heading, then its cards.");
    if (map.columns.length > MAX.columns) problems.push("The map has " + map.columns.length + " columns; the most is " + MAX.columns + ". Split it into two maps (part 1 of 2, part 2 of 2).");
    var total = 0, all = [];
    map.columns.forEach(function (c) {
      total += c.cards.length; all = all.concat(c.cards);
      if (!c.cards.length) problems.push("Line " + c.line + ": the column \"" + c.title + "\" has no card.");
      if (c.cards.length > MAX.cardsPerColumn) problems.push("Line " + c.line + ": the column \"" + c.title + "\" has " + c.cards.length + " cards; the most is " + MAX.cardsPerColumn + ". Split the column.");
    });
    if (total > MAX.cards) problems.push("The map has " + total + " cards; the most is " + MAX.cards + ". Split it into two maps (part 1 of 2, part 2 of 2); never leave decisions out.");
    if (map.links.length > MAX.links) problems.push("The map has " + map.links.length + " links; the most is " + MAX.links + ".");

    if (map.copy === "shared") all.forEach(function (k) {
      if (k.private) problems.push("Line " + k.line + ": this is the shared copy, but the card \"" + k.id + "\" is marked private. Take the card and its links out of the shared copy.");
    });

    checkLinks(map, cardsById, problems);

    // Every decision connects (ADR 0006): each card has at least one link, unless the map holds one card or
    // the card says why it stands alone ("- alone:", confirmed by the owner). A link is never invented.
    var linked = Object.create(null);
    map.links.forEach(function (l) { linked[l.from] = linked[l.to] = true; });
    all.forEach(function (k) {
      if (k.alone && linked[k.id]) problems.push("Line " + k.line + ": the card \"" + k.id + "\" has links, so take its \"- alone:\" line off.");
      if (total > 1 && k.id && !linked[k.id] && !k.alone)
        problems.push("Line " + k.line + ": the card \"" + k.id + "\" has no link. Link it to the decision it came from or led to, as the documents say; if they name none and the owner confirms it, add \"- alone:\" with the reason. Never invent a link.");
    });

    all.forEach(function (k) { delete k.seen; });
    map.look = map.look || "clean";
    return { map: problems.length ? null : map, problems: problems };
  }

  /* The link rule (ADR 0002): a card links to a card in the next column on either side, or to the very next
     card above or below it in its own column. Only those routes can be drawn without touching another card. */
  function checkLinks(map, cardsById, problems) {
    var seen = {};
    map.links.forEach(function (l) {
      var a = cardsById[l.from], b = cardsById[l.to], at = "Line " + l.line + ": ";
      if (!a) { problems.push(at + "the link starts at \"" + l.from + "\", but no card has that id."); return; }
      if (!b) { problems.push(at + "the link goes to \"" + l.to + "\", but no card has that id."); return; }
      if (a === b) { problems.push(at + "a card cannot link to itself."); return; }
      var key = [l.from, l.to].sort().join(" ");
      if (seen[key]) { problems.push(at + "\"" + l.from + "\" and \"" + l.to + "\" are already linked on line " + seen[key] + " (in either direction, two cards are linked once)."); return; }
      seen[key] = l.line;
      if (a.kind === "open" && b.kind !== "open")
        problems.push(at + "the link starts at the open card \"" + a.id + "\"; nothing is decided from an open question. Link into it instead.");
      var gap = b.column - a.column;
      if (gap === 0) {
        var col = map.columns[a.column].cards, ia = col.indexOf(a), ib = col.indexOf(b);
        if (Math.abs(ia - ib) !== 1)
          problems.push(at + "\"" + a.id + "\" and \"" + b.id + "\" are in the same column but not next to each other. This release draws only lines it can keep clear of other cards: move one card next to the other.");
      } else if (Math.abs(gap) !== 1) {
        problems.push(at + "\"" + a.id + "\" and \"" + b.id + "\" are " + Math.abs(gap) + " columns apart. This release draws only lines it can keep clear of other cards: put them in neighbouring columns.");
      }
    });
  }

  function privates(map) {
    var n = 0;
    map.columns.forEach(function (c) { c.cards.forEach(function (k) { if (k.private) n++; }); });
    return n;
  }

  function word(card) { return card.label || WORDS[card.kind]; }

  /* The owner's private list (private-words.md), kept next to the owner's maps, never shared, read by every
     run (SKILL.md, step 4). One entry per "- " line: "- card: <id>" names a card marked private (its id, in
     any map), anything else is a word or phrase that must never be shared. Other lines are notes. */
  function readPrivate(text) {
    var out = { words: [], cards: [] };
    clean(text).split("\n").forEach(function (l) {
      var m = /^- (.+)$/.exec(l.replace(/[ \t]+$/, ""));
      if (!m) return;
      var c = /^card:\s*([a-z0-9-]+)$/.exec(m[1].trim());
      if (c) out.cards.push(c[1]); else out.words.push(m[1].trim());
    });
    return out;
  }
  function readWords(text) { return readPrivate(text).words; }

  /* The shared check for one shared map: problems if it does not read, holds a card whose id is on the private
     list, or holds a listed word (each named with its line). Empty when it may stay shared. */
  function checkShared(text, list, where) {
    where = where || "Shared copy";
    var r = read(text);
    if (!r.map) return r.problems.map(function (p) { return where + ": " + p; });
    var problems = [], ids = Object.create(null);   // no inherited names: "constructor" is an ordinary id
    (list.cards || []).forEach(function (id) { ids[id] = true; });
    r.map.columns.forEach(function (c) { c.cards.forEach(function (k) {
      if (ids[k.id]) problems.push(where + ", line " + k.line + ": the card \"" + k.id + "\" is marked private.");
      if (k.private) problems.push(where + ", line " + k.line + ": the card \"" + k.id + "\" is marked private.");
    }); });
    return problems.concat(leaks(text, list.words || [], where));
  }

  // Which listed private words a text still holds, as problems naming the line (empty when it holds none).
  var fold = function (t) { return String(t).normalize("NFKC").toLowerCase().toUpperCase().normalize("NFKC"); };
  function leaks(text, words, where) {
    var problems = [];
    var lines = clean(text).split("\n");
    (words || []).forEach(function (w) {
      w = String(w || "").trim();
      if (!w) return;
      var want = fold(w);
      lines.forEach(function (line, i) {
        if (fold(line).indexOf(want) >= 0)
          problems.push((where || "Shared copy") + ", line " + (i + 1) + ": it still holds the private words \"" + w + "\". Rewrite that line with the owner, or mark the card private.");
      });
    });
    return problems;
  }

  /* The shared copy (ADR 0003): the same text without the private cards and every link that touches one, with
     "- copy: shared" under the date. Every other line is kept exactly as written (line endings become LF and a
     byte-order mark is dropped); a removed card takes the blank lines that follow it.
     words: the private words the agent and the owner listed (names, numbers, keys) from the removed cards or
     elsewhere. If any is still in the shared copy, it is refused with the line, because the page cannot know a
     private fact written outside a private card (SKILL.md, step 8).
     Returns { text, problems, removed }. text is null whenever there is a problem: nothing is ever written
     from a refused copy. */
  function share(text, words) {
    var r = read(text);
    if (!r.map) return { text: null, problems: r.problems, removed: [] };
    var hidden = Object.create(null), removed = [];
    r.map.columns.forEach(function (c) { c.cards.forEach(function (k) { if (k.private) { hidden[k.id] = true; removed.push(k.id); } }); });
    var out = [], skipping = false, inLinks = false, addedCopy = !!r.map.copy;
    clean(text).split("\n").forEach(function (line) {
      var bare = line.replace(/[ \t]+$/, "");
      if (/^## /.test(bare)) { skipping = false; inLinks = bare === "## Links"; }
      if (/^### /.test(bare)) skipping = !!hidden[bare.slice(4).split(" | ")[0].trim()];
      if (skipping) return;
      if (inLinks) {
        var m = /^- (\S+) -> ([^\s:]+)/.exec(bare);
        if (m && (hidden[m[1]] || hidden[m[2]])) return;
      }
      out.push(line);
      if (!addedCopy && /^- date:/.test(bare)) { out.push("- copy: shared"); addedCopy = true; }
    });
    var shared = out.join("\n");
    var problems = read(shared).problems.slice();
    // Words are compared as a reader sees them, one line at a time: the same letters in any case (lower, then
    // upper: Σ σ ς → Σ; ẞ ß → SS), whether an accent is stored with its letter or after it, and look-alike
    // forms (full-width letters, ligatures) folded together (Unicode NFKC). A word split across two lines is
    // not found: the owner reads.
    var list = Array.isArray(words) ? { words: words, cards: [] } : (words || { words: [], cards: [] });
    problems = problems.concat(checkShared(shared, list).filter(function (p) { return problems.indexOf(p.replace(/^Shared copy: /, "")) < 0; }));
    return { text: problems.length ? null : shared, problems: problems, removed: removed };
  }

  var api = { VERSION: VERSION, KINDS: KINDS, LIMITS: LIMITS, MAX: MAX, read: read, privates: privates, word: word, count: count, share: share, readWords: readWords, readPrivate: readPrivate, leaks: leaks, checkShared: checkShared };
  root.Decisionflow = root.Decisionflow || {};
  root.Decisionflow.model = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
