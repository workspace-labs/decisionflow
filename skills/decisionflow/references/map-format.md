# The text copy of a map

One map is one text file, `map.md`, in the map's own folder. The page reads it and draws it, or refuses it with a numbered list of
plain problems, each naming its line. This file is the whole shape the page reads.

```text
# Cedar Clinic: how the decisions connect
- about: The booking website on one page, from its approved documents.
- by: The clinic manager and the AI agent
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

## How lines are read

- The file is UTF-8. A byte-order mark at the start is ignored; Windows line endings (CRLF) read the same as
  Unix ones; spaces and tabs at the end of a line are ignored; blank lines (or lines of only spaces) are
  ignored everywhere.
- **Every line starts at the left edge.** A line that starts with a space or a tab is refused, so nothing
  indented can be read as something else (an indented `- private: yes` is never a title).
- After the colon of a `- key:` line come one or more ordinary spaces or tabs, then the words, which start
  with a visible character: a letter, a digit, a punctuation mark or a symbol (not a joining mark, an
  invisible character, or a character that draws as nothing, such as a Hangul filler or the blank Braille
  pattern). The same goes for the first character of a heading and of a card's title. Any other space there (a non-breaking space, alone or after a tab) is refused.
- A heading has exactly one ordinary space after its `#`, `##` or `###`, then a visible character (as above). Two
  spaces, a tab, a non-breaking space, or any mix of them, are refused.
- Lengths are counted in characters as a reader sees them: an accented letter is one, whether it is stored as
  one character or as a letter and an accent; an emoji with a skin tone is one. (This uses the browser's and
  Node's own character rules, `Intl.Segmenter`; where it is missing, which no current browser or Node 16+ is,
  an accent stored separately counts as a second character.)
- The text may not hold `<!--` or `</script`: the page that carries it cannot. Write them another way.
- Every line that is not blank must be one of the lines below, in its place. Anything else is refused with its
  line number. Nothing is guessed.

## The heading

The first line that is not blank is the title: `# <title>`, up to 80 characters. Then, each at most once:

- `- date:` the day of the decisions the map shows, a real day written `YYYY-MM-DD`. **Required.**
- `- about:` one or two sentences under the title, up to 220 characters.
- `- selection:` when the map shows only some decisions, say which and where the rest are, up to 160
  characters ("The main 20 of 61 decisions; every decision is on its document's map."). Shown in bold under
  the title. A map that leaves decisions out without this line is not honest.
- `- by:` who made it, up to 60 characters.
- `- copy: shared` marks the copy made for sharing (see below).
- `- look: clean` or `- look: hand` chooses the drawing style. Leave the line out for clean. A shared copy
  keeps the look line as written.

## Columns

`## <heading>` starts a column, up to 40 characters. Columns are drawn left to right in the order written:
1 to 6 columns, 1 to 12 cards in each. The line `## Links` (exactly that, with a capital L) is not a column;
it comes last, once. `## links` or `## Links to other maps` are ordinary column headings.

## Cards

A card starts with a line of three parts, each separated by ` | ` (a space, a bar, a space):

```text
### <id> | <kind> | <from>
```

A card line with more or fewer than three parts is refused, so `from` may not hold ` | `.

- **id**: lower-case letters, digits and `-`, up to 20 characters, unique in the map. Links use it. Once a
  card is on a map, its id never changes: an update edits the card, it does not add a second one.
- **kind**: one of
  - `start`: the idea the map starts from (a dark outline);
  - `decision`: decided and approved;
  - `changed`: approved, then changed and approved again (a green edge);
  - `not`: decided NOT to do (a red edge);
  - `later`: decided to do later (a purple edge);
  - `open`: not decided yet, or reopened (a dashed orange outline).
- **from**: where it is written, up to 40 characters: a document with its version and a line
  (`PRD v2, M7`), a meeting (`Meeting 3`), a record (`ADR 0004`). Required on every card. A source that is
  still a draft says so (`TRD v5 (draft)`), and can only give open cards: the word `draft` in `from` on any
  other kind is refused.
  The hand look keeps the source on one line of tape. It fits wide lettering within the strip,
  and names the card's line if the lettering still needs a shorter source.

The next line is the card's **title**: the decision in a few words, up to 90 characters, written as it is
(it may hold `|`, `:` or `->`). It may not begin with `-` or `#`. Required, before any other card line.

Then, in any order:

- `- when:` when it was approved, up to 60 characters (`Approved 8 Oct`, `Changed and approved 2 Nov`).
  **Required on `decision`, `changed`, `not` and `later` cards**: it is the evidence that the card is a
  decision and not a draft. **Refused on `start` and `open` cards**, which have no approval.
- `- why:` the reason or a short explanation, up to 220 characters.
- `- was:` what it was before, up to 160 characters, ending with the real day it stopped being true in
  brackets: `20 minutes (until 8 Oct)`, `(until 8 Oct 2026)` or `(until 2026-10-08)`. Months are written
  `Jan` to `Dec`. Each form must be a real calendar day: `31 Apr` is refused; `29 Feb` is read without a
  year, and with a year only in a leap year. **Required on a `changed` card**, allowed on an `open` card that was decided
  once and reopened, refused on any other. Write one `- was:` line per earlier value, oldest first, up to 20.
  A later change adds a line; it never replaces one. When a decision is reopened, its last approved value
  becomes a `- was:` line before the title turns into the open question.
- `- label:` the small word above the card's title, up to 30 characters. Without it the kind's word is
  used (`The idea`, `Decision`, `Changed`, `Not doing`, `Later`, `Still open`). The hand look leaves
  the idea and decision words off those cards unless you supply a label. The key shows all six kinds.
- `- see:` where the decision is shown in another picture, up to 60 characters (`frameflow, screen 6`).
- `- alone:` why the card has no link, up to 80 characters ("The PRD lists it without a reason or a link").
  Only when the documents name no connection at all and the owner confirms it. A connection that leads to
  another document is not "alone": bring that document's card onto this map as a visitor instead. Shown on
  the card as "Not linked: …". A card with links may not have it.
- `- private: yes` marks a card that must not be shared (see below). Any other value is refused.

Each of these appears at most once on a card, except `- was:`.

## Links

Under `## Links`, one line per link:

```text
- <from id> -> <to id>: <label>
- <from id> -> <to id>
```

- The label says why one decision led to the other, up to 18 characters (`so`, `needs a backend`). It is
  everything after the first `: `, written as it is. A link to an `open` card is drawn dashed.
- Two cards are linked once, in either direction: `a -> b` and `b -> a` together are refused.
- A link may not start at an `open` card unless it goes to another open card: nothing is decided from an
  open question.
- **Every card has at least one link**, unless the map holds one card or the card has `- alone:`. A link
  says what the documents say (or what the owner confirmed): never invent a link to satisfy this rule. A
  decision whose connection is on another document's map brings that other card onto this map as a visitor
  (its `from` names the other document). `- alone:` is only for a decision the documents connect to nothing.

### Where a link can go

A link joins a card to:

- a card in the **next column**, to the right or to the left;
- the **very next card** above or below it in the same column.

This release draws only lines it can keep clear of other cards, and those are the only such lines. The page
then checks what it drew, and refuses the map, naming the lines, when:

- a line would touch a card other than its own two, or the title or footer;
- two lines across the same gap cross (their cards are in opposite orders on the two sides): swap two cards;
- a label has no place on its line where it covers nothing (no card, line, label or edge).

So a map can pass every rule above and still be refused once drawn: the page has the last word.
The hand look must pass the original drawing checks and its own. Its larger writing, source tape, pen
curves and arrowheads can need extra room, so a clean map may still be refused in hand with the line named.

## The page's other checks

- A column heading too wide for its column (one very long word) is refused.
- A font file that does not load is refused, naming the file: the map is never measured with a stand-in font.

## The shared copy

A card marked `- private: yes` is the owner's; it never goes anywhere public. The page that holds it shows a
red line across the top: **Not for sharing**. This page, its `.md` and anything printed from it stay on the
owner's computer.

To share a map, make a **shared copy**: a second text file, in `docs/decision-maps/shared/`, written without
the private cards and every link that touches them, with `- copy: shared` under the date. `model.js` makes
it: `share(text, words)` keeps every other line exactly as written (line endings become LF, a byte-order mark
is dropped, and a removed card takes the blank lines that follow it), and refuses the copy, with nothing to
write, if it does not read cleanly or still holds any of the listed private `words` in any one of its
lines (SKILL.md, step 8). Words are compared as a reader sees them: any letter case (the Greek final sigma
and the German ß included), an accent stored with its letter or after it, and look-alike forms such as
full-width letters (Unicode NFKC). A phrase split across two lines is not found: only reading finds it. The page refuses a shared copy that still holds a card marked private. Neither can know a private
fact nobody listed, so every line of the shared copy is also read by the agent and the owner before it is
drawn. The shared copy is checked like any map: if leaving the private cards out
leaves a card with no link, or anything else breaks, it is refused, and the owner decides what to do.

## Limits

At most 6 columns, 12 cards in a column, 60 cards in a map and 120 links. A project with more decisions gets
more than one map: split it into parts (`part 1 of 2`) by document or by subject. Decisions are never left
out to make a map fit unless the map says so in `- selection:`.
