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

- A card of kind `decision`, `changed`, `not` or `later` must carry `- when:`, the date it was approved. Its
  source is an approved document version and a line that states the decision. A draft, a TBD, an open
  question or a proposal gives only `open` cards; a draft source says `(draft)`.
- A changed card keeps every earlier value as its own `- was:` line, oldest first, with its date, up to five.
  A reopened decision is an `open` card that keeps its `- was:` lines.
- A card's id never changes; an update edits the card. The agent shows the owner what changes before writing.

## Consequences

- The reader can check that the evidence is written; only the agent and the owner can check it is true.
  SKILL.md makes the agent show every card's source and date to the owner before drawing.
- A decision changed more than five times needs its history summarised by the owner on the card.
