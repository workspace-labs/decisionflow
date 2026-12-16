# 0007. The same decision map in two looks

- Status: proposed for review
- Date: 2026-12-16

## Context

The owner approved a notebook-paper look for working maps. Formal documents still have the original
clean look. Each map needs to carry its choice into later edits, shared copies and prints.

## Decision

The single optional heading field `- look:` takes `clean` or `hand`. The reader defaults to clean.
Both use the same map, card content, key, privacy rules and print command. A shared copy keeps the
line as written. Hand uses the sample's shorter idea and decision cards and honours an explicit
`- label:` on every kind.

Rough.js 4.6.6 makes the pen paths. Seeds come from the card id or the directed link and the shape's
role. Kalam and Caveat match the approved notebook look. The page loads all assets locally and checks
every font face it uses before drawing.

The hand page checks the original layout first, then measures the hand layout and checks the pen paths
it actually paints. The checker subdivides each cubic until its control points are within 0.35 px of
the chord. Its clearance around each chord is the round stroke's radius plus that measured deviation.
This bounds the ink from the stream of operations passed to the SVG renderer. Arrowheads are included
and dashed strokes use the envelope of the full line. Adjacent links sharing a card get distinct side
ports. A label may mask its own curve and must clear its arrowhead and all other links. Measured tape
and card frames are included in the checks.

## Consequences

- A layout already refused in clean is refused for the same reason in hand. Hand can also refuse
  contact caused by the pen paths, arrowheads, marks or wider text. The page names the affected lines.
- The drawings repeat for the same text, browser and fonts. The template keeps the four hand font files,
  the pen library and their licenses. Older complete clean folders can still pass the shared check.
