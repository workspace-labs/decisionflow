# How decisionflow was tested

## 0.1.0, 16 December 2026

### The reviews

An independent reviewer (Codex) reviewed the plan before any code was written (P01 to P12), then the build:
review 1 found F01 to F12 (four must-fix); review 2 closed F02, F03, F04, F08 and F09, reopened F01, F05, F06,
F07, F10, F11 and F12, and found F13 and F14; review 3 closed F07, F11 and F13, reopened F01, F05, F06, F10,
F12 and F14, and found F15; review 4 reopened F01, F10, F12, F14 and F15 and found F16. Each is answered in
the code, the tests and `docs/adr/`. Review 5 reopened F01, F10, F12 and F14 and found F17 to F19. Review 6 reopened F10 and F14 and found F20.
Review 7 reopened F10 and F14 and found F21. Review 8 closed F10, F14 and F21 and found F22 to F26. Review 9 reopened F22 and found F27 to F30. Review 10 reopened F22, F27 and F28 and found F31 and F32.
**Review 11 has not happened yet.**

### The builder's tests, after review 10

The builder's run: `node --test` on Node.js 20.20.2 with Chrome 159, macOS: **70 passed, 0 failed, 0 skipped**,
with `pdftotext` present. The independent reviewer also ran earlier candidates on Node.js 22.14.0 (review 3: 49 passed); its runs are in
its review files.

| File | Tests | What they assert |
|---|---|---|
| `tests/model.test.js` | 35 | The reader. For each rule a case that reads and a case that is refused, with the words of the refusal checked; the line number is checked where the test says so (not for every rule). Covers: the heading, card lines, card fields, approval dates, draft sources, history days in all three forms and impossible ones (31 Apr, 29 Feb 2026), indented lines, spaces after a colon (space, tab, mixed, non-breaking), exactly one ordinary space after `#`, then a visible character (two spaces, a tab, a non-breaking space, an invisible character such as U+200B, a character that draws as nothing such as U+3164 or U+2800, or a mix refused; the same after a field's colon and at the start of a card's title), `## Links` exactly, ids such as `constructor`, accents stored separately, limits on both sides, `- alone:`, and `share()`: the shipped shared example equals `share()` of the owner's copy; a refused copy returns no text; listed private words anywhere refuse the copy, naming the line, however their letters are stored (case, the Greek final sigma, the German ß and ẞ, separate accents, full-width letters), one line at a time; untouched lines, blank ones included, are kept exactly |
| `tests/layout.test.js` | 8 | The drawing checks as plain geometry, each alone: label on a card, on another label, on another line, past the edge; crossing lines; a line touching a card |
| `tests/draw.test.js` | 16 | The real page in Chrome: the examples draw with the expected cards, lines and labels; Not for sharing on the owner's copy only; a private marker that began in a private card is absent from the shared copy's whole page (the embedded text copy included) and from the PDF's words, read with `pdftotext` (that assertion is skipped when `pdftotext` is not installed), with and without an address switch, for a first share and a refresh that makes another card private: on both addresses, the old set's page and PDF words show that card, which proves the check can see it, and the refreshed set's do not (without `pdftotext` the PDF word checks say they did not run); no picture is made in that test. Another test checks that the page names the same lines as the reader, also for a file that starts with a blank line. A second test shows a picture is checked by drawing its text again (same text, same picture, byte for byte): the refreshed picture passes, the old one and a missing one fail; a shared copy with a private card is refused; `shared/` with its own page files draws; markup is drawn as text; crossing lines, a too-wide label and a too-wide heading (with its line) are refused; a missing font is refused by name; one-page PDFs at the map's size for four maps; a picture exactly twice the map's size |
| `tests/cli.test.js` | 10 | The agents' command tool, run in a throwaway project as SKILL.md writes it: `check` passes a good map and names a bad one's line; `share` reads private words from the file unchanged (a `$` word and an apostrophe word both refuse and write nothing; a listed card id refuses), and makes exactly the shipped shared example from the owner's copy; `shared-check` passes with no `shared/`, fails naming every shared map that holds a listed card (also when reworded) and not the unrelated one, and fails on a shared folder with no page files; wrong, missing, extra or mistyped arguments stop with a reason (a missing private list writes nothing); `share` never writes over an existing file; `constructor` is an ordinary id; a missing `layout.js`, a `map.html` that is a folder, a page carrying a different text, unsealed prints and a wrong seal each fail. In `draw.test.js`, `cli.js print` makes and seals a PDF and a picture in a folder whose path has a space: the PDF has one page at the drawn map's size and the picture is exactly twice it; the check passes, and a changed PDF fails. Also: a stray or renamed old print, a missing or folder-shaped private list, a seal of the wrong shape and a print that is a folder each fail by name, without a crash, while the other maps are still checked. Every entry is judged by what it really is: a folder where a page file or the licence belongs, broken links at the print and seal names, a seal that is a folder, a file named `shared` and an unreadable private list are each refused by name, without a stack trace; the passing message says how many maps have sealed prints and how many have none |
| `tests/contrast.test.js` | 1 | 13 text and background pairs from the stylesheet, all at least 4.5:1 |

| Checked by hand, not by the suite | Result |
|---|---|
| Each safeguard has a test that fails without it | After review 1, each safeguard was switched off in a throwaway copy and a test failed; the review-1 print code gives a 2-page PDF. Review 2 repeated this independently for six of them |
| The examples against their sources | Every card and link checked against the made-up Cedar Clinic PRD v2, IT v1 and draft TRD v5 |
| The largest map | 60 cards in 5 columns with 71 links drew in about 1.2 seconds |
| The SKILL.md commands | Replaced after review 7 by `cli.js` (tested above). Before that, the three inline commands, run in a throwaway project from `docs/decision-maps/`: the text check prints `[]` for a good map and names the line of a bad one; the shared check passes with no word list and fails, naming the shared map and line, once `private-words.md` lists a word it holds; the shared-copy command refuses and writes nothing when a listed word remains |
| The workflow in SKILL.md | Not run by a fresh agent. The folder steps (one folder per map, work folders, whole-folder renames, withdrawing a shared map when a card turns private) are instructions, checked by reading only |
| Not tried by the builder | Windows and Linux; Edge; Safari printing; Node.js 18; this candidate on Node.js 22; a line touching a card in a real drawing (the neighbour rule leaves no such map; tested as geometry only) |
