# 0003. A separate shared copy, never a hidden view

- Status: accepted
- Date: 2026-12-16
- Decided by: the builder, after Codex's plan review (P01); the owner's decision that maps are shared in public

## Context

The owner shares maps in a public repository and on LinkedIn. The first plan hid private cards on screen
unless the page was opened with `?view=private`. Codex showed that the page's own source still carries the
whole text copy, so the private words travel with any shared page or text copy, whatever the screen shows.

## Decision

A private card (`- private: yes`) stays in the owner's own copy, which shows **Not for sharing** across its
top. Sharing uses a **shared copy**: a second text file in `docs/decision-maps/shared/`, written without the
private cards and their links, marked `- copy: shared`. The page refuses a shared copy that still holds a
private card. There is no view switch.

## Consequences

- No card marked private, and no link to one, is in a shared file's bytes. `model.js` makes the shared copy
  (`share()`), so the removal is exact and tested.
- Words are not cards: a private fact written in the title, the subtitle, a heading, a label or another card
  stays unless someone takes it out. So the agent lists the private words, `share()` refuses a copy that
  still holds one (naming the line) and writes nothing, and any private fact found stops the sharing until the
  owner decides; the owner sees the shared text before it is drawn (Codex reviews 1 and 2, F01). A fact
  nobody listed can still slip through: the agent's and the owner's reading is the last check.
- A refused or out-of-date shared copy is never left looking current: each map is one folder, moved only
  whole. The shared map is withdrawn (renamed into `previous/`) the moment the owner marks one of its cards
  private, and again before any new version of the owner's map goes in; a new shared copy is made, read and
  approved in its own work folder and only then renamed to `shared/<name>/`. `shared/` holds only complete,
  approved maps (reviews 3 to 5, F14 to F17). Without Node, sharing waits: a word search by hand misses a
  word stored another way.
- A privacy decision lasts: the private card's id and words go into `private-words.md` first, before any
  withdrawal, so a withdrawal cut off halfway, a later session that never saw it, or the card reworded, still
  finds them. The shared check (`cli.js shared-check`, with the skill's own reader) runs at the start of every
  run, after every withdrawal and before every publication; it passes only when every shared map it listed was read,
  is complete and holds nothing on the list (a pass covers what was in `shared/` when it ran; any change needs a fresh check). Nothing in `shared/` is published until it passes (reviews 6 and
  7, F14). Words are read from the file, never typed into a command, so no shell can change them (F21).
- The check reads more than the text: a shared map passes only as a complete set whose page carries exactly
  its `map.md` and whose PDF and picture (if any) are the ones `cli.js print` made from that page and sealed
  with their fingerprints, and holds nothing else (an old print under another name fails). A stale page or
  print, a mistyped path, a missing or unusable private list, a broken seal or a destination that already
  exists stops the tool with a plain reason that names the map (reviews 8 and 9, F22 to F29).
- The shared folder carries its own copy of the page's files, so it draws on its own (F08).
- On every refresh the shared copy is made again from the owner's copy, never edited.
- A shared copy is checked like any map: removing private cards can leave a card with no link, and then the
  owner decides what to do.
