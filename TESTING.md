# How decisionflow was tested

## 0.1.0, 16 December 2026

### The reviews

An independent reviewer (Codex) reviewed the plan before any code was written (twelve findings, P01 to P12),
then the build (review 1: twelve findings, F01 to F12, four of them must-fix). Each finding is answered in
the code, the tests and `docs/adr/`. This section is updated with each review's verdict. **Review 2 has not
happened yet.**

### The builder's tests, after review 1

| What | Result |
|---|---|
| Automated tests | **46 passed, 0 failed, 0 skipped** on Node.js 20.20.2 with Chrome 159, macOS: 24 reading rules, 8 drawing checks as plain geometry, 13 that open the real page in a browser, 1 colour check |
| Each safeguard has a test that fails without it | Switched off one at a time in a throwaway copy, each made at least one test fail: a label on another label, a label on another line, crossing lines, the shared-copy refusal, the approval date, the draft rule, indented lines, a font that does not load, a heading wider than its column, links to private cards in `share()`. The one-page print was undone to the review-1 code: the test fails with a 2-page PDF |
| Reading rules | Every rule in `references/map-format.md`, read and refused, with the line named. Includes the reviewer's cases: an indented `- private: yes` (refused), a draft source on a decided card (refused), an approval date on a start or open card (refused), `- was:` without its end date (refused), 20 history lines (read) and 21 (refused), the id `constructor` (an ordinary id), a letter with a separate accent (one character), a tab after a colon (read), a non-breaking space (refused), a bad date (refused, line named), `## links` in lower case (a column), bare pipes, `###` with no space, exact limits |
| The shared copy | `share()` makes exactly the shipped shared example from the owner's copy; a card made private on a refresh leaves with its links, and the copy is refused when a card is left with no link. A private marker in a private card is absent from the shared text, page and PDF bytes, with or without an address switch. A private word written outside any card stays (by design: the agent and the owner read for it, SKILL.md step 8); this is tested so nobody believes otherwise |
| The shared folder | `shared/` with its own copy of the page files draws with the owner's files removed; without them it does not draw |
| Drawing checks | Crossing lines, a label too wide for its gap, and a heading word wider than its column are refused with the lines named; the same maps corrected draw. A missing font file is refused, naming the file |
| Print | One PDF page at the map's size (within 1.5 points) for the shared overview, the PRD, six short columns side by side, and a column of 12 tall cards. A picture is exactly twice the map's size |
| Text as text | Markup, `&` and quotes in a card are drawn as plain text; no element is made from the text copy |
| Colours | 13 text and background pairs read from the stylesheet, all at least 4.5:1 |
| The examples | Every card and link checked against the made-up Cedar Clinic documents: decided cards only from the approved PRD v2 and IT v1; the draft TRD v5 only as an open card; three cards the documents link to nothing stand "Not linked", with the reason |
| The largest map | 60 cards in 5 columns with 71 links drew in about 1.2 seconds (by hand, before review 1; not in the test suite) |
| Faults found while building | The page measured its cards before its fonts had loaded (fixed by loading every weight first). Two lines crossed in an example, which led to the crossing check |
| Not tried | Windows and Linux; Edge; Safari printing; a fresh agent following `SKILL.md` on a real project; Node.js 18 and 22; a line touching a card (the neighbour rule leaves no map that reaches this check, so it is tested only as geometry); reading the text of a PDF (the tests search its bytes) |
