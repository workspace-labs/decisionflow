#!/usr/bin/env node
/* decisionflow's command tool for agents with Node (SKILL.md, steps 4, 6, 7 and 8). Nothing here is needed to
   view a map. Private words are never typed into a command: they are read from private-words.md, so no shell
   can change them. Every command checks its arguments and stops with a plain reason if one is wrong.

     node cli.js check <map.md>
         Reads one text copy. Prints its problems; exits 1 if there are any.
     node cli.js print <map folder> [<browser>]
         In a map folder (map.md and map.html with the text pasted, and its decisionflow/ folder): checks that
         the page carries exactly map.md and draws, then makes map.pdf and map.png from it with the Chrome or
         Edge on this computer, and writes map.seal, the fingerprints of all four files. Prints made any other
         way are not sealed, and a shared folder with unsealed prints does not pass the shared check.
     node cli.js share <owner map.md> <private-words.md> <new shared map.md>
         Makes the shared copy. The private list must exist (it may be empty); the new file must not exist yet.
         Writes it only if it passes every check; exits 1 otherwise.
     node cli.js shared-check <decision-maps folder>
         Checks every map in <folder>/shared/ against <folder>/private-words.md with this file's own reader.
         Exits 0 only when every shared folder is a complete set whose page carries exactly its map.md, whose
         prints (if any) match their seal, and which holds no card or word on the private list. */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { spawnSync } = require("child_process");
const model = require("./model.js");
const capture = require("./capture.js");

const USAGE = ["Use one of:",
  "  node cli.js check <map.md>",
  "  node cli.js print <map folder> [<browser>]",
  "  node cli.js share <owner map.md> <private-words.md> <new shared map.md>",
  "  node cli.js shared-check <decision-maps folder>"];
const PAGE_FILES = ["decisionflow/model.js", "decisionflow/layout.js", "decisionflow/render.js", "decisionflow/decisionflow.css",
  "decisionflow/fonts/PlusJakartaSans-Regular.ttf", "decisionflow/fonts/PlusJakartaSans-SemiBold.ttf",
  "decisionflow/fonts/PlusJakartaSans-Bold.ttf", "decisionflow/fonts/PlusJakartaSans-ExtraBold.ttf"];
const HAND_REFERENCES = [
  ["decisionflow/hand.css", '<link rel="stylesheet" href="decisionflow/hand.css">'],
  ["decisionflow/rough.js", '<script src="decisionflow/rough.js"></script>'],
  ["decisionflow/hand.js", '<script src="decisionflow/hand.js"></script>']
];
const HAND_PAGE_FILES = HAND_REFERENCES.map(([file]) => file).concat([
  "decisionflow/LICENSE-roughjs.txt", "decisionflow/fonts/OFL-Kalam.txt", "decisionflow/fonts/OFL-Caveat.txt",
  "decisionflow/fonts/kalam-latin-400-normal.woff2", "decisionflow/fonts/kalam-latin-700-normal.woff2",
  "decisionflow/fonts/caveat-latin-500-normal.woff2", "decisionflow/fonts/caveat-latin-700-normal.woff2"
]);
// Everything a shared map folder may hold, and nothing else: an old print under another name, a note, a copy,
// anything the check has not accounted for, keeps the folder from passing.
const ALLOWED_DIRS = new Set(["decisionflow", "decisionflow/fonts"]);
const ALLOWED = new Set(["map.md", "map.html", "map.pdf", "map.png", "map.seal",
  "decisionflow/cli.js", "decisionflow/capture.js", "decisionflow/fonts/OFL-PlusJakartaSans.txt"].concat(PAGE_FILES, HAND_PAGE_FILES));
function everything(folder, base) {
  const out = [];
  for (const name of fs.readdirSync(folder).sort()) {
    const rel = base ? base + "/" + name : name, full = path.join(folder, name);
    out.push(rel);
    if (kind(full) === "folder") out.push(...everything(full, rel));
  }
  return out;
}
const BROWSERS = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge"];

function out(lines) { if (lines.length) console.log(lines.join("\n")); }
function isFile(f) { try { return fs.statSync(f).isFile(); } catch (e) { return false; } }
function isDir(f) { try { return fs.statSync(f).isDirectory(); } catch (e) { return false; } }
// What an entry really is, without following a link: "file", "folder", "link", "other", null if nothing is
// there, or "unreadable" if it could not be looked at (no permission): never the same as "not there".
function kind(f) {
  let st;
  try { st = fs.lstatSync(f); } catch (e) { return e.code === "ENOENT" || e.code === "ENOTDIR" ? null : "unreadable"; }
  return st.isSymbolicLink() ? "link" : st.isFile() ? "file" : st.isDirectory() ? "folder" : "other";
}
function sha(f) { return crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex"); }

// The text the page carries: everything between its two "map" script lines, without the one line break the
// template puts after the opening line (the page drops it too). null if the page has no such block.
const MAP_SCRIPT = /<script type="text\/markdown" id="map">(?:\r\n|\r|\n)([\s\S]*?)<\/script>/;
// Only line endings are interchangeable here: no trim, BOM removal or other text normalization.
function lf(text) { return text.replace(/\r\n?/g, "\n"); }
function embedded(html) {
  const m = MAP_SCRIPT.exec(html);
  return m ? m[1] : null;
}

// A 0.1.0 page without a look line remains a complete clean map. An explicit look requires the newer
// template, as does a page that references any of its new files outside the embedded text.
function handPageProblems(html, md, hasFile) {
  const page = html.replace(MAP_SCRIPT, "");
  const absent = HAND_REFERENCES.filter(([, tag]) => !page.includes(tag));
  if (absent.length === HAND_REFERENCES.length && !/^- look:[ \t]+(?:hand|clean)[ \t]*$/m.test(lf(md))) return [];
  return absent.map(([file]) => "map.html does not reference " + file + ". Copy the current template again.")
    .concat(HAND_PAGE_FILES.filter((file) => !hasFile(file)).map((file) => file + " is missing."));
}

// What is wrong with a map folder as a complete set: its text, its page carrying exactly that text, its page
// files, and its prints matching their seal. Empty when nothing is wrong.
function setProblems(folder, label) {
  const p = [];
  // Every entry, at any depth, is accounted for by name AND by what it really is (a link is never accepted).
  for (const rel of everything(folder, "")) {
    const k = kind(path.join(folder, rel));
    if (k === "link") p.push(label + ": " + rel + " is a link. A shared map holds real files only.");
    else if (ALLOWED_DIRS.has(rel)) { if (k !== "folder") p.push(label + ": " + rel + " should be a folder, not a " + k + "."); }
    else if (ALLOWED.has(rel)) { if (k !== "file") p.push(label + ": " + rel + " should be a file, not a " + k + "."); }
    else if (/(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini)$/.test(rel))
      p.push(label + ": " + rel + " is a hidden file the computer added (it can list old file names). Delete it before publishing.");
    else p.push(label + ": " + rel + " does not belong in a shared map. A shared folder holds only its map, page, prints, seal and page files.");
  }
  for (const part of ["map.md", "map.html"].concat(PAGE_FILES))
    if (kind(path.join(folder, part)) === null) p.push(label + ": not a complete set, " + part + " is missing.");
  // Without its text and its page there is nothing more to compare; otherwise every other problem is named too.
  if (kind(path.join(folder, "map.md")) !== "file" || kind(path.join(folder, "map.html")) !== "file") return p;
  const md = fs.readFileSync(path.join(folder, "map.md"), "utf8");
  const html = fs.readFileSync(path.join(folder, "map.html"), "utf8");
  const carried = embedded(html);
  if (carried === null) p.push(label + ": map.html has no map text in it.");
  else if (lf(carried) !== lf(md)) p.push(label + ": map.html carries a different text from map.md. Paste map.md into it again, then print again.");
  for (const problem of handPageProblems(html, md, (file) => kind(path.join(folder, file)) !== null))
    p.push(label + ": not a complete set, " + problem);
  // Prints and seal: anything at these names counts as there (a broken link, a folder), and is judged.
  const prints = ["map.pdf", "map.png"].filter((f) => kind(path.join(folder, f)) !== null);
  const sealFile = path.join(folder, "map.seal");
  if (prints.length || kind(sealFile) !== null) {
    let seal = null;
    if (kind(sealFile) === null) p.push(label + ": " + prints.join(" and ") + " not sealed. Make the prints with \"cli.js print\".");
    else if (kind(sealFile) !== "file") { /* already named above as the wrong kind of entry */ }
    else {
      try { seal = JSON.parse(fs.readFileSync(sealFile, "utf8")); }
      catch (e) { seal = null; if (e.code) p.push(label + ": map.seal cannot be read (" + e.code + ")."); }
      const shaped = seal && typeof seal === "object" && !Array.isArray(seal) &&
        ["map.md", "map.html", "map.pdf", "map.png"].every((f) => typeof seal[f] === "string");
      if (!shaped) p.push(label + ": map.seal is not a seal made by \"cli.js print\". Print again.");
      else {
        for (const f of ["map.md", "map.html", "map.pdf", "map.png"]) {
          const full = path.join(folder, f);
          if (kind(full) !== "file") p.push(label + ": " + f + " was sealed but is " + (kind(full) === null ? "missing" : "not a file") + ".");
          else {
            let fingerprint = null;
            try { fingerprint = sha(full); } catch (e) { p.push(label + ": " + f + " cannot be read (" + (e.code || e.message) + ")."); continue; }
            if (seal[f] !== fingerprint) p.push(label + ": " + f + " is not the file that was sealed with these prints. Print again.");
          }
        }
      }
    }
  }
  return p;
}

function check(args) {
  if (args.length !== 1) return usage("check takes exactly one text copy.");
  const file = args[0];
  if (!isFile(file)) { out(["No text copy at " + file + "."]); return 1; }
  const problems = model.read(fs.readFileSync(file, "utf8")).problems;
  out(problems.length ? problems : ["Reads without a problem."]);
  return problems.length ? 1 : 0;
}

function browser(given) {
  if (given) return isFile(given) ? given : null;
  return BROWSERS.find(isFile) || null;
}
function run(b, args) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-print-"));
  try {
    return spawnSync(b, ["--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", "--virtual-time-budget=10000",
      "--user-data-dir=" + profile].concat(args), { encoding: "utf8", timeout: 120000 });
  } finally { fs.rmSync(profile, { recursive: true, force: true }); }
}
async function print(args) {
  if (args.length < 1 || args.length > 2) return usage("print takes a map folder and, if needed, a browser's path.");
  const folder = path.resolve(args[0]);
  if (!isDir(folder)) { out(["No map folder at " + args[0] + "."]); return 1; }
  for (const part of ["map.md", "map.html"].concat(PAGE_FILES))
    if (!isFile(path.join(folder, part))) { out(["Not a complete map folder: " + part + " is missing."]); return 1; }
  const md = fs.readFileSync(path.join(folder, "map.md"), "utf8");
  const html = fs.readFileSync(path.join(folder, "map.html"), "utf8");
  const carried = embedded(html);
  if (carried === null || lf(carried) !== lf(md)) { out(["map.html does not carry exactly map.md. Paste it again first."]); return 1; }
  const handProblems = handPageProblems(html, md, (file) => isFile(path.join(folder, file)));
  if (handProblems.length) { out(handProblems.map((problem) => "Not a complete map folder: " + problem)); return 1; }
  const b = browser(args[1]);
  if (!b) { out([args[1] ? "No browser at " + args[1] + "." : "No Chrome or Edge found. Give its path as the last argument."]); return 1; }
  const url = "file://" + (folder.startsWith("/") ? "" : "/") + path.join(folder, "map.html").split(path.sep).join("/").split("/").map(encodeURIComponent).join("/").replace(/^\/?([A-Za-z])%3A/, "/$1:");
  const drawn = run(b, ["--dump-dom", url]);
  const dom = drawn.status === 0 ? drawn.stdout || "" : "";
  const state = (/data-decisionflow="(\w+)"/.exec(dom) || [])[1];
  if (state !== "ready") { out(["The page did not draw (" + (state || "no answer") + "). Open it in a browser to see why."]); return 1; }
  const size = (/data-size="(\d+)x(\d+)"/.exec(dom) || []).slice(1).map(Number);
  if (size.length !== 2 || size.some((n) => !Number.isSafeInteger(n) || n <= 0)) { out(["The page gave no usable map size. Nothing was printed."]); return 1; }
  const clear = () => { for (const f of ["map.seal", "map.pdf", "map.png"]) fs.rmSync(path.join(folder, f), { force: true }); };
  clear();
  try {
    const pdf = run(b, ["--no-pdf-header-footer", "--print-to-pdf=" + path.join(folder, "map.pdf"), url]);
    if (pdf.status !== 0 || !isFile(path.join(folder, "map.pdf"))) throw new Error("The browser did not write the PDF.");
    const png = await capture(b, url, size);
    fs.writeFileSync(path.join(folder, "map.png"), png);
    const seal = {};
    for (const f of ["map.md", "map.html", "map.pdf", "map.png"]) seal[f] = sha(path.join(folder, f));
    fs.writeFileSync(path.join(folder, "map.seal"), JSON.stringify(seal, null, 2) + "\n");
  } catch (e) {
    clear();
    out(["Could not print the complete map: " + e.message + " Nothing was sealed."]);
    return 1;
  }
  out(["Printed and sealed: map.pdf, map.png (" + size.map((n) => n * 2).join(" x ") + " px)."]);
  return 0;
}

function share(args) {
  if (args.length !== 3) return usage("share takes the owner's map.md, private-words.md and the new shared map.md.");
  const [owner, words, target] = args;
  if (!isFile(owner)) { out(["No owner's text copy at " + owner + "."]); return 1; }
  if (!isFile(words)) { out(["No private list at " + words + ". Create it (it may be empty) before sharing."]); return 1; }
  if (fs.existsSync(target)) { out(["Something is already at " + target + ". The new shared copy goes into a new work folder; nothing was written."]); return 1; }
  const r = model.share(fs.readFileSync(owner, "utf8"), model.readPrivate(fs.readFileSync(words, "utf8")));
  out(["Private cards left out: " + (r.removed.join(", ") || "none")]);
  if (r.text === null) { out(r.problems.concat(["Nothing was written."])); return 1; }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, r.text, { flag: "wx" });
  out(["Written: " + target]);
  return 0;
}

function sharedCheck(args) {
  if (args.length !== 1) return usage("shared-check takes exactly the decision-maps folder.");
  const dir = args[0];
  if (!isDir(dir)) { out(["No folder at " + dir + "."]); return 1; }
  const shared = path.join(dir, "shared");
  const sk = kind(shared);
  if (sk === "unreadable") { out([shared + " cannot be looked at (no permission?). Nothing may be published until it can."]); return 1; }
  if (sk === null) { out(["No shared/ folder in " + dir + ": nothing is shared."]); return 0; }
  if (sk !== "folder") { out([shared + " should be a folder, not a " + sk + ". Nothing in it may be published."]); return 1; }
  const wordsFile = path.join(dir, "private-words.md");
  let folders;
  try { folders = fs.readdirSync(shared); }
  catch (e) { out([shared + " cannot be read (" + (e.code || e.message) + "). Nothing in it may be published until it can."]); return 1; }
  if (folders.length && !isFile(wordsFile)) {
    out(["No private list at " + wordsFile + ". Nothing in shared/ may be published until it exists (it may be empty)."]);
    return 1;
  }
  let list = { words: [], cards: [] };
  if (isFile(wordsFile)) {
    try { list = model.readPrivate(fs.readFileSync(wordsFile, "utf8")); }
    catch (e) { out(["The private list at " + wordsFile + " cannot be read (" + (e.code || e.message) + "). Nothing in shared/ may be published until it can."]); return 1; }
  }
  const problems = [], withdraw = [];
  let maps = 0, sealed = 0;
  // The one listing read above decides everything: what needs the private list, and which maps are checked.
  for (const name of folders.slice().sort()) {
    const folder = path.join(shared, name);
    const k = kind(folder);
    if (k === "link") { problems.push("shared/" + name + ": a link, not a map folder. A shared map is a real folder inside shared/."); withdraw.push("shared/" + name); continue; }
    if (k === null || k === "unreadable") { problems.push("shared/" + name + ": " + (k ? "cannot be looked at" : "disappeared while it was being checked") + ". Check again."); withdraw.push("shared/" + name); continue; }
    if (k !== "folder") { problems.push("shared/" + name + ": a loose " + k + "; shared/ holds only map folders. Move it out."); continue; }
    maps++;
    let p;
    try {
      p = setProblems(folder, "shared/" + name);
      if (kind(path.join(folder, "map.md")) === "file") p.push(...model.checkShared(fs.readFileSync(path.join(folder, "map.md"), "utf8"), list, "shared/" + name + "/map.md"));
    } catch (e) {
      p = ["shared/" + name + ": could not be checked (" + (e.code || e.message) + ")."];
    }
    if (p.length) { problems.push(...p); withdraw.push("shared/" + name); }
    else if (kind(path.join(folder, "map.seal")) === "file") sealed++;
  }
  if (!problems.length) {
    out([maps + " shared map(s) read and checked: each is complete and holds no private card or word. " +
      sealed + " with prints that match their seal, " + (maps - sealed) + " without prints."]);
    return 0;
  }
  out(problems.concat(withdraw.length ? ["Withdraw (rename into previous/) before anything in shared/ is published: " + withdraw.join(", ") + "."] : []));
  return 1;
}

function usage(why) { out([why].concat(USAGE)); return 2; }

const [cmd, ...args] = process.argv.slice(2);
Promise.resolve().then(() => cmd === "check" ? check(args) : cmd === "print" ? print(args) : cmd === "share" ? share(args)
  : cmd === "shared-check" ? sharedCheck(args) : usage(cmd ? "Unknown command: " + cmd + "." : "No command given."))
  .then((code) => { process.exitCode = code; }, (e) => { out(["Could not complete the command: " + e.message]); process.exitCode = 1; });
