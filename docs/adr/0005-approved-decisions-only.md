# 0005. Only approved decisions are decided, and history is kept

- Status: accepted
- Date: 2026-12-16
- Decided by: the owner (only approved decisions go on the map; what is open shows as open), with the
  details from Codex's plan review (P02, P03)

## Context

A source name is only text an agent typed. Codex found that the plan's own example would have put a draft
technical document's choices on the map as decided, and that one "was" value loses history when a decision
changes twice.

## Decision

- A card of kind `decision`, `changed`, `not` or `later` must carry `- when:`, the date it was approved; a
  `start` or `open` card may not. Its source is an approved document version and a line that states the
  decision. A draft, a TBD, an open question or a proposal gives only `open` cards; a draft source says
  `(draft)`, and the reader refuses `draft` in the source of any other kind (Codex review 1, F03).
- A changed card keeps every earlier value as its own `- was:` line, oldest first, each ending with the day
  it stopped being true, `(until 8 Oct)`, up to 20. A reopened decision first records its last approved
  value as a `- was:` line, then becomes an `open` card (F06).
- A card's id never changes; an update edits the card. The agent shows the owner what changes before writing.

## Consequences

- The reader can check that the evidence is written; only the agent and the owner can check it is true.
  SKILL.md makes the agent show every card's source and date to the owner before drawing.
- A decision changed more than 20 times keeps its full history in its document; the owner decides how the
  card shows it. Until then the update is refused and the map already there stays: every new version is
  made in its own work folder and replaces the map only by renaming whole folders, after it draws (Codex
  reviews 2 to 4, F06, F15, F16).
- "(until …)" takes a real day: `8 Oct`, `8 Oct 2026` or `2026-10-08`.
