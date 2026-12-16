---
name: decisionflow
description: "Use when someone wants a decision map of a software project: every decision the project has made, each as a card, joined by lines that say how one decision led to the next, with what was changed, what is not being done, what comes later and what is still open. One map for the whole project and one per document (meetings, requirements, technical choices, IT rules, design, ADRs). Also when asked to update a decision map after a new approval or change, or to make a copy safe to share. Not for screens or user flows (frameflow), code structure (code-diagram), how a process runs (workflow-project), a project description (introflow), or writing the documents themselves (project-docs)."
---

# decisionflow

Draws a project's **decision map**: cards with writing only, joined by labelled lines. Each card is one
decision, with where it is written and when it was approved. The lines say why one decision led to the next.

The agent reads the documents and writes a short **text copy** of each map; a ready-made page draws it in any
browser, or refuses it with plain reasons. The agent never draws or styles anything itself.

## What it is not

Screens and user flows are frameflow's; code structure is code-diagram's; how a process runs is
workflow-project's; describing the product is introflow's; writing and approving documents is project-docs'.
A card may point to them with `- see:`. Never redraw their pictures here.

## The rules that never bend

1. **Only approved decisions are decided.** A card of kind `decision`, `changed`, `not` or `later` comes from
   a document whose stamp says Approved (or a record the owner confirms is approved), and from a line in it
   that states the decision, not an assumption, a risk or a proposal. Its `- when:` says when it was approved.
   A draft document, a TBD, an open question or a proposal gives only `open` cards, and its `from` says
   `(draft)` when the document is a draft.
2. **Nothing is invented.** Every card names where it is written. A reason (`- why:`) and a link come from
   the documents, or the owner confirms them when you show the list. If two documents disagree, ask the
   owner; do not choose.
3. **History stays.** An approved change makes the card `changed` and adds a `- was:` line with the old value
   and its date; earlier `- was:` lines stay. A reopened decision becomes `open` and keeps its `- was:` lines.
   A card's id never changes, and an update never adds a second card for the same decision.
4. **Private stays private.** Ask the owner which cards are private before any copy is shared. A shared copy
   is a separate file without those cards (see Share).
5. **Clean or refused.** If the page refuses a map, fix the text copy (move cards, shorten labels, split the
   map). Never leave out a decision or invent a link to make it draw.

## Steps

### 1. Find the documents

Read the project's documents and records: `docs/` (requirements, technical choices, IT, design, data,
security, plan), `DESIGN.md`, `docs/adr/`, meeting forms and notes, a CHANGELOG that records decisions. For
each, note its version and its approval stamp (Approved, with date and who, or Draft). Name what you found
to the owner, with each document's state. A project with no documents has no decisions to map: say so, and
offer project-docs to write them.

### 2. List the decisions

For each approved document, list each decision with: what was decided (a short title), why, where it is
written (document, version, line or section), when it was approved, and what it was before if it changed.
Then list the open items: every TBD, open question and draft choice. Then the links: for each decision, which
other decision it came from or led to, and a word or two for why, taken from the documents.

### 3. Propose the maps

Propose **one map for the whole project** (the main decisions from every document) and **one map per
document**. A map holds at most 60 cards, 6 columns and 12 cards a column. If a document has more, propose
parts (`part 1 of 2`). An overview that shows only some decisions says so in `- selection:`.

### 4. Show the owner, and wait

Before writing any map, show the owner, in plain words, each map's columns, its cards (kind, title, source,
date) and its links with their labels. Mark every reason or link the documents do not state as **your
suggestion**. Ask which cards are private. Wait for a yes. Change what the owner corrects and show it again.

### 5. Write the text copy

Write `docs/decision-maps/<name>.md` in the exact shape of
[references/map-format.md](references/map-format.md). Put columns in the order the decisions were made, or
the order the documents come in. Inside a column, order cards so that linked cards sit side by side, and
lines between two columns do not cross.

### 6. Draw it

Copy this skill's `assets/template/` folder into `docs/decision-maps/` (once: `map.html` and the
`decisionflow/` folder), save `map.html` as `<name>.html` next to the text copy, and paste the text copy
between its two `map` script lines. Do not change anything else in the page, its script or its style.
Open the page in a browser. It either draws the map or lists numbered problems: fix the text copy and paste
it again until it draws. A browser-free agent can check the rules first with Node:
`node -e "const m=require('<path>/decisionflow/model.js');console.log(m.read(require('fs').readFileSync('<map>.md','utf8')).problems)"`.
The page still has the last word: it also checks what it drew.

### 7. Print, if asked

Follow [references/print.md](references/print.md) for a PDF (one page, the size of the map) or a picture.
Look at the result before handing it over: every card, line and label must be there and readable.

### 8. Share

Never share a page, text copy, PDF or picture that holds a private card: the page shows **Not for sharing**
across its top. To share, make the shared copy: `docs/decision-maps/shared/<name>.md`, the same text without
the private cards and every link that touches them, with `- copy: shared` under the title; draw and print it
the same way. Then read every card left in it for a private fact repeated in a card that is not private, and
ask the owner to look before anything is published.

### 9. Keep it current

There is no automatic update in this version: refresh the maps when the owner asks, or offer to after a
document is approved or changed. Re-read the documents, then show the owner what changes on each map (cards
added, changed, reopened; links added), and wait for a yes before writing. Keep every id and every `- was:`
line; add, never rewrite history. Redraw the shared copies too.

## Files

| File | What it is |
|---|---|
| [references/map-format.md](references/map-format.md) | the exact shape of a text copy, every rule the page checks |
| [references/print.md](references/print.md) | PDF and picture commands for Chrome and Edge on Mac, Windows and Linux |
| `assets/template/map.html` + `assets/template/decisionflow/` | the page that draws a map: reader, drawing, style and fonts (SIL Open Font License) |
| `examples/` | Cedar Clinic, a made-up booking website: a whole-project map with one private card, its shared copy, and a PRD map |
