# decisionflow

![decisionflow: a stack of PRD, TRD and meeting documents in front of a glass board where their decisions are pinned as cards joined by threads. "Your documents, as one map."](media/decisionflow-hero.jpg)

**See every decision your project made, and how each one led to the next.**

An agent skill that draws a project's **decision map**: cards with writing only, one decision each, joined by
lines that say why one decision led to the next. It shows what was decided, what changed (and what it was
before), what you decided **not** to do, what comes later, and what is still open. One map for the whole
project, and one for each document: the meetings, the requirements, the technical choices, the IT rules, the
design, the decision records.

The agent reads your documents and writes each map as a short text file; a ready-made page draws it in any
browser, or refuses it with plain reasons. **Only approved decisions are shown as decided**, every card says
where it is written and when it was approved, and the copy you share is made without the cards you marked
private, then read line by line by the agent and by you before it goes anywhere.

The skill is the folder [`skills/decisionflow/`](skills/decisionflow/): its instructions,
[`SKILL.md`](skills/decisionflow/SKILL.md), and the page that draws a map. **Nothing to install.**

**Version 0.2.1** · [how it was tested](TESTING.md)

---

## What you get

In your project's `docs/decision-maps/`, each of your maps is one folder, `maps/<name>/`:

| File | What it is |
|---|---|
| `map.md` | the map as short, readable text: the master copy any agent can read and update |
| `map.html` | the page that draws it (open it in Chrome, Edge or Safari) |
| `map.pdf` / `map.png` | the map printed: one page the size of the map, or a picture |
| `decisionflow/` | the page's reader, drawing and fonts: each map folder has its own copy |

Next to `maps/`: `shared/<name>/` holds only complete shared copies you approved, made without the cards you
marked private; nothing in `shared/` is published until the shared check passes (SKILL.md, step 4). `work/` holds new versions while they are made and
checked, and `previous/` the versions they replaced: neither is current, neither is shared. A new version
replaces the old one by renaming whole folders, so you never see half of one and half of another.
`private-words.md` is your list of private cards and words: every shared copy, and everything in `shared/`
before it is published, is checked against it by the skill's own command tool (`decisionflow/cli.js`, Node).
The tool also makes a map's PDF and picture and seals them, so a shared folder whose page or prints do not
match its text cannot pass the check.

Every map has the same parts: columns of cards, left to right; a title and a key; and lines with a word or two
on them (`so`, `needs a backend`, `waits for`).

**Clean** suits formal client documents. Leave the look line out or write `- look: clean` under the title.

![Cedar Clinic decisions in the clean look, with four columns of cards joined by labelled lines](media/example-cedar-clinic-overview.png)

**Hand** suits early thinking, workshops and posts. Write `- look: hand` under the title.

![The same Cedar Clinic decisions on dotted notebook paper with pen lines and source tape](media/example-cedar-clinic-overview-hand.png)

| Card | Means |
|---|---|
| **The idea** (dark outline) | where the map starts |
| **Decision** | decided and approved, with its date |
| **Changed** (green edge) | approved, then changed and approved again; every earlier value stays on the card |
| **Not doing** (red edge) | decided not to do |
| **Later** (purple edge) | decided to do later |
| **Still open** (dashed) | not decided yet, or reopened |

A card the documents link to nothing says so ("Not linked: …"), rather than getting an invented line.

## How it works

1. The agent finds your documents and tells you each one's state: **Approved**, with its date, or **Draft**.
2. It lists the decisions in the approved ones, and turns every draft choice, TBD and open question into an
   open card. It never puts a draft on the map as decided.
3. It proposes the maps (the whole project, one per document) and shows you every card and link in plain
   words. Reasons and links your documents do not state are marked as its suggestion. It asks which cards
   are private. **Nothing is drawn until you say yes.**
4. It writes the text copy and opens the page. The page lays the map out itself, then checks what it drew:
   no line through a card, no two lines crossing, no label on top of anything. If something is wrong, it
   lists numbered problems instead of a messy map, and the agent fixes the text.
5. It prints a PDF or a picture with the browser you already have.
6. To share, it makes a **shared copy** without your private cards, in its own folder, and reads every line of
   it for a private fact written anywhere else. Your own copy says **Not for sharing** across its top. You
   look before anything is published.
7. After a new approval or change, ask it to refresh the maps: it shows you what changes and keeps all
   history.

## The text copy

```markdown
# Cedar Clinic: how the decisions connect
- date: 2026-10-10

## The idea (PRD v2)

### goal | start | PRD v2, What it is
Patients book, move and cancel their own visits
- why: Today every booking goes through the front desk by phone.

## What it must do (PRD v2)

### m1 | decision | PRD v2, M1
A patient books a 20-minute visit
- why: Pick a doctor, a day and a free slot.
- when: Approved 8 Oct

## Links
- goal -> m1: book on a phone
```

The whole shape is in [`references/map-format.md`](skills/decisionflow/references/map-format.md).

## Install

By hand, for Claude Code (macOS or Linux, Bash). The copy refuses an existing folder; back up an existing
installation before choosing to replace it:

```bash
skill_root="$HOME/.claude/skills"
skill_target="$skill_root/decisionflow"
if [ -e "$skill_target" ] || [ -L "$skill_target" ]; then
  printf '%s\n' "Already exists: $skill_target. Back it up before updating." >&2
  false
else
  mkdir -p "$skill_root" && cp -R decisionflow/skills/decisionflow "$skill_target"
fi
```

**Claude app (chat and Cowork)**: make the zip, then upload it in **Customize → Skills**.

```bash
cd decisionflow
mkdir -p dist && (cd skills && zip -r -X -FS ../dist/decisionflow.zip decisionflow -x '*.DS_Store')
```

**Codex, GitHub Copilot, Cursor and ChatGPT**: where your tool supports agent skills, install the same
folder. Not tested yet.

## Try it without an agent

Open [`skills/decisionflow/assets/template/map.html`](skills/decisionflow/assets/template/map.html) in a
browser. To see an example, take the text of a file in
[`skills/decisionflow/examples/`](skills/decisionflow/examples/). **Check it before pasting**: with Node,
`node -e "console.log(require('./skills/decisionflow/assets/template/decisionflow/model.js').read(require('fs').readFileSync('<file>','utf8')).problems)"`
must print `[]`; without Node, at least make sure it holds no `<!--` and no `</script` (any letter case),
which the page cannot carry. Then paste it between the two `map` lines in that file, and reload.

## What it will not do

It draws decisions only: screens and user flows belong to frameflow, code to code-diagram, processes to
workflow-project, product descriptions to introflow, and writing the documents to project-docs. It never
changes your project outside `docs/decision-maps/`, installs nothing, and uses no network. English only in
this version.

## Made by

Mohammad and his AI agents at [WorkSpace Labs](https://github.com/workspace-labs). The fonts are Plus Jakarta
Sans, Kalam and Caveat (SIL Open Font License). MIT License.
