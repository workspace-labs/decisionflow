# Changelog

## [0.1.0] - 2026-12-16

First version.

- Draws a project's decision map from a short text copy: columns of cards (the idea, decision, changed,
  not doing, later, still open) joined by curved lines with short labels, a key, a title and a footer.
- Only approved decisions are shown as decided: a decided card needs its approval date; drafts, TBDs and open
  questions become open cards. A changed card keeps every earlier value.
- Every card connects to at least one other; links join neighbours only, and the page checks what it drew
  (no line through a card, no crossing lines, no covered label) or refuses with numbered problems.
- Private cards stay in the owner's copy, marked Not for sharing; a separate shared copy is refused if a
  private card is still in it.
- Prints one PDF page the size of the map, or a picture, with Chrome or Edge.
- A card the documents link to nothing says so (`- alone:`), instead of an invented line.
- `share()` in `model.js` makes the shared copy exactly; a missing font or a too-wide heading is refused.
- Examples: Cedar Clinic, a made-up booking website (whole project, its shared copy, and the PRD).
