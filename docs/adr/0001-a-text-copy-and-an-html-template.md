# 0001. A text copy is the master; an HTML page draws it

- Status: accepted
- Date: 2026-12-16
- Decided by: the builder, following the owner's way for introflow and frameflow

## Context

The first decision maps (December 2026) were drawn by a Python script with fixed positions, a Mac browser
path and a picture library. The owner's skills must run on a stranger's clean computer, on Mac, Windows and
Linux, in any agent, with nothing to install, and be easy to update after every new decision.

## Options weighed

1. **The agent writes the HTML each time.** Nothing to build, but the look and the honesty checks drift.
2. **A script in Python or Node** that draws pictures. Strict, but needs a language installed, and the first
   one needed hand-placed positions.
3. **A short text file in a fixed shape, read by a fixed HTML page** that lays the cards out and draws the
   lines itself.

## Decision

Option 3. `map.md` (in the map's own folder) is the master. `map.html` carries an exact copy and draws it; a PDF or picture is
that page printed by the browser already on the computer. `model.js` reads and refuses; `render.js` draws and
checks what it drew. Viewing, drawing and printing need only a browser. Node is used by the tests, and by
the agent's command tool (`decisionflow/cli.js`) to check a text copy, make a shared copy and check what is
shared: without Node, a map can still be drawn and printed, but sharing waits (SKILL.md, steps 4 and 8).

## Consequences

- The reading rules run in Node's tests with no browser; the drawing checks run only in a browser.
- The text copy cannot hold `<!--` or `</script`, because the page carries it inside a script element.
- The fonts (Plus Jakarta Sans, SIL Open Font License) travel inside the template so the map looks and
  measures the same everywhere.
