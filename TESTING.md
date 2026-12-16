# How decisionflow was tested

## 0.1.0, 16 December 2026 (builder's own tests; independent review below)

The plan was reviewed by an independent reviewer (Codex) before any code was written. It asked for twelve
changes (P01 to P12); each is answered in the build and recorded in `docs/adr/` (0003 the shared copy, 0005
approved decisions and history, 0006 connections and limits, 0002 the drawing checks).

| What | Result |
|---|---|
| Automated tests | **28 passed, 0 failed, 0 skipped** on Node.js 20.20.2 with Chrome 159, macOS: 16 reading rules, 11 that open the real page in a browser, 1 colour check |
| Reading rules | Every rule in `references/map-format.md` has a test that it is read and a test that it is refused, with the line named: the heading, card lines, card fields, approval dates, history, links, the neighbour rule, connections, sections, the shared copy, limits on both sides, a BOM, Windows line endings, separators inside text, character counting |
| Drawing checks | Crossing lines, a label too wide for its gap and labels fanned out on top of each other are each refused with the lines named; the same map with two cards swapped draws |
| The shared copy | A private marker in the owner's copy is drawn there and is absent from the shared copy's text, page and PDF; a shared copy that still holds a private card is refused and draws nothing of it |
| Text as text | Markup, `&` and quotes in a card are drawn as plain text; no element is created from the text copy |
| Print | One PDF page; its size matches the measured map within 1.5 points. A picture at the map's size is exactly twice the map in each direction |
| Colours | 13 text and background pairs read from the stylesheet, all at least 4.5:1 |
| A fault found while building | The page measured its cards before its fonts had loaded, so lines and labels were placed for the wrong card sizes (a label ended up under a card in the picture). The page now loads all four font weights before measuring |
| Maps looked at | The three examples drawn and looked at as pictures; the shared overview printed to PDF and looked at |
| The largest map | 60 cards in 5 columns with 71 links drew ready in about 1.2 seconds (2140 × 2385 px), by hand, not in the test suite |
| Not tried | Windows and Linux; Edge; Safari printing; a fresh agent following `SKILL.md` on a real project; Node.js 18 and 22; a line touching a card (the neighbour rule leaves no map that reaches this check, so it has no test) |
