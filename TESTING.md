# How decisionflow was tested

## 0.2.1, 17 December 2026

Builder runs on Windows 11, Node.js 24.19.0, in the restricted workspace. Chrome and Edge were found,
but neither could run headless here: both direct launch probes exited **2147483651**, after GPU child
processes exited **-1073741790**, ending with **"GPU process isn't usable. Goodbye."** No sandbox bypass
or browser flags to evade that restriction were used. A found browser remains a test failure, never a skip.

| Run | Tests | Passed | Failed | Skipped |
|---|---:|---:|---:|---:|
| Starting `e5abeb8`, `node --test` (two runs) | 86 | 60 | 26 | 0 |
| Tests without a real browser: capture, CLI, model, layout and contrast | 76 | 73 | 0 | 3 |
| First patched `node --test` in this clone | 100 | 73 | 24 | 3 |
| First disposable CRLF copy, `node --test` | 100 | 72 | 25 | 3 |
| New line-ending regression against the original CLI and model (expected failure) | 1 | 0 | 1 | 0 |
| Final `node --test` in this clone (two runs) | 100 | 73 | 24 | 3 |
| Final disposable CRLF copy, `node --test` (two runs) | 100 | 73 | 24 | 3 |

The initial 26 failures were 24 browser cases and two EPERM symlink failures. The final three skips are
only the broken-print/seal-link, linked-map-folder and linked-map-text subtests: the rest of rounds 10
and 11 ran. The first CRLF copy also exposed a legacy-page test fixture whose tag-removal regex assumed
LF. That regex was corrected before both final runs. Both CRLF copies converted all text files (including
the template, examples and test helpers); they were verified to contain no bare LF, then removed.

The passing CLI regressions exercise LF page + CRLF text, CRLF page + LF text, and CR in either file.
Changed words, spaces, an added or missing line and a BOM difference are still refused by print and
shared-check. Share output stays LF for all three input line endings. Changing only line endings after
sealing still fails the raw-byte fingerprint check. Explicit look lines with CRLF or CR still require the
hand assets. The line-ending regression was also run with the original `e5abeb8` CLI and model in a
disposable copy: it failed with "map.html carries a different text from map.md"; that copy was removed.

Eight simulated-browser cases run the shipped print command through its DevTools pipe boundary: a valid
reply, failed PDF, wrong viewport, absent footer, rejected capture, closed browser, wrong PNG dimensions
and truncated PNG. Only the valid reply seals; the failures remove partial prints and the old seal.
The simulated page's load event precedes the navigation reply, also exercising the wait for the correct
document before measuring it. These are simulated process/protocol checks, not evidence that a real
browser produced a complete PNG.

The replacement picture regression decodes real PNG pixels and looks for dark footer lettering in a
measured region near the bottom of both Cedar overview looks, checks exact doubled dimensions and
compares repeated PNG bytes. The earlier test checked dimensions only, which could pass with a blank
bottom strip. Every test helper PNG now goes through the shipped CLI. **The real pixel and repeatability
checks could not run here**, including the demonstration that the pixel test fails on the old Windows
capture. The clean CLI print test now uses LF page + CRLF text; the hand print test uses CRLF page + LF text.

Separate print attempts used Chrome for all three original examples and the hand overview, and Edge for
both overview looks. All six exited 1 with "The page did not draw (no answer)"; none produced a PNG or a
seal. **No actual pictures were available for visual inspection.** Actual PNG completeness, PDF output,
real-browser repeatability, macOS, Linux and Node 18 remain unverified for this patch.

`git diff --check` passed. `dist/decisionflow.zip` was rebuilt using the existing Python standard library
(the `zip` command is unavailable here): all 29 archive files matched their source bytes, all 21 text
files used LF, and the archive integrity check passed. Temporary run logs and launch diagnostics are in
the ignored `dist/patch-checks/` folder; no test output or generated map is in the installed skill.

### Independent review of 0.2.1, with real browsers

The reviewer (Claude; the builder was Codex) read the whole change and ran it outside the restricted
workspace, on Windows 11 with Node.js 24.19.0 and the installed Chrome and Edge. This covers the Windows
browser checks the builder could not run.

| Run | Tests | Passed | Failed | Skipped |
|---|---:|---:|---:|---:|
| `node --test`, LF files | 100 | 97 | 0 | 3 |
| `node --test`, every text file converted to CRLF | 100 | 97 | 0 | 3 |

The three skips are the link-only subtests: this computer refuses symlinks (EPERM).

- **The new tests catch the old faults.** With the original `e5abeb8` skill files, the picture test failed with
  "the footer's lettering is missing from the bottom pixels", and the line-ending tests failed with "map.html
  carries a different text from map.md".
- **Repeat prints.** 32 prints of the Cedar overview, up to five at once: eight in each look in each browser. All
  succeeded, and the eight pictures in each group were identical byte for byte. No temporary profile or browser
  process was left behind.
- **Tall maps.** Six maps of 12 cards with 3, 12 and 20 history lines each, in both looks, up to 15,750 pixels
  high, in Chrome: the footer was present in every picture.
- **Real use, from CRLF skill files in a folder with spaces and Arabic letters in its name.** Check, print, share
  and shared-check passed in both looks; the private card was left out; a listed word planted in a shared map
  was refused. LF text with a CRLF page printed.
- **Seen by eye:** the owner's overview in both looks and the shared hand overview, complete from title to footer.

**Not tested for 0.2.1:** macOS, Linux and Node.js 18. The picture is now made a new way on every system, so
run `node --test` on a Mac before release.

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
