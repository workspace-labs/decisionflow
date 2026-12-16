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
  stays unless someone takes it out. The page cannot know it is private. So the agent reads every line of the
  shared copy for each removed card's distinctive words, and the owner looks before anything is published
  (Codex review 1, F01). "Safe to share" means: nothing marked private, and checked by both.
- The shared folder carries its own copy of the page's files, so it draws on its own (F08).
- On every refresh the shared copy is made again from the owner's copy, never edited.
- A shared copy is checked like any map: removing private cards can leave a card with no link, and then the
  owner decides what to do.
