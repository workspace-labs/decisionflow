#!/usr/bin/env node
/* decisionflow's checks for agents with Node (SKILL.md, steps 4, 6 and 8). Nothing here is needed to view or
   print a map. Private words are never typed into a command: they are read from private-words.md, so no
   shell can change them.

     node cli.js check <map.md>
         Reads one text copy. Prints its problems; exits 1 if there are any.
     node cli.js share <owner map.md> <private-words.md> <new shared map.md>
         Makes the shared copy. Writes the new file only if it passes every check; exits 1 otherwise.
     node cli.js shared-check <decision-maps folder>
         Checks every map in <folder>/shared/ against <folder>/private-words.md with this file's own reader.
         Exits 1, naming each map and line, if any shared map holds a private card or word, does not read,
         or is not a complete set (map.md, map.html and its decisionflow/ folder). Exits 0 only when every
         shared map was read and passed. */
"use strict";
const fs = require("fs");
const path = require("path");
const model = require("./model.js");

function out(lines) { if (lines.length) console.log(lines.join("\n")); }
function privateList(file) {
  return fs.existsSync(file) ? model.readPrivate(fs.readFileSync(file, "utf8")) : { words: [], cards: [] };
}

function check(file) {
  if (!file || !fs.existsSync(file)) { out(["No text copy at " + file + "."]); return 1; }
  const problems = model.read(fs.readFileSync(file, "utf8")).problems;
  out(problems.length ? problems : ["Reads without a problem."]);
  return problems.length ? 1 : 0;
}

function share(owner, words, target) {
  if (!owner || !fs.existsSync(owner)) { out(["No owner's text copy at " + owner + "."]); return 1; }
  if (!target) { out(["Name the new shared map.md to write."]); return 1; }
  const r = model.share(fs.readFileSync(owner, "utf8"), privateList(words));
  out(["Private cards left out: " + (r.removed.join(", ") || "none")]);
  if (r.text === null) { out(r.problems.concat(["Nothing was written."])); return 1; }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, r.text);
  out(["Written: " + target]);
  return 0;
}

function sharedCheck(dir) {
  const shared = path.join(dir || ".", "shared");
  if (!fs.existsSync(shared)) { out(["No shared/ folder: nothing is shared."]); return 0; }
  const list = privateList(path.join(dir || ".", "private-words.md"));
  const problems = [];
  let maps = 0;
  for (const name of fs.readdirSync(shared).sort()) {
    const folder = path.join(shared, name);
    if (!fs.statSync(folder).isDirectory()) { problems.push("shared/" + name + ": a loose file; shared/ holds only map folders."); continue; }
    maps++;
    const where = "shared/" + name + "/map.md";
    for (const part of ["map.md", "map.html", "decisionflow/model.js", "decisionflow/render.js"])
      if (!fs.existsSync(path.join(folder, part))) problems.push("shared/" + name + ": not a complete set, " + part + " is missing.");
    if (fs.existsSync(path.join(folder, "map.md"))) problems.push(...model.checkShared(fs.readFileSync(path.join(folder, "map.md"), "utf8"), list, where));
  }
  out(problems.length ? problems.concat(["Withdraw each map named above before anything in shared/ is published."])
    : [maps + " shared map(s) read and checked: none holds a private card or word."]);
  return problems.length ? 1 : 0;
}

const [cmd, ...args] = process.argv.slice(2);
const code = cmd === "check" ? check(args[0])
  : cmd === "share" ? share(args[0], args[1], args[2])
  : cmd === "shared-check" ? sharedCheck(args[0])
  : (out(["Use: check <map.md> | share <owner map.md> <private-words.md> <new map.md> | shared-check <decision-maps folder>"]), 2);
process.exitCode = code;
