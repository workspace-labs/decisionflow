// The agents' command tool, run exactly as SKILL.md writes it, in a throwaway project.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { example, TEMPLATE } = require("./support/page.js");

const CLI = path.join(TEMPLATE, "decisionflow/cli.js");
function project() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-cli-"));
  const put = (folder, text, full = true) => {
    fs.mkdirSync(path.join(dir, folder), { recursive: true });
    if (full) { fs.cpSync(path.join(TEMPLATE, "decisionflow"), path.join(dir, folder, "decisionflow"), { recursive: true }); fs.copyFileSync(path.join(TEMPLATE, "map.html"), path.join(dir, folder, "map.html")); }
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
