# AGENTS.md: working on decisionflow

For coding agents changing this repository. What the skill does is in `README.md`; what it must never do
is in `docs/scope.md`; why it is built this way is in `docs/adr/`.

## Test

```bash
cd decisionflow        # your clone
node --test
```

Node.js 18 or newer for the tests. Opening, drawing and printing an existing map need only a browser; the
agent's checks and the sharing workflow (`cli.js`) need Node.

`tests/draw.test.js` opens the real page in the Chrome or Edge already on the computer (headless, with a
throwaway profile, on a disposable copy of the template). Set `DECISIONFLOW_BROWSER` to a browser's path if
it is not found. With no browser those tests are skipped and say so; a browser that is found but does not run
fails. Nothing is installed.

## Look at the maps

The tests check the rules, the drawing checks, the print size and the colours. They cannot see whether a
map reads well. After any change to the page, draw the three examples and look at them as pictures
(`references/print.md`).

## Rules for this repository

- Keep `skills/decisionflow/` clean: it is installed and uploaded as it is. No test files, no printed maps.
- The look lives in `skills/decisionflow/assets/template/decisionflow/decisionflow.css`. It is the owner's:
  never change the fonts, colours or card shapes without his yes. `tests/contrast.test.js` reads its colours.
- `cli.js` is the agents' command tool (check, print, share, shared-check); it calls `model.js` and, for
  `print`, the browser already on the computer.
- `model.js` (reading, shared copies) and `layout.js` (the drawing checks as geometry) never touch the page
  (no `document`), so Node can test them; only `render.js` does, and it sets every word with `textContent`,
  never as markup.
- The rules in `references/map-format.md`, `model.js` and the tests must agree. Change all three together.
- Every change after 0.1.0 bumps `VERSION` in `model.js` and adds a dated `CHANGELOG.md` entry.
- After a change, rebuild `dist/decisionflow.zip` (command in `README.md`).
- Examples use made-up projects only. Never put a real project's data, or a path from the owner's computer,
  in anything published.
- Never push or publish without the owner's word.
