# Scope

decisionflow draws a project's **decision map**: every decision the project has made, as a card, joined by
lines that say how one decision led to the next. One map for the whole project, and one for each document
(the meetings, the requirements, the technical choices, any other approved document).

## Where this scope comes from

There is no requirements document for this skill. The owner decided it in conversation on 16 December 2026,
after a decision map was drawn by hand for one of his projects and he said it was the piece missing from his
skills. His decisions, in order:

- The map is **cards with writing only, joined by lines**: "card decision 1, make login…, and the connection",
  "by only writing, not drawing".
- **Every decision connects** with others; the map shows the connection.
- **A map per document**, built "document by document", plus the whole project.
- **A new skill of his own, named decisionflow.** It draws decisions only. Screens stay with frameflow, code
  with code-diagram, processes with workflow-project (see ADR 0004). The grey screen sheet he also liked is a
  later frameflow change, not part of this skill.
- **It grows with the project:** first drawn after the meetings, updated at every approval and every change;
  only approved decisions go on it; what is still open is shown as open.
- Maps may be shared in public (his roadmap repository, LinkedIn), so a card can be marked private and left
  out of the shared copy.

## What it does

- Reads a project's **approved** documents and lists the decisions in them: what was decided, why, where it
  is written and when it was approved. A draft, a TBD or an open question becomes an **open** card (ADR 0005).
- Shows the owner the list of cards and links in plain words and waits for a yes before drawing.
- Writes a **text copy** of each map (`maps/<name>/map.md`) and draws it with a ready-made page (`maps/<name>/map.html`) in any
  browser: columns of cards, curved lines with short labels, a key, a title and a footer.
- Marks each card as a **start** (the idea), a **decision**, a **changed** decision (with what it was before),
  a **not doing**, a **later**, or **still open**.
- Keeps history: a changed decision keeps every earlier value, oldest first, with its date; a card's id never
  changes, so an update edits the card instead of adding a second one.
- **Every decision connects:** each card has at least one link, taken from the documents or confirmed by the
  owner, unless the map holds a single card, or the documents connect it to nothing and the owner confirms
  that (the card then says "Not linked" and why). A connection to another document's decision brings that
  card onto the map (ADR 0006).
- A project too big for one map (more than 60 cards) gets maps in parts; an overview that shows only some
  decisions says so on the map.
- Keeps the owner's **private** cards off anything shared: a copy holding one says "Not for sharing" across
  its top; sharing uses a separate **shared copy** written without them, which the page refuses if a private
  card is still in it (ADR 0003).
- Prints each map as one PDF page the size of the map, or a picture, with the browser already on the computer.
- English only in 0.1.0. Refreshing a map after an approval is done when the owner asks; nothing offers it
  automatically yet.

## What it will NOT do

- No screens, no code diagrams, no process maps, no project descriptions: those are frameflow, code-diagram,
  workflow-project and introflow. A card may point to them (`see:`), never redraw them.
- No invented decisions. A card says where it is written (`from`). Nothing from a draft goes on as decided;
  an undecided question is an **open** card.
- No changes to the project it reads: it writes only inside `docs/decision-maps/`.
- No installing anything, no network access, no data collection, no accounts.
- No redesign by the agent: the agent writes the text copy; the page owns the look.
- No layout tricks to hide a mess: a map that would draw lines across cards, or labels on top of each other,
  is refused with plain reasons.

## How good it must be

- **Clean or refused.** The page draws cleanly or shows a numbered list of plain problems instead.
- **Lines stay clear.** A line joins a card to a card in the next column (either way) or to the very next card
  in its column (ADR 0002). The page then checks what it drew: no line touches another card, no two lines
  cross, no label covers a card, a line, another label or the edge. If one does, the map is refused.
- **Readable.** Text at least 4.5:1 against its background.
- **Nothing to install.** A browser is the only need. The fonts travel inside the template.
- **Honest.** Every card names its source and when it was approved; the shared copy holds nothing the owner marked private.

## Who uses it

Any owner of a software project, and any agent working for them (Claude Code, Codex, Claude chat, Cursor,
Copilot), on Mac, Windows or Linux.
