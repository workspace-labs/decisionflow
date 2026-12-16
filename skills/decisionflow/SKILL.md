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

### The folders

Everything lives in the project's `docs/decision-maps/`:

| Folder | What is in it |
|---|---|
| `docs/decision-maps/` | the current maps, each a **set** made from one text: `<name>.md`, `<name>.html`, and its `<name>.pdf` and `<name>.png` when the owner uses them; plus the page files `decisionflow/` |
| `work/` | new versions being made and checked, with their own `decisionflow/`. Never current, never shared |
| `previous/<date>/` | the sets a new version replaced, and old shared sets. Never shared |
| `shared/` | only complete, approved shared sets, with their own `decisionflow/`. Every file in it may be published |

A new version is always made in `work/` and moves into place only as a whole set (step 7). If anything
stops halfway, the folder holds the old set or no set for that map, never a mix.

### 5. Write the text copy

Write it as `work/<name>.md`, in the exact shape of [references/map-format.md](references/map-format.md). Put
columns in the order the decisions were made, or the order the documents come in. Inside a column, order
cards so that linked cards sit side by side, and lines between two columns do not cross.

### 6. Check, then draw

**Check the text copy before writing any page.** With Node:
`node -e "const m=require('<path>/decisionflow/model.js');console.log(m.read(require('fs').readFileSync('work/<name>.md','utf8')).problems)"`
must print `[]`. Without Node, read it against map-format.md, and at least search it for `<!--` and
`</script` (in any letter case): the page cannot carry them, so they are never pasted.

Then copy this skill's `assets/template/decisionflow/` folder into `work/` (once), copy
`assets/template/map.html` to `work/<name>.html`, and paste the text copy between its two `map` script lines.
Change nothing else in the page, its script or its style. Open the page in a browser. It draws the map, or
lists numbered problems: fix the text copy, check it again, and paste it again until it draws. The page has
the last word: it also checks what it drew. If it never draws, the current map stays as it is; tell the owner
what was refused, and leave the work files for the next try.

**If a fix changes what the owner saw** (a card, a reason, a link or its meaning, not only its place), show
the owner that change and wait for a yes before drawing it.

### 7. Print, then put the set in place

If the map has (or the owner asks for) a PDF or picture, make them in `work/` from `work/<name>.html`, with
[references/print.md](references/print.md): a PDF is one page the size of the map. Look at each before going
on: every card, line and label must be there and readable.

Then put the set in place, in this order: copy the `decisionflow/` page files next to the current maps (once);
move the current set of this map, if there is one, into `previous/<date>/`; then move the whole new set from
`work/` into `docs/decision-maps/`. If this stops halfway, the map's set is missing, never mixed: on the next
try, finish from `work/`, or make the set again from the current `<name>.md`.

### 8. Share

Never share a page, text copy, PDF or picture that holds a private card: the page shows **Not for sharing**
across its top, and the owner's files stay on the owner's computer.

1. **List the private words.** For each card the owner marked private, write down its distinctive words
   (names, numbers, places, keys, amounts). Ask the owner for any other word that must not be shared.
2. **Take the old shared set out first.** Move this map's files in `shared/` (`<name>.md`, `.html`, `.pdf`,
   `.png`) into `previous/shared-<date>/`. From here on, `shared/` holds nothing for this map until a new set
   has passed every part below, so an out-of-date copy that may hold something now private is never left
   there looking current.
3. **Make the shared copy from the owner's current copy, every time** (never edit an old shared copy), in
   `work/shared/`. With Node, this writes nothing unless the copy passes:
   `node -e "const fs=require('fs'),m=require('<path>/decisionflow/model.js');const r=m.share(fs.readFileSync('<name>.md','utf8'),['word one','word two']);console.log(r.removed,r.problems);if(r.text===null)process.exit(1);fs.writeFileSync('work/shared/<name>.md',r.text)"`.
   `share()` removes the private cards and their links, keeps every other line as written, and refuses the
   copy if any listed word is still anywhere in it, naming the line. Without Node, copy the text, delete each
   card marked `- private: yes` (its `###` line down to the next card or column) and every link line that
   names its id, add `- copy: shared` under the date, and search the result for each listed word.
4. **Read every line of it** yourself too: the title, `about`, `selection`, `by`, each column heading, every
   card's title, `from`, `why`, `was`, `see`, `alone` and label, and every link's label.
5. **If anything private is found, stop.** Nothing is drawn or printed. Show the owner each line and ask:
   rewrite it in the owner's copy (show the new words and wait for a yes, because it changes what the map
   says), mark that card private too, or keep this map unshared. Then start again at part 3.
6. **Show the owner the shared text** and wait for a yes before drawing it.
7. **Draw and print it in `work/shared/`** (its own `decisionflow/` folder, steps 6 and 7), and show the
   owner the shared page. Wait for a yes.
8. **Only then move the whole set** from `work/shared/` into `shared/` (with its own `decisionflow/` folder,
   once). If anything above is refused or not approved, nothing goes into `shared/`; tell the owner what
   happened, and leave the work files for the next try.

### 9. Keep it current

There is no automatic update in this version: refresh the maps when the owner asks, or offer to after a
document is approved or changed. Re-read the documents, then show the owner what changes on each map (cards
added, changed, reopened; history lines added; links added or removed), and ask again which cards are private.
Wait for a yes before writing. Keep every id and every `- was:` line; add, never rewrite history. Until the yes,
and until the new set is complete in `work/` (steps 5 to 7), the maps already there stay as they are. A card whose history would pass 20 `- was:` lines is refused: ask the owner how the card shows it (for
example, the last values on the card and a `- why:` that points to the document's full Changed lines). Then
make every shared copy again from the new owner's copy (step 8, every part, starting by taking the old shared set out): a card that became private leaves
the shared copy with its links.

## Files

| File | What it is |
|---|---|
| [references/map-format.md](references/map-format.md) | the exact shape of a text copy, every rule the page checks |
| [references/print.md](references/print.md) | PDF and picture commands for Chrome and Edge on Mac, Windows and Linux |
| `assets/template/map.html` + `assets/template/decisionflow/` | the page that draws a map: the reader (`model.js`, also makes shared copies), the drawing checks (`layout.js`), the drawing (`render.js`), the style and the fonts (SIL Open Font License) |
| `examples/` | Cedar Clinic, a made-up booking website: a whole-project map with one private card, its shared copy, and a PRD map |
