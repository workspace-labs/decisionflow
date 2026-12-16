---
name: decisionflow
description: "Use when someone wants a decision map of a software project: every decision the project has made, each as a card, joined by lines that say how one decision led to the next, with what was changed, what is not being done, what comes later and what is still open. One map for the whole project and one per document (meetings, requirements, technical choices, IT rules, design, ADRs). Also when asked to update a decision map after a new approval or change, or to make the copy that is shared. Not for screens or user flows (frameflow), code structure (code-diagram), how a process runs (workflow-project), a project description (introflow), or writing the documents themselves (project-docs)."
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
   and the day it ended; earlier `- was:` lines stay. A reopened decision becomes `open`: first its last
   approved value becomes a `- was:` line, then the title becomes the open question. A card's id never
   changes, and an update never adds a second card for the same decision.
4. **Private stays private.** Ask the owner which cards are private before any copy is shared. A shared copy
   is a separate file without those cards (see Share).
5. **Clean or refused.** If the page refuses a map, fix the text copy (move cards, shorten labels, split the
   map). Never leave out a decision or invent a link to make it draw. A card the documents link to nothing
   gets `- alone:` with the reason, once the owner confirms it.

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
suggestion**. For every card that would stand without a link, say why: the documents name no connection
(it gets `- alone:` with that reason), or its connection is on another document's map (bring that card onto
this map as a visitor, its `from` naming the other document; never `- alone:` for a connection you know).
Ask which cards are private. Wait for a yes. Change what the owner corrects and show it again.

### 5. Write the text copy

Write it first as `docs/decision-maps/<name>.next.md`, in the exact shape of
[references/map-format.md](references/map-format.md). Put columns in the order the decisions were made, or
the order the documents come in. Inside a column, order cards so that linked cards sit side by side, and
lines between two columns do not cross.

### 6. Check, then draw

**Check the new text copy before writing any page.** With Node:
`node -e "const m=require('<path>/decisionflow/model.js');console.log(m.read(require('fs').readFileSync('<name>.next.md','utf8')).problems)"`
must print `[]`. Without Node, read it against map-format.md, and at least search it for `<!--` and
`</script` (in any letter case): the page cannot carry them, so they are never pasted.

Then copy this skill's `assets/template/decisionflow/` folder into `docs/decision-maps/` (once), copy
`assets/template/map.html` to `docs/decision-maps/<name>.next.html`, and paste the text copy between its two
`map` script lines. Change nothing else in the page, its script or its style. Open the page in a browser. It
draws the map, or lists numbered problems: fix the text copy, check it again, and paste it again until it
draws. The page has the last word: it also checks what it drew.

**Only when the new page draws**, rename `<name>.next.md` and `<name>.next.html` to `<name>.md` and
`<name>.html`, replacing the old ones, and make the PDF and picture again (step 7): all four files of a map
always come from the same text. If it never draws, the map already there stays as it is; tell the owner
what was refused and leave the `.next` files for the next try.

**If a fix changes what the owner saw** (a card, a reason, a link or its meaning, not only its place), show
the owner that change and wait for a yes before drawing it.

### 7. Print, if asked

Follow [references/print.md](references/print.md) for a PDF (one page, the size of the map) or a picture.
Look at the result before handing it over: every card, line and label must be there and readable.

### 8. Share

Never share a page, text copy, PDF or picture that holds a private card: the page shows **Not for sharing**
across its top, and the owner's files stay on the owner's computer. `docs/decision-maps/shared/` holds only
the current shared copies; every file in it may be published.

1. **List the private words.** For each card the owner marked private, write down its distinctive words
   (names, numbers, places, keys, amounts). Ask the owner for any other word that must not be shared.
2. **Set the old shared files aside first.** Move this map's files in `shared/` (`<name>.md`, `.html`, `.pdf`,
   `.png`) into `shared/previous/<date>/`, which is never published. From here on, `shared/` holds nothing
   for this map until a new copy has passed every part below, so an out-of-date copy that may hold something
   now private is never left looking current.
   Then **make the shared copy from the owner's copy, every time** (never edit an old shared copy), as
   `shared/<name>.next.md`. With Node, this writes nothing unless the copy passes:
   `node -e "const fs=require('fs'),m=require('<path>/decisionflow/model.js');const r=m.share(fs.readFileSync('<name>.md','utf8'),['word one','word two']);console.log(r.removed,r.problems);if(r.text===null)process.exit(1);fs.writeFileSync('shared/<name>.next.md',r.text)"`.
   `share()` removes the private cards and their links, keeps every other line as written, and refuses the
   copy if any listed word is still anywhere in it, naming the line. Without Node, copy the text, delete each
   card marked `- private: yes` (its `###` line down to the next card or column) and every link line that
   names its id, add `- copy: shared` under the date, and search the result for each listed word.
3. **Read every line of it** yourself too: the title, `about`, `selection`, `by`, each column heading, every
   card's title, `from`, `why`, `was`, `see`, `alone` and label, and every link's label.
4. **If anything private is found, stop.** Nothing is drawn or printed. Show the owner each line and ask:
   rewrite it (show the new words and wait for a yes, because it changes what the map says), mark that card
   private too, or keep this map unshared. Then start again at part 2.
5. **Show the owner the shared text** and wait for a yes before drawing it.
6. **Draw it.** Copy the `decisionflow/` folder into `shared/` (once), make `shared/<name>.html` from
   `map.html`, paste the new text, and check that it draws; then rename `<name>.next.md` to `<name>.md` and
   print the PDF and picture from it (step 7). The four files in `shared/` come from the same approved text.
7. **If the shared copy is refused** (a card left with no link, a private word, anything else), nothing new
   goes into `shared/` and the old files stay in `shared/previous/`. Tell the owner what was refused.
8. Show the owner the shared page and wait for a yes before anything is published.

### 9. Keep it current

There is no automatic update in this version: refresh the maps when the owner asks, or offer to after a
document is approved or changed. Re-read the documents, then show the owner what changes on each map (cards
added, changed, reopened; history lines added; links added or removed), and ask again which cards are private.
Wait for a yes before writing. Keep every id and every `- was:` line; add, never rewrite history. Until the yes,
and until the new text draws (steps 5 and 6, through the `.next` files), the maps already there stay as they
are. A card whose history would pass 20 `- was:` lines is refused: ask the owner how the card shows it (for
example, the last values on the card and a `- why:` that points to the document's full Changed lines). Then
make every shared copy again from the new owner's copy (step 8, every part): a card that became private leaves
the shared copy with its links.

## Files

| File | What it is |
|---|---|
| [references/map-format.md](references/map-format.md) | the exact shape of a text copy, every rule the page checks |
| [references/print.md](references/print.md) | PDF and picture commands for Chrome and Edge on Mac, Windows and Linux |
| `assets/template/map.html` + `assets/template/decisionflow/` | the page that draws a map: the reader (`model.js`, also makes shared copies), the drawing checks (`layout.js`), the drawing (`render.js`), the style and the fonts (SIL Open Font License) |
| `examples/` | Cedar Clinic, a made-up booking website: a whole-project map with one private card, its shared copy, and a PRD map |
