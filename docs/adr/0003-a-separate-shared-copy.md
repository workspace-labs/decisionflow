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

- Nothing private is in a shared file's bytes, so its page, text, PDF and picture are all safe to publish.
- The agent writes the shared copy and must also read its remaining words for a private fact repeated in a
  public card; the page cannot know that. The owner looks before publishing.
- A shared copy is checked like any map: removing private cards can leave a card with no link, and then the
  owner decides what to do.
