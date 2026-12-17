// Shared by the tests that open the real template in a browser. Not a test itself.
// It uses the Chrome or Edge already on this computer, headless, with a throwaway profile, on a disposable
// copy of the template. With no such browser the tests are skipped, and say so. Nothing is installed.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT = path.join(__dirname, "../..");
const TEMPLATE = path.join(ROOT, "skills/decisionflow/assets/template");
const EXAMPLES = path.join(ROOT, "skills/decisionflow/examples");
// Examples are logical text fixtures. Tests of physical line endings construct those bytes explicitly.
const example = (name) => fs.readFileSync(path.join(EXAMPLES, name), "utf8").replace(/\r\n?/g, "\n");
const embed = (html, text) => html.replace(/(<script type="text\/markdown" id="map">(?:\r\n|\r|\n))[\s\S]*?(<\/script>)/, (_, a, b) => a + text + b);

// DECISIONFLOW_BROWSER may name any Chrome or Edge the list below misses.
const BROWSER = [
  process.env.DECISIONFLOW_BROWSER || "",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge"
].find((p) => p && fs.existsSync(p));
const skip = BROWSER ? false : "no Chrome or Edge found on this computer (set DECISIONFLOW_BROWSER to its path)";

// A browser that is found but does not run is a failure, not a skip: the tests that need it say so.
function launches() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-probe-"));
  try {
    const r = spawnSync(BROWSER, ["--headless=new", "--disable-gpu", "--no-first-run", "--user-data-dir=" + profile, "--dump-dom", "about:blank"],
      { encoding: "utf8", timeout: 60000 });
    return r.status === 0 && /<html/.test(r.stdout || "");
  } finally {
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

function run(args) {
  return spawnSync(BROWSER, ["--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", "--virtual-time-budget=10000"].concat(args),
    { encoding: "utf8", timeout: 60000 });
}

function decode(s) {
  return s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

/* Draws one text copy and returns the page's own verdict and what it drew. Options:
   query: added to the page's address (a page must ignore it); pdf: true also prints it and returns the PDF's bytes;
   png: true also returns a picture's path inside keep (a folder the caller owns). */
function draw(text, { query = "", pdf = false, png = "", prepare = null, at = "map.html" } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-test-"));
  try {
    fs.cpSync(TEMPLATE, path.join(dir, "doc"), { recursive: true });
    if (prepare) prepare(path.join(dir, "doc"));     // a test may rearrange the copy first (a folder, a missing font)
    const page = path.join(dir, "doc", at);
    const html = fs.readFileSync(page, "utf8");
    const filled = embed(html, text);
    assert.notEqual(filled, html, "the text copy was not embedded");
    fs.writeFileSync(page, filled);
    const url = "file://" + (page.startsWith("/") ? "" : "/") + page.split(path.sep).join("/") + (query ? "?" + query : "");
    const profile = "--user-data-dir=" + path.join(dir, "profile");
    const dom = run([profile, "--window-size=1400,1000", "--dump-dom", url]).stdout || "";
    const body = dom.slice(dom.indexOf("<body"));   // the drawn page, without the embedded text copy in <head>
    const result = {
      state: (/data-decisionflow="(\w+)"/.exec(dom) || [])[1] || "none",
      copy: (/data-copy="(\w+)"/.exec(dom) || [])[1] || "",
      size: (/data-size="(\d+)x(\d+)"/.exec(dom) || []).slice(1).map(Number),
      problems: [...body.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => decode(m[1])),
      cards: [...body.matchAll(/<article class="card (\w+)" id="card-([a-z0-9-]+)"/g)].map((m) => ({ kind: m[1], id: m[2] })),
      wires: (body.match(/<(?:path|g) [^>]*class="wire(?: |")/g) || []).length,
      labels: [...body.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => decode(m[1])),
      banner: /class="banner"/.test(body),
      body,
      dom      // the whole page as the browser holds it, the embedded text copy included
    };
    if (pdf) {
      const out = path.join(dir, "map.pdf");
      run([profile, "--no-pdf-header-footer", "--print-to-pdf=" + out, url]);
      assert.ok(fs.existsSync(out), "the browser printed no PDF");
      result.pdf = fs.readFileSync(out);
    }
    if (png) {
      // Exercise the shipped print path, not a parallel --screenshot implementation in this helper.
      assert.equal(at, "map.html");
      fs.writeFileSync(path.join(dir, "doc/map.md"), text);
      const printed = spawnSync(process.execPath, [path.join(TEMPLATE, "decisionflow/cli.js"), "print", path.join(dir, "doc"), BROWSER],
        { encoding: "utf8", timeout: 120000 });
      assert.equal(printed.status, 0, printed.stdout + printed.stderr);
      fs.copyFileSync(path.join(dir, "doc/map.png"), png);
    }
    return result;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// The words of a PDF as a reader would copy them, read with pdftotext when it is on this computer; null when it
// is not (the caller then says that this check did not run). Only the tests use it; the skill needs nothing.
const PDFTOTEXT = ["/opt/homebrew/bin/pdftotext", "/usr/local/bin/pdftotext", "/usr/bin/pdftotext"].find((p) => fs.existsSync(p));
function pdfText(buf) {
  if (!PDFTOTEXT) return null;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-pdf-"));
  try {
    const file = path.join(dir, "map.pdf");
    fs.writeFileSync(file, buf);
    const r = spawnSync(PDFTOTEXT, [file, "-"], { encoding: "utf8", timeout: 60000 });
    assert.equal(r.status, 0, "pdftotext could not read the PDF");
    return r.stdout;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = { pdfText, BROWSER, skip, launches, example, embed, draw, ROOT, TEMPLATE };
