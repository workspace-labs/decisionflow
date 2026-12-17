const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { TEMPLATE, example, embed } = require("./support/page.js");
const pixels = require("./support/png.js");

test("the shipped print command seals only a successful, full-sized DevTools capture (simulated browser)", async (t) => {
  for (const mode of ["ok", "pdf-error", "viewport", "footer", "protocol-error", "closed", "size", "truncated"]) {
    await t.test(mode, () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "decisionflow-capture-test-"));
      try {
        fs.cpSync(TEMPLATE, path.join(dir, "map"), { recursive: true });
        const folder = path.join(dir, "map"), text = example("cedar-clinic-prd.md");
        fs.writeFileSync(path.join(folder, "map.md"), text);
        const html = path.join(folder, "map.html");
        fs.writeFileSync(html, embed(fs.readFileSync(html, "utf8"), text));
        for (const name of ["map.pdf", "map.png", "map.seal"]) fs.writeFileSync(path.join(folder, name), "stale");
        const r = spawnSync(process.execPath, ["--require", path.join(__dirname, "support/capture-browser.js"),
          path.join(TEMPLATE, "decisionflow/cli.js"), "print", folder, process.execPath],
        { encoding: "utf8", timeout: 30000, env: { ...process.env, DECISIONFLOW_CAPTURE_CASE: mode } });
        assert.equal(r.status, mode === "ok" ? 0 : 1, r.stdout + r.stderr);
        if (mode === "ok") {
          assert.match(r.stdout, /Printed and sealed/);
          assert.ok(fs.existsSync(path.join(folder, "map.seal")));
          const png = pixels(fs.readFileSync(path.join(folder, "map.png")));
          assert.deepEqual([png.width, png.height], [1280, 960]);
        } else {
          assert.match(r.stdout, /Nothing was sealed/);
          assert.doesNotMatch(r.stdout, /Printed and sealed/);
          for (const name of ["map.pdf", "map.png", "map.seal"])
            assert.ok(!fs.existsSync(path.join(folder, name)), mode + ": left a partial or stale " + name);
        }
      } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    });
  }
});
