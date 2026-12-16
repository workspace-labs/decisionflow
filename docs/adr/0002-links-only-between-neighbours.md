# 0002. Links join neighbours only, and the page checks what it drew

- Status: accepted
- Date: 2026-12-16
- Decided by: the builder, from the first hand-drawn maps; reviewed by Codex (plan review P06, P07)

## Context

In the first hand-drawn maps, a line that skipped a column or skipped cards in its own column ran across
other cards, and labels landed on top of each other. The owner wants maps that read at a glance.

## Decision

A link joins a card to a card in the **next column** (either side) or to the **very next card** in its own
column. Cards in a column all have the same width and sit in one vertical stack, and the gap between two
columns holds no card. The page draws a side-to-side line from the facing edges of the two cards as a curve
whose control points stay inside that gap, so the line never leaves the gap; a line in a column runs straight
down the gap between the two cards.

The rule is not trusted alone. After drawing, the page samples every line every 4 px and refuses the map if
a line touches a card other than its own two, or the title, key or footer; it refuses two lines across the
same gap whose cards are in opposite orders (they cross); and it tries five places along each line for its
label, refusing the map when every place covers a card, a line, another label or the board's edge.

## Consequences

- A map can pass the reader and still be refused once drawn; the page has the last word, and the problems
  name the lines.
- Some real connections cannot be drawn directly (a decision two columns away). The owner moves a card, or the
  connection goes through the decision in between when the documents say so. A link is never invented to
  route around the rule.
- The gap between columns is 140 px so the longest label (18 characters) usually fits; the measured check,
  not the number, decides.
