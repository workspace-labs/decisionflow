# Changelog

## [0.2.1] - 2026-12-17

- Captures the whole PNG through the browser's DevTools pipe, with an explicit viewport and map-sized
  clip at twice the resolution. Refuses a failed or incomplete capture instead of sealing it.
- Compares the page's embedded text with its master copy ignoring only CRLF, CR and LF differences.
  Seals still fingerprint raw file bytes; shared copies continue to use LF. Git keeps text as LF and
  fonts and pictures as binary.
- Tests the shipped print command's bottom pixels in both looks. CRLF test fixtures work, and systems
  that refuse symlinks skip only those assertions, with a reason.

## [0.2.0] - 2026-12-16

- Adds `- look: hand` for notebook-paper maps with rough pen lines and textured source tape.
  Omit the line or use `- look: clean` for the original style.
- Keeps source tape to one line, fitting wide lettering and naming the card line if its source still needs
  to be shorter.
- Keeps the original drawing checks and checks the actual pen curves and arrowheads for contact.
- Bundles Rough.js 4.6.6 (the published `roughjs` package, MIT) and Latin WOFF2 faces from
  `@fontsource/kalam@5.2.8` (400, 700) and `@fontsource/caveat@5.2.8` (500, 700), both SIL OFL 1.1.
  The page loads them from its own folder.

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
- `share()` in `model.js` makes the shared copy, keeping every other line as written, and refuses it (writing nothing) if any listed private word remains; each map is one folder; a new version is made and checked in its own work folder and replaces the old one by renaming whole folders, and a shared map is withdrawn as soon as one of its cards is marked private, so `shared/` only ever holds complete, approved maps.
- `decisionflow/cli.js`, the agents' command tool (check, print, share, shared-check), reads private words from the file, never from the command line; `print` makes and seals a map's PDF and picture, and the shared check accepts only complete sets whose page and prints match their text.
- `private-words.md` keeps the owner's privacy decisions (card ids and words) across sessions; a shared check of every shared map runs at the start of every run, after any withdrawal and before anything is published.
- A missing font or a too-wide heading is refused; history days, spaces after a colon and heading spaces follow exact rules.
- Examples: Cedar Clinic, a made-up booking website (whole project, its shared copy, and the PRD).
- README hero picture (made with Higgsfield, chosen by the owner from five options in `docs/decisions/hero-options/`).
