# Print a map

A map prints as **one page the size of the map**: the page sets its own paper size once it has drawn.
Use the Chrome or Edge already on the computer. Nothing is installed.

Print only a page that drew. A page that lists problems prints the problems, not a map. A page with
**Not for sharing** across its top prints that line too: share only prints of the shared copy.

## With the command tool (Node)

From `docs/decision-maps/`: `node "<cli>" print "<map folder>"`, where `<cli>` is this skill's
`assets/template/decisionflow/cli.js`. Keep each path in double quotes so a space does not split it. It finds
Chrome or Edge (or takes its path, in quotes, as a last argument), checks
the page carries exactly `map.md` and draws, writes `map.pdf` and `map.png` into the map folder and seals all
four files in `map.seal`. **A map in `shared/` must be printed this way**: the shared check refuses prints
without a matching seal.

## By hand

Open the map's `map.html`, wait until the map is drawn, then **Print → Save as PDF**. Choose: margins **None**,
**Background graphics** on, headers and footers off. The paper size comes from the page.

## From a terminal

Replace `<browser>` with the browser's path, `<file URL>` with the page's address as the browser shows it
(`file:///...`, with any space written `%20`), and `<folder>` with the full path of the folder that holds that
page (its work folder): the PDF and the picture are written there, wherever the terminal happens to be.

| System | Usual browser path |
|---|---|
| Mac | `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` or `/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge` |
| Windows | `C:\Program Files\Google\Chrome\Application\chrome.exe` or `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` |
| Linux | `google-chrome`, `chromium` or `microsoft-edge` |

**PDF** (one page, the map's size):

```text
"<browser>" --headless=new --no-pdf-header-footer --virtual-time-budget=10000 --print-to-pdf="<folder>/map.pdf" "<file URL>"
```

**Picture** (PNG, twice as sharp as the screen): first read the map's size. Open the page and look at the
`data-size` value on its `<html>` element (for example `1700x919`), or print it with:

```text
"<browser>" --headless=new --virtual-time-budget=10000 --dump-dom "<file URL>"
```

and find `data-size="...x..."`. Then:

```text
"<browser>" --headless=new --hide-scrollbars --virtual-time-budget=10000 --force-device-scale-factor=2 --window-size=<width>,<height> --screenshot="<folder>/map.png" "<file URL>"
```

On Windows, write the command on one line; in PowerShell, start it with `& ` before the quoted path.

## Check before handing it over

- The page said `data-decisionflow="ready"` (in the `--dump-dom` output). `refused` means fix the text copy.
- The PDF has one page; the picture shows the whole map, from the title to the footer, nothing cut off.
- To check that a picture belongs to its text (not an older version), draw the text again the same way on the
  same computer: the new picture is identical, byte for byte, to the right one.
- The words are readable at the size it will be seen (a phone needs zooming on a large map; say so).
