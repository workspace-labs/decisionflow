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
Ask which cards are private. The first time you prepare maps for the owner, ask which look they want.
Suggest **clean** for formal
client documents and **hand** for early thinking, workshops and posts. Write the choice as `- look: clean`
or `- look: hand` under the title in each text copy. On a refresh, keep the map's look unless the owner
changes it. A text copy without a look line uses clean. Wait for a yes. Change what the owner corrects
and show it again.

**The moment the owner marks a card private** (here, in step 9, or anywhere else), and before anything
else:

1. **Write it down where it lasts.** Add the card's id as `- card: <id>` and its distinctive words (names,
   numbers, places, keys, amounts), one per line starting with `- `, to `docs/decision-maps/private-words.md`.
   This file is the owner's list of what must never be shared; create it, empty, the first time anything is
   shared. It stays next to the owner's maps, is never
   copied into `shared/`, and is read again by every later run, so the decision holds even if this update is
   refused, abandoned or cut off, and even if the card is later reworded (its id stays the same).
2. **Withdraw every shared map that holds them**: run the shared check below and rename each shared map it
   names, `shared/<name>/` to `previous/shared-<name>-<stamp>/`, the overview and the document maps alike.
   Leave the others. Run the check again until it passes. New shared copies are made in step 8.

**The commands.** They need Node and use this skill's own `assets/template/decisionflow/cli.js` (here
`<cli>`, its full path). They never take private words on the command line: words are read from
`private-words.md`, so no terminal can change them. Run them from `docs/decision-maps/`, and keep every path
in double quotes, as written here, so a path with spaces stays one path.

**The shared check:** `node "<cli>" shared-check "."` It reads every map in `shared/` with the skill's own
reader and fails, naming each map and line, if a shared map holds a card or word on the private list, does
not read, or is not a complete set: its `map.md`, a `map.html` that carries exactly that text, all its page
files, and prints (if any) that match their seal (step 7), and nothing else in the folder (not even a
hidden `.DS_Store` a Mac adds: delete it, since it can list old file names). Every entry must be what its name
says: a file where a file belongs, a folder where a folder belongs, and never a link. With anything in
`shared/`, `private-words.md` must exist (it may be empty), or the check fails. It passes only when every
shared map it found was read and passed. A pass covers the maps that were in `shared/` when it ran: after
any change to `shared/`, run it again. Run it at the start of every decisionflow run, after any withdrawal,
and before anything in `shared/` is published: **nothing in `shared/` may be published until it passes.**
Without Node, nothing in `shared/` is published: tell the owner the check waits for a computer with Node.

### The folders

Every map is **one folder**, and a folder is only ever moved whole. Renaming a folder is a single step, so
nobody ever sees half of one version and half of another.

| Folder | What is in it |
|---|---|
| `docs/decision-maps/maps/<name>/` | the current owner's map: `map.md`, `map.html`, its `map.pdf` and `map.png` when the owner uses them (with `map.seal` when made by `cli.js print`), and its own copy of the page files, `decisionflow/` |
| `docs/decision-maps/shared/<name>/` | the current shared map, the same files, made without the private cards: only complete sets the owner approved. Published only after the shared check (step 4) passes |
| `docs/decision-maps/work/<name>-<stamp>/` | a new version while it is made and checked. Never current, never shared |
| `docs/decision-maps/private-words.md` | the owner's list of private card ids and words (step 4). Never shared |
| `docs/decision-maps/previous/<name>-<stamp>/` and `previous/shared-<name>-<stamp>/` | the versions that were replaced or withdrawn, each complete, with its own page files so it still opens. Never shared |

`<name>` is the map's name: lower-case letters, digits and `-` (`overview`, `prd`, `it-rules`). The owner's
maps live under `maps/`, so no name can land in `shared/`, `work/` or `previous/`. `<stamp>` is the date and
time, `2026-12-16-0930`. If a folder with that name exists already, add `-2`, `-3`, …: a folder is never
written into twice.

### 5. Write the text copy

Make a new work folder, `work/<name>-<stamp>/`, and copy this skill's `assets/template/decisionflow/` folder
and `assets/template/map.html` into it. Write the text copy there as `map.md`, in the exact shape of
[references/map-format.md](references/map-format.md). Put columns in the order the decisions were made, or
the order the documents come in. Inside a column, order cards so that linked cards sit side by side, and
lines between two columns do not cross.

### 6. Check, then draw

**Check the text copy before writing any page.** With Node, from `docs/decision-maps/`:
`node "<cli>" check "work/<name>-<stamp>/map.md"` must say it reads without a problem (otherwise it lists the
lines to fix). Without Node, read it against map-format.md, and at least search it for `<!--` and
`</script` (in any letter case): the page cannot carry them, so they are never pasted.

Then paste the text copy between the two `map` script lines of the work folder's `map.html`. Change nothing
else in the page, its script or its style. Open the page in a browser. It draws the map, or lists numbered
problems: fix the text copy, check it again, and paste it again until it draws. The page has the last word:
it also checks what it drew. If it never draws, the current map stays as it is; tell the owner what was
refused, and leave the work folder for the next try.

**If a fix changes what the owner saw** (a card, a reason, a link or its meaning, not only its place), show
the owner that change and wait for a yes before drawing it.

### 7. Print, then swap the folder

**Print.** If the map has (or the owner asks for) a PDF or picture, make them in the work folder with
`node "<cli>" print "work/<name>-<stamp>"` (add a browser's path, in quotes, if none is found): it checks that the page carries exactly `map.md` and draws, then
makes `map.pdf` (one page the size of the map) and `map.png` with the Chrome or Edge on the computer, and
writes `map.seal`, the fingerprints of the four files. Without Node, print by hand with
[references/print.md](references/print.md); such prints are fine for the owner's own maps but are not sealed,
so they can never go into `shared/`. Look at each print before going on: every card, line and label must be
there and readable. A print that fails stays in the work folder; the current map is not touched.

**Swap**, in this order, each a single rename of a whole folder (all inside `docs/decision-maps/`):

1. If `shared/<name>/` exists, rename it to `previous/shared-<name>-<stamp>/`. A changed owner's map may
   now hold a card marked private, so its old shared copy is withdrawn first; a new shared copy is made in
   step 8.
2. If `maps/<name>/` exists, rename it to `previous/<name>-<stamp>/`.
3. Rename the work folder to `maps/<name>/`.

If this stops after part 1 or 2, there is no current map (or no shared map) for this name, never a mixed
one: on the next try, finish the renames from where they stopped; the complete work folder is still there.

### 8. Share

Never share a page, text copy, PDF or picture that holds a private card: the page shows **Not for sharing**
across its top, and the owner's files stay on the owner's computer.

1. **Bring the private list up to date.** Run the shared check (step 4). Make sure `private-words.md` lists
   every card marked private (`- card: <id>`) and its distinctive words, and ask the owner for any other word
   that must not be shared; write them into the file first.
2. **Make sure no old shared copy is still out.** If `shared/<name>/` exists, rename it to
   `previous/shared-<name>-<stamp>/` now (step 7 usually did this already).
3. **Make the shared copy from the owner's current `maps/<name>/map.md`, every time** (never edit an old shared
   copy), in a new work folder `work/shared-<name>-<stamp>/` with its own page files (as in step 5). With
   Node, from `docs/decision-maps/`:
   `node "<cli>" share "maps/<name>/map.md" "private-words.md" "work/shared-<name>-<stamp>/map.md"`.
   It removes the cards marked private and their links, keeps every other line as written, and writes the new
   file only if it then reads cleanly and holds no card or word on the private list, in any line, whatever the
   letter case or the way its accents are stored; otherwise it names each line and writes nothing.
   **Without Node, do not share yet**: removing cards by hand is possible, but a word search by hand misses
   the same word stored another way. Tell the owner the shared copy waits for a computer with Node (or for an
   agent that has it).
4. **Read every line of it** yourself too: the title, `about`, `selection`, `by`, each column heading, every
   card's title, `from`, `why`, `was`, `see`, `alone` and label, and every link's label. A private phrase
   split across two lines is not found by the check; only reading finds it.
5. **If anything private is found, stop.** Nothing is drawn or printed. Show the owner each line and ask:
   rewrite it in the owner's map, or mark that card private too (either is an update of the owner's map:
   add or change the line in a new work folder, steps 5 to 7, with the owner's yes; marking a card private
   also withdraws the shared maps that hold it, step 4), or keep this map unshared. Then start again at
   part 3, from the updated `maps/<name>/map.md`.
6. **Show the owner the shared text** and wait for a yes before drawing it.
7. **Draw and print it in its work folder** (step 6, and only the Print part of step 7, with `cli.js print`:
   a shared map's prints must be sealed), and show the owner the shared page. Wait for a yes.
8. **Only then rename the work folder to `shared/<name>/`.** If anything above is refused or not approved,
   nothing goes into `shared/`; tell the owner what happened, and leave the work folder for the next try.
   Before anything in `shared/` is published, run the shared check (step 4) once more: it must pass.

### 9. Keep it current

There is no automatic update in this version: refresh the maps when the owner asks, or offer to after a
document is approved or changed. Re-read the documents, then show the owner what changes on each map (cards
added, changed, reopened; history lines added; links added or removed), and ask again which cards are private.
Wait for a yes before writing. Keep every id and every `- was:` line; add, never rewrite history. Until the yes,
and until the new version is complete in its work folder (steps 5 to 7), the maps already there stay as they
are, with one exception that cannot wait: if the owner marks a card private, the shared maps that hold it are
withdrawn at once (step 4). A card whose history would pass 20 `- was:` lines is refused: ask the owner how the card shows it (for
example, the last values on the card and a `- why:` that points to the document's full Changed lines). Then
make every shared copy again from the new owner's map (step 8, every part; step 7 has already withdrawn the old one): a card that became private leaves
the shared copy with its links.

## Files

| File | What it is |
|---|---|
| [references/map-format.md](references/map-format.md) | the exact shape of a text copy, every rule the page checks |
| [references/print.md](references/print.md) | PDF and picture commands for Chrome and Edge on Mac, Windows and Linux |
| `assets/template/map.html` + `assets/template/decisionflow/` | the page, reader, drawing checks, both looks and their bundled fonts and pen drawing library |
| `examples/` | Cedar Clinic, a made-up booking website: a whole-project map in both looks, its shared copy, and a PRD map |
