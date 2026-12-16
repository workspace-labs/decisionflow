# How decisionflow was tested

## 0.2.0, 16 December 2026

Builder run on macOS 27.2.1, Node.js 22.14.0 and headless Chrome 159. The exact 0.1.0 starting
commit passed 72 tests. This version adds 12 tests and keeps those 72 cases.

- **Reader and sharing (2).** Missing, explicit clean and hand, bad, empty and repeated look values.
  The shared copy keeps the exact look line, including its spacing, when a private card is removed.
- **Shared folders and print inputs (2).** Existing clean folders still count as complete. The new
  template requires the hand assets, and a page missing those references cannot serve a hand map.
- **Pen clearance (1).** The smooth curve clears a box that the actual cubic's stroke touches. The test
  checks its width, label avoidance, another stroke and a clear case.
- **Contrast (1).** Fourteen hand text and background pairs, including pencil on the grid dots, the
  darkest tape texture under its text, and the orange, purple, green and red card lettering.
- **Browser (6).** Explicit and default clean match. The hand and clean Cedar maps have the same cards
  and links. Separate opens of the hand map yield identical SVG markup and PNG bytes. Custom labels work
  on idea and decision cards. Both looks refuse the same bad date, wide heading, wide label and crossed
  links. Crowded hand arrowheads cause a refusal even when clean draws. Each missing hand font is named.
  The hand print has one PDF page at the map's size, a picture at twice the map's size and a seal the
  shared check accepts.

The builder inspected all three original pictures plus the hand overview PNG and the rendered PDF.
The PDF retained the tape's torn ends, shine, grain and soft shadow. Other browser engines and operating
systems are outside this run.

### Review 1 correction · F01

Two browser tests check the source tape after layout. The first uses 40 wide characters in both tape
positions, checks that the complete source fits on one line and exercises links going both ways above
wide strips. Short sources retain the normal font size. The second narrows the hand tape in a disposable
template and checks that a source which cannot fit is refused by its card line. Both tests fail on the
reviewed build before the correction. The builder's full run passed **86 tests, 0 failed, 0 skipped**.
The rebuilt Cedar picture matches the README image byte for byte.

## 0.1.0, 16 December 2026

### The reviews

An independent reviewer (Codex) reviewed the plan before any code was written (P01 to P12), then the build:
review 1 found F01 to F12 (four must-fix); review 2 closed F02, F03, F04, F08 and F09, reopened F01, F05, F06,
F07, F10, F11 and F12, and found F13 and F14; review 3 closed F07, F11 and F13, reopened F01, F05, F06, F10,
F12 and F14, and found F15; review 4 reopened F01, F10, F12, F14 and F15 and found F16. Each is answered in
the code, the tests and `docs/adr/`. Review 5 reopened F01, F10, F12 and F14 and found F17 to F19. Review 6 reopened F10 and F14 and found F20.
Review 7 reopened F10 and F14 and found F21. Review 8 closed F10, F14 and F21 and found F22 to F26. Review 9 reopened F22 and found F27 to F30. Review 10 reopened F22, F27 and F28 and found F31 and F32. Review 11 reopened F28 and F32 and found F33 and
F34. Review 12 reopened F32 and F34 and found F35 and F36. **Review 13 APPROVED 0.1.0 at `2ae120a`**: all
open findings closed. The reviewer's own run: 72 passed, 0 failed, 0 skipped (Node.js 20.20.2, Chrome 159, macOS
27.2.1, Poppler 26.07.0), plus its own timing and permission probes and a `pdftotext` check of a real printed
PDF. Its one wording note (a pass covers the maps listed in that run; any change needs a fresh check) was
added to SKILL.md and ADR 0003 after the approval, words only. Windows, Linux, other browsers, installation
and publication were outside its review.

### The builder's tests, after review 12

The builder's run: `node --test` on Node.js 20.20.2 with Chrome 159, macOS: **72 passed, 0 failed, 0 skipped**,
with `pdftotext` present. The independent reviewer also ran earlier candidates on Node.js 22.14.0 (review 3: 49 passed); its runs are in
its review files.

| File | Tests | What they assert |
|---|---|---|
| `tests/model.test.js` | 35 | The reader. For each rule a case that reads and a case that is refused, with the words of the refusal checked; the line number is checked where the test says so (not for every rule). Covers: the heading, card lines, card fields, approval dates, draft sources, history days in all three forms and impossible ones (31 Apr, 29 Feb 2026), indented lines, spaces after a colon (space, tab, mixed, non-breaking), exactly one ordinary space after `#`, then a visible character (two spaces, a tab, a non-breaking space, an invisible character such as U+200B, a character that draws as nothing such as U+3164 or U+2800, or a mix refused; the same after a field's colon and at the start of a card's title), `## Links` exactly, ids such as `constructor`, accents stored separately, limits on both sides, `- alone:`, and `share()`: the shipped shared example equals `share()` of the owner's copy; a refused copy returns no text; listed private words anywhere refuse the copy, naming the line, however their letters are stored (case, the Greek final sigma, the German ß and ẞ, separate accents, full-width letters), one line at a time; untouched lines, blank ones included, are kept exactly |
| `tests/layout.test.js` | 8 | The drawing checks as plain geometry, each alone: label on a card, on another label, on another line, past the edge; crossing lines; a line touching a card |
| `tests/draw.test.js` | 16 | The real page in Chrome: the examples draw with the expected cards, lines and labels; Not for sharing on the owner's copy only; a private marker that began in a private card is absent from the shared copy's whole page (the embedded text copy included) and from the PDF's words, read with `pdftotext` (that assertion is skipped when `pdftotext` is not installed), with and without an address switch, for a first share and a refresh that makes another card private: on both addresses, the old set's page and PDF words show that card, which proves the check can see it, and the refreshed set's do not (without `pdftotext` the PDF word checks say they did not run); no picture is made in that test. Another test checks that the page names the same lines as the reader, also for a file that starts with a blank line. A second test shows a picture is checked by drawing its text again (same text, same picture, byte for byte): the refreshed picture passes, the old one and a missing one fail; a shared copy with a private card is refused; `shared/` with its own page files draws; markup is drawn as text; crossing lines, a too-wide label and a too-wide heading (with its line) are refused; a missing font is refused by name; one-page PDFs at the map's size for four maps; a picture exactly twice the map's size |
| `tests/cli.test.js` | 12 | The agents' command tool, run in a throwaway project as SKILL.md writes it: `check` passes a good map and names a bad one's line; `share` reads private words from the file unchanged (a `$` word and an apostrophe word both refuse and write nothing; a listed card id refuses), and makes exactly the shipped shared example from the owner's copy; `shared-check` passes with no `shared/`, fails naming every shared map that holds a listed card (also when reworded) and not the unrelated one, and fails on a shared folder with no page files; wrong, missing, extra or mistyped arguments stop with a reason (a missing private list writes nothing); `share` never writes over an existing file; `constructor` is an ordinary id; a missing `layout.js`, a `map.html` that is a folder, a page carrying a different text, unsealed prints and a wrong seal each fail. In `draw.test.js`, `cli.js print` makes and seals a PDF and a picture in a folder whose path has a space: the PDF has one page at the drawn map's size and the picture is exactly twice it; the check passes, and a changed PDF fails. Also: a stray or renamed old print, a missing or folder-shaped private list, a seal of the wrong shape and a print that is a folder each fail by name, without a crash, while the other maps are still checked. Every entry is judged by what it really is: a folder where a page file or the licence belongs, broken links at the print and seal names, a seal that is a folder, a file named `shared` and an unreadable private list are each refused by name, without a stack trace; the passing message always gives both counts, maps with sealed prints and maps without prints. A map folder or a `map.md` that is a link is refused without its target being read; an unreadable print is named along with the map's other problems; an unreadable `shared/` is refused plainly, and one that cannot even be looked at is never taken for "nothing is shared". In `draw.test.js`, a real sealed map beside an unprinted one passes with "1 with prints that match their seal, 1 without prints". The check reads `shared/` once and decides everything from that one listing, so a map arriving or leaving during the check cannot skip the private-list rule; that is checked by reading the code, not by a test (a test would need a hook inside the tool) |
| `tests/contrast.test.js` | 1 | 13 text and background pairs from the stylesheet, all at least 4.5:1 |

| Checked by hand, not by the suite | Result |
|---|---|
| Each safeguard has a test that fails without it | After review 1, each safeguard was switched off in a throwaway copy and a test failed; the review-1 print code gives a 2-page PDF. Review 2 repeated this independently for six of them |
| The examples against their sources | Every card and link checked against the made-up Cedar Clinic PRD v2, IT v1 and draft TRD v5 |
| The largest map | 60 cards in 5 columns with 71 links drew in about 1.2 seconds |
| The SKILL.md commands | Replaced after review 7 by `cli.js` (tested above). Before that, the three inline commands, run in a throwaway project from `docs/decision-maps/`: the text check prints `[]` for a good map and names the line of a bad one; the shared check passes with no word list and fails, naming the shared map and line, once `private-words.md` lists a word it holds; the shared-copy command refuses and writes nothing when a listed word remains |
| The workflow in SKILL.md | Not run by a fresh agent. The folder steps (one folder per map, work folders, whole-folder renames, withdrawing a shared map when a card turns private) are instructions, checked by reading only |
| Not tried by the builder | Windows and Linux; Edge; Safari printing; Node.js 18; this candidate on Node.js 22; a line touching a card in a real drawing (the neighbour rule leaves no such map; tested as geometry only) |
