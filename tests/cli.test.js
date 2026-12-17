// The agents' command tool, run exactly as SKILL.md writes it, in a throwaway project.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { example, embed, TEMPLATE } = require("./support/page.js");

const CLI = path.join(TEMPLATE, "decisionflow/cli.js");
function project() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-cli-"));
  const put = (folder, text, full = true) => {
    fs.mkdirSync(path.join(dir, folder), { recursive: true });
    if (full) {
      fs.cpSync(path.join(TEMPLATE, "decisionflow"), path.join(dir, folder, "decisionflow"), { recursive: true });
      const html = embed(fs.readFileSync(path.join(TEMPLATE, "map.html"), "utf8"), text);
      fs.writeFileSync(path.join(dir, folder, "map.html"), html);
    }
    fs.writeFileSync(path.join(dir, folder, "map.md"), text);
  };
  const run = (...args) => { const r = spawnSync(process.execPath, [CLI, ...args], { cwd: dir, encoding: "utf8" }); return { code: r.status, out: r.stdout + r.stderr }; };
  return { dir, put, run, write: (f, t) => fs.writeFileSync(path.join(dir, f), t), exists: (f) => fs.existsSync(path.join(dir, f)), done: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

test("check: a good map passes; a bad one names its line and fails", () => {
  const p = project();
  try {
    p.put("work/overview-1", example("cedar-clinic-overview.md"));
    assert.equal(p.run("check", "work/overview-1/map.md").code, 0);
    p.put("work/overview-2", example("cedar-clinic-overview.md") + "\nstray line\n");
    const r = p.run("check", "work/overview-2/map.md");
    assert.equal(r.code, 1);
    assert.match(r.out, /Line \d+: a link is written/);
  } finally { p.done(); }
});

test("share: words come from the file unchanged ($ and apostrophes included); a listed word or card writes nothing", () => {
  const p = project();
  try {
    const owner = example("cedar-clinic-overview.md").replace("- by: The clinic manager", "- by: $CEDAR_PRIVATE and the clinic manager");
    p.put("maps/overview", owner);
    // No private list at the path given: nothing is written (a mistyped list never means "nothing is private").
    let r0 = p.run("share", "maps/overview/map.md", "private-word.md", "work/shared-overview-0/map.md");
    assert.equal(r0.code, 1); assert.match(r0.out, /No private list at private-word\.md/); assert.ok(!p.exists("work/shared-overview-0/map.md"));
    p.write("private-words.md", "# Private words\n- $CEDAR_PRIVATE\n");
    let r = p.run("share", "maps/overview/map.md", "private-words.md", "work/shared-overview-1/map.md");
    assert.equal(r.code, 1); assert.match(r.out, /line 4: it still holds the private words "\$CEDAR_PRIVATE"/); assert.ok(!p.exists("work/shared-overview-1/map.md"));
    p.write("private-words.md", "- clinic's own server\n");
    r = p.run("share", "maps/overview/map.md", "private-words.md", "work/shared-overview-2/map.md");
    assert.equal(r.code, 1); assert.match(r.out, /the private words "clinic's own server"/); assert.ok(!p.exists("work/shared-overview-2/map.md"));
    p.write("private-words.md", "- card: server\n");
    r = p.run("share", "maps/overview/map.md", "private-words.md", "work/shared-overview-3/map.md");
    assert.equal(r.code, 1); assert.match(r.out, /the card "server" is marked private/);
    p.put("maps/overview", example("cedar-clinic-overview.md"));
    p.write("private-words.md", "- card: keys\n- Server keys are given\n");
    r = p.run("share", "maps/overview/map.md", "private-words.md", "work/shared-overview-4/map.md");
    assert.equal(r.code, 0, r.out);
    assert.equal(fs.readFileSync(path.join(p.dir, "work/shared-overview-4/map.md"), "utf8"), example("cedar-clinic-overview-shared.md"));
  } finally { p.done(); }
});

test("shared-check: reads every shared map with its own reader; an incomplete, reworded or listed map fails; a clean set passes", () => {
  const p = project();
  try {
    assert.equal(p.run("shared-check", ".").code, 0);                                 // no shared/ yet
    p.put("shared/overview", example("cedar-clinic-overview-shared.md"));
    p.put("shared/prd", example("cedar-clinic-prd.md"));
    p.write("private-words.md", "- card: keys\n");
    assert.equal(p.run("shared-check", ".").code, 0);
    // The same decision, reworded, in another shared map: its id is on the list.
    p.put("shared/it", example("cedar-clinic-overview-shared.md").replace("It runs on the clinic's own server, in the country", "Host the booking site on hospital hardware"));
    p.write("private-words.md", "- card: server\n- clinic's own server\n");
    let r = p.run("shared-check", ".");
    assert.equal(r.code, 1);
    assert.match(r.out, /shared\/it\/map\.md, line \d+: the card "server" is marked private/);
    assert.match(r.out, /shared\/overview\/map\.md, line \d+: the card "server"/);
    assert.ok(!/shared\/prd/.test(r.out), "the unrelated map was named");
    // A shared folder with no page files cannot pass, even if nothing else in shared/ has a reader.
    fs.rmSync(path.join(p.dir, "shared"), { recursive: true });
    p.put("shared/it", example("cedar-clinic-overview-shared.md"), false);
    p.write("private-words.md", "");
    r = p.run("shared-check", ".");
    assert.equal(r.code, 1); assert.match(r.out, /shared\/it: not a complete set/);
  } finally { p.done(); }
});

test("arguments: a missing, extra or mistyped argument stops with a plain reason and checks nothing", () => {
  const p = project();
  try {
    p.put("shared/prd", example("cedar-clinic-prd.md"));
    for (const args of [[], ["nonsense"], ["check"], ["check", "a", "b"], ["shared-check"], ["share", "a", "b"], ["print"]]) {
      const r = p.run(...args);
      assert.equal(r.code, 2, args.join(" ") + ": " + r.out);
      assert.match(r.out, /Use one of:/);
    }
    const typo = p.run("shared-check", "./typo");
    assert.equal(typo.code, 1); assert.match(typo.out, /No folder at \.\/typo/);
    const missing = p.run("check", "nothing.md");
    assert.equal(missing.code, 1); assert.match(missing.out, /No text copy at nothing\.md/);
  } finally { p.done(); }
});

test("share never writes over an existing file, the owner's own map included", () => {
  const p = project();
  try {
    p.put("maps/overview", example("cedar-clinic-overview.md"));
    p.write("private-words.md", "");
    const before = fs.readFileSync(path.join(p.dir, "maps/overview/map.md"));
    const r = p.run("share", "maps/overview/map.md", "private-words.md", "maps/overview/map.md");
    assert.equal(r.code, 1); assert.match(r.out, /Something is already at/);
    assert.ok(fs.readFileSync(path.join(p.dir, "maps/overview/map.md")).equals(before), "the owner's map changed");
  } finally { p.done(); }
});

test("an id such as constructor is an ordinary card, not a private one", () => {
  const p = project();
  try {
    const text = example("cedar-clinic-overview-shared.md").replace(/\bgoal\b/g, "constructor");
    p.put("shared/overview", text);
    p.write("private-words.md", "");
    assert.equal(p.run("shared-check", ".").code, 0);
    p.write("private-words.md", "- card: constructor\n");
    assert.match(p.run("shared-check", ".").out, /the card "constructor" is marked private/);
  } finally { p.done(); }
});

test("a complete set: every page file is a file, and the page carries exactly map.md", () => {
  const p = project();
  try {
    p.write("private-words.md", "");
    p.put("shared/prd", example("cedar-clinic-prd.md"));
    assert.equal(p.run("shared-check", ".").code, 0);
    fs.rmSync(path.join(p.dir, "shared/prd/decisionflow/layout.js"));
    let r = p.run("shared-check", ".");
    assert.equal(r.code, 1); assert.match(r.out, /layout\.js is missing/);
    p.put("shared/prd", example("cedar-clinic-prd.md"));
    fs.rmSync(path.join(p.dir, "shared/prd/map.html")); fs.mkdirSync(path.join(p.dir, "shared/prd/map.html"));
    r = p.run("shared-check", ".");
    assert.equal(r.code, 1); assert.match(r.out, /map\.html should be a file, not a folder/);
    fs.rmSync(path.join(p.dir, "shared/prd"), { recursive: true });
    // A clean map.md beside a page that still carries the old text (with the private card) fails.
    p.put("shared/overview", example("cedar-clinic-overview.md"));
    fs.writeFileSync(path.join(p.dir, "shared/overview/map.md"), example("cedar-clinic-overview-shared.md"));
    r = p.run("shared-check", ".");
    assert.equal(r.code, 1); assert.match(r.out, /map\.html carries a different text from map\.md/);
  } finally { p.done(); }
});

test("print and shared-check ignore only line-ending differences between the page and map.md", () => {
  const p = project();
  try {
    p.write("private-words.md", "");
    const text = example("cedar-clinic-overview-shared.md");
    p.put("shared/map", text);
    const page = fs.readFileSync(path.join(p.dir, "shared/map/map.html"), "utf8").replace(/\r\n?/g, "\n");
    for (const [pageEnd, textEnd] of [["\n", "\r\n"], ["\r\n", "\n"], ["\r", "\n"], ["\n", "\r"]]) {
      p.write("shared/map/map.html", page.replace(/\n/g, pageEnd));
      p.write("shared/map/map.md", text.replace(/\n/g, textEnd));
      let r = p.run("shared-check", ".");
      assert.equal(r.code, 0, r.out);
      r = p.run("print", "shared/map", "missing-browser");
      assert.equal(r.code, 1, r.out);
      assert.match(r.out, /No browser at missing-browser/, "print rejected identical logical text before browser selection");
      // Every other difference still fails, even when the two files also use different line endings.
      for (const changed of [text.replace("Cedar Clinic", "Birch Clinic"), text.replace("- date:", "- date: "),
        text.replace("\n\n", "\n"), text + "\n", text.replace(/\n$/, ""), "\uFEFF" + text]) {
        assert.notEqual(changed, text, "the negative fixture must actually differ");
        p.write("shared/map/map.md", changed.replace(/\n/g, textEnd));
        r = p.run("shared-check", ".");
        assert.equal(r.code, 1, r.out); assert.match(r.out, /carries a different text/);
        r = p.run("print", "shared/map", "missing-browser");
        assert.equal(r.code, 1, r.out); assert.match(r.out, /does not carry exactly map\.md/);
      }
    }
  } finally { p.done(); }
});

test("share writes LF for LF, CRLF and CR inputs; seals still fingerprint raw bytes", () => {
  const p = project();
  try {
    p.write("private-words.md", "");
    const owner = example("cedar-clinic-overview.md"), shared = example("cedar-clinic-overview-shared.md");
    for (const [name, end] of [["lf", "\n"], ["crlf", "\r\n"], ["cr", "\r"]]) {
      p.put("maps/owner", owner.replace(/\n/g, end));
      const r = p.run("share", "maps/owner/map.md", "private-words.md", "work/" + name + "/map.md");
      assert.equal(r.code, 0, r.out);
      assert.equal(fs.readFileSync(path.join(p.dir, "work", name, "map.md"), "utf8"), shared);
    }
    p.put("shared/map", shared);
    p.write("shared/map/map.pdf", "synthetic pdf");
    p.write("shared/map/map.png", "synthetic png");
    const seal = {};
    for (const name of ["map.md", "map.html", "map.pdf", "map.png"])
      seal[name] = require("node:crypto").createHash("sha256").update(fs.readFileSync(path.join(p.dir, "shared/map", name))).digest("hex");
    p.write("shared/map/map.seal", JSON.stringify(seal));
    assert.equal(p.run("shared-check", ".").code, 0);
    p.write("shared/map/map.md", shared.replace(/\n/g, "\r\n"));
    const r = p.run("shared-check", ".");
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /map\.md is not the file that was sealed/);
    assert.doesNotMatch(r.out, /carries a different text/);
  } finally { p.done(); }
});

test("prints in shared/ must match their seal: unsealed or stale prints fail", () => {
  const p = project();
  try {
    p.write("private-words.md", "");
    p.put("shared/prd", example("cedar-clinic-prd.md"));
    fs.writeFileSync(path.join(p.dir, "shared/prd/map.png"), "not a real picture");
    let r = p.run("shared-check", ".");
    assert.equal(r.code, 1); assert.match(r.out, /map\.png not sealed/);
    // A seal made for other files does not cover these.
    fs.writeFileSync(path.join(p.dir, "shared/prd/map.seal"), JSON.stringify({ "map.md": "0", "map.html": "0", "map.png": "0" }));
    r = p.run("shared-check", ".");
    assert.equal(r.code, 1); assert.match(r.out, /map\.seal is not a seal made by "cli\.js print"/);
    fs.writeFileSync(path.join(p.dir, "shared/prd/map.pdf"), "x");
    fs.writeFileSync(path.join(p.dir, "shared/prd/map.seal"), JSON.stringify({ "map.md": "0", "map.html": "0", "map.pdf": "0", "map.png": "0" }));
    r = p.run("shared-check", ".");
    assert.equal(r.code, 1); assert.match(r.out, /is not the file that was sealed/);
  } finally { p.done(); }
});

test("round 9: a shared folder holds only what the check accounts for; a missing list blocks; a broken seal or print is named, not a crash", () => {
  const p = project();
  try {
    p.write("private-words.md", "");
    p.put("shared/prd", example("cedar-clinic-prd.md"));
    p.put("shared/overview", example("cedar-clinic-overview-shared.md"));
    assert.equal(p.run("shared-check", ".").code, 0);
    // An old export under another name, or any stray file, keeps the folder from passing.
    for (const stray of ["map-old.pdf", "map-old.png", "notes.txt", "decisionflow/extra.js"]) {
      fs.writeFileSync(path.join(p.dir, "shared/prd", stray), "x");
      const r = p.run("shared-check", ".");
      assert.equal(r.code, 1, stray); assert.match(r.out, new RegExp("shared/prd: " + stray.replace(/[.]/g, "\\.") + " does not belong"));
      fs.rmSync(path.join(p.dir, "shared/prd", stray));
    }
    fs.writeFileSync(path.join(p.dir, "shared/prd/.DS_Store"), "x");
    assert.match(p.run("shared-check", ".").out, /\.DS_Store is a hidden file the computer added/);
    fs.rmSync(path.join(p.dir, "shared/prd/.DS_Store"));
    // No private list, or a folder in its place: nothing may be published.
    fs.rmSync(path.join(p.dir, "private-words.md"));
    let r = p.run("shared-check", ".");
    assert.equal(r.code, 1); assert.match(r.out, /No private list at/);
    fs.mkdirSync(path.join(p.dir, "private-words.md"));
    assert.equal(p.run("shared-check", ".").code, 1);
    fs.rmSync(path.join(p.dir, "private-words.md"), { recursive: true }); p.write("private-words.md", "");
    // A seal that is valid JSON but not a seal, and a print that is a folder: each named, and the other map still checked.
    fs.writeFileSync(path.join(p.dir, "shared/prd/map.seal"), "null");
    fs.mkdirSync(path.join(p.dir, "shared/prd/map.pdf"));
    fs.writeFileSync(path.join(p.dir, "shared/overview/map.md"), example("cedar-clinic-overview.md"));
    r = p.run("shared-check", ".");
    assert.equal(r.code, 1);
    assert.match(r.out, /shared\/prd: map\.pdf should be a file, not a folder/);
    assert.match(r.out, /shared\/prd: map\.seal is not a seal made by "cli\.js print"/);
    assert.match(r.out, /shared\/overview: map\.html carries a different text/);
    assert.ok(!/TypeError|EISDIR|at Object/.test(r.out), r.out);
  } finally { p.done(); }
});

function link(t, target, at, type) {
  try { fs.symlinkSync(target, at, type); return true; }
  catch (e) {
    if (!["EPERM", "EACCES", "ENOSYS", "ENOTSUP"].includes(e.code)) throw e;
    t.skip("link assertions only: this system refused symlink creation (" + e.code + ")");
    return false;
  }
}

test("round 10: every entry is judged by what it really is; links, a file named shared and an unreadable list are named plainly", async (t) => {
  const p = project();
  try {
    p.write("private-words.md", "");
    p.put("shared/overview", example("cedar-clinic-overview-shared.md"));
    let r = p.run("shared-check", ".");
    assert.equal(r.code, 0); assert.match(r.out, /0 with prints that match their seal, 1 without prints/); assert.ok(!/sealed set/.test(r.out));
    const fail = (pattern) => { const x = p.run("shared-check", "."); assert.equal(x.code, 1, x.out); assert.match(x.out, pattern); assert.ok(!/Error|at Object|at Module/.test(x.out), x.out); };
    const f = (rel) => path.join(p.dir, "shared/overview", rel);
    // Allowed names holding the wrong kind of entry.
    fs.rmSync(f("decisionflow/cli.js")); fs.mkdirSync(f("decisionflow/cli.js"));
    fail(/decisionflow\/cli\.js should be a file, not a folder/);
    fs.rmSync(f("decisionflow/cli.js"), { recursive: true }); fs.copyFileSync(path.join(TEMPLATE, "decisionflow/cli.js"), f("decisionflow/cli.js"));
    fs.rmSync(f("decisionflow/fonts/OFL-PlusJakartaSans.txt")); fs.mkdirSync(f("decisionflow/fonts/OFL-PlusJakartaSans.txt"));
    fail(/OFL-PlusJakartaSans\.txt should be a file, not a folder/);
    fs.rmSync(f("decisionflow/fonts/OFL-PlusJakartaSans.txt"), { recursive: true }); fs.copyFileSync(path.join(TEMPLATE, "decisionflow/fonts/OFL-PlusJakartaSans.txt"), f("decisionflow/fonts/OFL-PlusJakartaSans.txt"));
    assert.equal(p.run("shared-check", ".").code, 0);
    // Broken links at the print and seal names count as there, and are refused.
    await t.test("broken links at the print and seal names", (t) => {
      for (const name of ["map.pdf", "map.png", "map.seal"]) {
        if (!link(t, path.join(p.dir, "nowhere-" + name), f(name), "file")) return;
        fail(new RegExp(name.replace(".", "\\.") + " is a link"));
        fs.rmSync(f(name));
      }
    });
    // A seal that is a folder is named.
    fs.mkdirSync(f("map.seal"));
    fail(/map\.seal should be a file, not a folder/);
    fs.rmSync(f("map.seal"), { recursive: true });
    // A file where the shared folder should be.
    fs.renameSync(path.join(p.dir, "shared"), path.join(p.dir, "shared-away"));
    p.write("shared", "x");
    fail(/should be a folder, not a file/);
    fs.rmSync(path.join(p.dir, "shared")); fs.renameSync(path.join(p.dir, "shared-away"), path.join(p.dir, "shared"));
    // A private list that cannot be read.
    if (process.platform !== "win32" && process.getuid && process.getuid() !== 0) {
      fs.chmodSync(path.join(p.dir, "private-words.md"), 0o000);
      try { fail(/cannot be read \(EACCES\)/); } finally { fs.chmodSync(path.join(p.dir, "private-words.md"), 0o644); }
    }
    assert.equal(p.run("shared-check", ".").code, 0);
  } finally { p.done(); }
});

test("round 11: a linked map folder or map.md is refused without reading its target; an unreadable print or shared folder is named", async (t) => {
  const p = project();
  try {
    p.write("private-words.md", "- card: server\n");
    p.put("shared/prd", example("cedar-clinic-prd.md"));
    p.put("elsewhere/overview", example("cedar-clinic-overview-shared.md"));
    await t.test("a linked map folder is refused without reading its target", (t) => {
      const at = path.join(p.dir, "shared/overview");
      if (!link(t, path.join(p.dir, "elsewhere/overview"), at, "dir")) return;
      try {
        const r = p.run("shared-check", ".");
        assert.equal(r.code, 1); assert.match(r.out, /shared\/overview: a link, not a map folder/);
        assert.ok(!/the card "server"/.test(r.out), "the link's target was read: " + r.out);
      } finally { fs.rmSync(at); }
    });
    // map.md as a link: refused, and the target's private card is not reported as if it were the shared text.
    await t.test("a linked map.md is refused without reading its target", (t) => {
      const at = path.join(p.dir, "shared/prd/map.md"), original = fs.readFileSync(at);
      fs.rmSync(at);
      try {
        if (!link(t, path.join(p.dir, "elsewhere/overview/map.md"), at, "file")) return;
        const r = p.run("shared-check", ".");
        assert.equal(r.code, 1); assert.match(r.out, /shared\/prd: map\.md is a link/); assert.ok(!/the card "server"/.test(r.out), r.out);
      } finally { fs.rmSync(at, { force: true }); fs.writeFileSync(at, original); }
    });
    assert.equal(p.run("shared-check", ".").code, 0);
    fs.rmSync(path.join(p.dir, "shared/prd"), { recursive: true });
    if (process.platform !== "win32" && process.getuid && process.getuid() !== 0) {
      // An unreadable print is named, and the map's other problems are still named.
      p.put("shared/prd", example("cedar-clinic-prd.md"));
      p.write("private-words.md", "");
      fs.writeFileSync(path.join(p.dir, "shared/prd/map.pdf"), "x"); fs.writeFileSync(path.join(p.dir, "shared/prd/map.png"), "y");
      fs.writeFileSync(path.join(p.dir, "shared/prd/map.seal"), JSON.stringify({ "map.md": "0", "map.html": "0", "map.pdf": "0", "map.png": "0" }));
      fs.writeFileSync(path.join(p.dir, "shared/prd/map-old.pdf"), "old");
      fs.chmodSync(path.join(p.dir, "shared/prd/map.pdf"), 0o000);
      try {
        const r = p.run("shared-check", ".");
        assert.equal(r.code, 1);
        assert.match(r.out, /map\.pdf cannot be read \(EACCES\)/); assert.match(r.out, /map-old\.pdf does not belong/);
      } finally { fs.chmodSync(path.join(p.dir, "shared/prd/map.pdf"), 0o644); }
      fs.chmodSync(path.join(p.dir, "shared"), 0o000);
      try {
        const r = p.run("shared-check", ".");
        assert.equal(r.code, 1); assert.match(r.out, /cannot be read \(EACCES\)\. Nothing in it may be published/); assert.ok(!/at Object|scandir.*\n\s+at /.test(r.out), r.out);
      } finally { fs.chmodSync(path.join(p.dir, "shared"), 0o755); }
    }
  } finally { p.done(); }
});

test("round 12: a shared/ that cannot be looked at is never taken for no shared/", () => {
  if (process.platform === "win32" || !process.getuid || process.getuid() === 0) return;
  const p = project();
  try {
    p.write("private-words.md", "");
    p.put("shared/prd", example("cedar-clinic-prd.md"));
    assert.equal(p.run("shared-check", p.dir).code, 0);
    fs.chmodSync(p.dir, 0o600);                                     // the project can be listed by name but not entered
    try {
      const r = spawnSync(process.execPath, [CLI, "shared-check", p.dir], { encoding: "utf8" });
      assert.equal(r.status, 1, r.stdout + r.stderr);
      assert.match(r.stdout + r.stderr, /cannot be looked at|No folder at/);
      assert.ok(!/nothing is shared/.test(r.stdout), r.stdout);
    } finally { fs.chmodSync(p.dir, 0o755); }
    assert.equal(p.run("shared-check", p.dir).code, 0);
  } finally { p.done(); }
});

test("shared-check accepts a new hand map beside a 0.1.0 clean folder", () => {
  const p = project();
  try {
    p.write("private-words.md", "");
    const clean = example("cedar-clinic-overview-shared.md")
      .replace(/^- about: .*$/m, '- about: A card may mention <link rel="stylesheet" href="decisionflow/hand.css"> as text.');
    const hand = clean.replace(/^(# .+)$/m, "$1\n- look: hand");
    p.put("shared/hand", hand);
    p.put("shared/legacy", clean);
    const legacy = path.join(p.dir, "shared/legacy");
    const html = fs.readFileSync(path.join(legacy, "map.html"), "utf8")
      .replace(/^<(?:link|script) [^\r\n]*(?:hand\.css|hand\.js|rough\.js)[^\r\n]*(?:\r\n|\r|\n)/gm, "");
    fs.writeFileSync(path.join(legacy, "map.html"), html);
    const oldPageFiles = ["cli.js", "decisionflow.css", "layout.js", "model.js", "render.js", "fonts"];
    for (const file of fs.readdirSync(path.join(legacy, "decisionflow"))) {
      if (!oldPageFiles.includes(file)) fs.unlinkSync(path.join(legacy, "decisionflow", file));
    }
    const fonts = path.join(legacy, "decisionflow/fonts");
    for (const file of fs.readdirSync(fonts)) {
      if (!file.includes("PlusJakartaSans")) fs.unlinkSync(path.join(fonts, file));
    }
    const accepted = p.run("shared-check", ".");
    assert.equal(accepted.code, 0, accepted.out);
    assert.match(accepted.out, /2 shared map\(s\) read and checked/);
    const legacyPrint = p.run("print", "shared/legacy", "missing-browser");
    assert.match(legacyPrint.out, /No browser at missing-browser/);

    // A look line requires the new page even when it explicitly chooses the clean default.
    const explicit = clean.replace(/^(# .+)$/m, "$1\n- look:\tclean  ");
    p.write("shared/legacy/map.md", explicit);
    p.write("shared/legacy/map.html", html.replace(clean, explicit));
    for (const end of ["\n", "\r\n", "\r"]) {
      p.write("shared/legacy/map.md", explicit.replace(/\n/g, end));
      p.write("shared/legacy/map.html", html.replace(clean, explicit).replace(/\r\n?|\n/g, end));
      const refused = p.run("shared-check", ".");
      assert.equal(refused.code, 1, refused.out);
      assert.match(refused.out, /shared\/legacy: .*map\.html does not reference decisionflow\/hand\.css/);
      assert.doesNotMatch(refused.out, /shared\/hand/);
      assert.match(p.run("print", "shared/legacy", "missing-browser").out, /map\.html does not reference decisionflow\/hand\.css/);
    }
  } finally { p.done(); }
});

test("the new page needs its hand assets for shared-check and print", () => {
  const p = project();
  try {
    p.write("private-words.md", "");
    p.put("shared/current", example("cedar-clinic-overview-shared.md"));
    const font = "decisionflow/fonts/caveat-latin-700-normal.woff2";
    fs.unlinkSync(path.join(p.dir, "shared/current", font));
    for (const args of [["shared-check", "."], ["print", "shared/current", "missing-browser"]]) {
      const r = p.run(...args);
      assert.equal(r.code, 1, r.out);
      assert.ok(r.out.includes(font + " is missing."), r.out);
    }
  } finally { p.done(); }
});
