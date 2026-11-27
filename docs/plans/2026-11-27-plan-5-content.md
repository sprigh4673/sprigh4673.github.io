# Plan 5: Content Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Write approximately 60 draft questions with correct answers, have an independent check find any errors, let the owner approve them, and make a schedule of 14 puzzle days.

**Architecture:** This plan adds content, not code. Drafting agents write `content/questions/<category>.json`. Verification agents then find the answers again from the sources, without the draft answers. The controller compares the two lists and fixes each difference. A private review page shows the questions to the owner, who approves or rejects each one. The existing `content:check` and `content:schedule` commands check the files and make the schedule.

**Tech Stack:** JSON content files, the Plan 1 and Plan 2 content scripts, web research by subagents, and a private claude.ai Artifact for the review.

- Spec: [Phase 1 design](../specs/2026-11-27-wunderlost-phase-1-design.md), sections 5, 6 and 7
- Roadmap: [Phase 1 roadmap](2026-11-27-phase-1-roadmap.md), "Notes for later plans", Plan 5

---

## Rules for this plan

1. Work in `/path/to/wunderlost` on the `main` branch. Run every command from this folder.
2. The local Git config already sets the author to `Wunderlost <wunderlost-game@users.noreply.github.com>`. Do not change it.
3. End every commit message with this line, after a blank line:
   `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
4. Only the controller (the main session) commits. Subagents write files but do not commit.
5. Do not change `content/countries.json` or the scripts. If a question needs a change to them, stop and report it.
6. Do not put the owner's name or other personal details in a web search or in any request to an outside service.
7. Write the notes in plain, short English sentences.

## Decisions in this plan

1. **Number of drafts.** There are 60 drafts, 10 for each category. The launch needs 42 approved questions: 14 days with 3 questions each. Thus the owner can reject up to 18 questions.
2. **Difficulty quotas.** Each puzzle day has one question of difficulty 1, 2 and 3 (roadmap decision 2). The launch thus needs at least 14 approved questions of each difficulty. The drafts have 20 of each difficulty:

   | Category | Difficulty 1 | Difficulty 2 | Difficulty 3 |
   |---|---|---|---|
   | `food` | 4 | 3 | 3 |
   | `animals` | 3 | 4 | 3 |
   | `sports` | 3 | 3 | 4 |
   | `nature` | 4 | 3 | 3 |
   | `culture` | 3 | 4 | 3 |
   | `landmarks` | 3 | 3 | 4 |
   | **Total** | **20** | **20** | **20** |

3. **Meaning of difficulty.** Difficulty 1: most players can name 3 answers quickly. Difficulty 2: a player with some geography knowledge can name 3 answers. Difficulty 3: most players can name only 1 or 2 answers.
4. **Blind verification.** A second agent finds the answers again from the source and from other reliable sources. It does not see the draft answers. Each difference gets a decision from the controller, with evidence. This is the main defence against wrong answers.
5. **Models.** Sonnet writes the drafts. Opus does the blind verification, because wrong answers are the largest risk to the game.
6. **Review page.** The owner reviews on a private review page (a claude.ai Artifact). Each question shows its answers as country names, the note, the source link, the difficulty and the verification result. The owner selects Approve, Reject or Change, and can add a comment. The page saves these decisions, and the controller reads them. If the page cannot save decisions, the owner gives the decisions in the chat.
7. **Schedule.** After the review, `npm run content:schedule` makes the days from today. Plan 6 resets the schedule on launch day (roadmap decision 3).

## Question rules

These rules add to spec section 6.2. Each draft must follow all of them.

1. **A clear test.** Each country passes or fails one yes-or-no test that a source lists. No opinions ("famous for", "known for", "popular in").
2. **A good source.** The `source` link is a page where a player can check the full answer list. Prefer the official source (for example FAOSTAT, IUCN, FIFA, the IOC, UNESCO, the CIA World Factbook or a national body). A well-referenced Wikipedia list is acceptable when the official data is hard to read.
3. **Fixed data.** A ranking or a statistic names its data year and source in the note, for example "FAOSTAT production data for 2023". The note also says what happens with a tie at the cut-off.
4. **The 197 countries.** Each answer is a code in `content/countries.json`. A territory counts for its country (spec section 5). When a territory or a former country affects the answer, the note says so. Example: "England counts as the United Kingdom."
5. **Answer count.** Each question has 4 to 20 answers. Prefer 6 to 15.
6. **The prompt.** It starts with "Pick countries" and has at most 90 characters. It uses plain words and no trick wording.
7. **`asOf`.** Each question about facts that change has `asOf` set to the date of the check (`YYYY-MM-DD`). A fact that cannot change (for example "hosted the 1990 FIFA World Cup") has `asOf` set to `""`.
8. **The `id`.** It is `<category>-<short-slug>`, in lower case with hyphens, for example `sports-world-cup-winners`.
9. **Topics.** Choose topics that are fun and clear. Do not use wars, disasters, crime, disease or politics that divide people. Do not repeat a topic in two categories.
10. **Status.** Every new question has `"status": "draft"`.

## File structure

| File | Responsibility |
|---|---|
| `content/questions/food.json` | 10 food and drink questions |
| `content/questions/animals.json` | 10 animal and plant questions |
| `content/questions/sports.json` | 10 sports questions |
| `content/questions/nature.json` | 10 nature and landscape questions |
| `content/questions/culture.json` | 10 culture and language questions |
| `content/questions/landmarks.json` | 10 landmark and history questions |
| `content/schedule.json` | 14 puzzle days, made in Task 6 |

Each file is a JSON list of question records in the format of spec section 6.3. Use the key order of spec section 6.3 and tabs for indents.

---

### Task 1: Write the drafts

**Files:**
- Create: the 6 files in `content/questions/`

- [ ] **Step 1: Start 3 drafting agents at the same time**

Use 3 Sonnet subagents (type `general-purpose`, model `sonnet`). Each agent writes 2 categories:
- Agent A: `food` and `animals`
- Agent B: `sports` and `nature`
- Agent C: `culture` and `landmarks`

Give each agent:
- the project folder and the rule that it must not commit;
- spec sections 5, 6 and 7;
- "Question rules" and "Decisions" items 2 and 3 of this plan, with the quotas for its 2 categories;
- the list of country codes and names (from `content/countries.json`);
- this instruction: "Research each answer list on the web. Find the answers from the source, and check doubtful countries in a second source. Write the file. Then run `npm run content:check` and fix every error in your files."

Each agent reports, for each question: the `id`, the difficulty, the answer count, the sources it used, and each edge case with its decision.

- [ ] **Step 2: Check the drafts**

```bash
npm run content:check
```

Expected: `60 questions, 0 approved, 0 days, 0 errors`.

```bash
node --input-type=module -e "
import { loadContent } from './scripts/content/load.js';
const { questions } = loadContent('content');
const count = {};
for (const q of questions) count[q.category + ' ' + q.difficulty] = (count[q.category + ' ' + q.difficulty] ?? 0) + 1;
console.log(count);
"
```

Expected: the counts of decision 2. If a count is wrong, send the agent back to fix it.

Read each prompt and note. Check them against the question rules. Send a problem back to the agent that wrote the question.

- [ ] **Step 3: Commit the drafts**

```bash
git add content/questions
git commit -m "content: add 60 draft questions" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Blind verification

- [ ] **Step 1: Make the verification input**

For each question, make a record with only `id`, `prompt`, `note`, `source` and `asOf`. Do not include `answers`. Put each pair of categories in its own file in the scratchpad.

- [ ] **Step 2: Start 3 verification agents at the same time**

Use 3 Opus subagents (type `general-purpose`, model `opus`), with the same category pairs as in Task 1. Give each agent its input file, spec section 5, question rule 4 and the list of country codes and names. Tell the agent:
- "Do not read `content/questions/`. Do not modify any file in the repository."
- "For each question, find the full answer list from the source. Check each doubtful country in a second reliable source."
- "For each question, report: the answer codes, the sources you used, each country you were not sure about and why, and any problem with the question (an unclear test, an old source, a count outside 4 to 20)."

- [ ] **Step 3: Compare the lists**

For each question, compare the draft answers with the verification answers. Mark the question:
- **Verified** when the lists are the same and the agent found no problem.
- **Fixed** when the lists differed and the controller corrected the draft. Check each different country in the source before the decision.
- **Rewritten** when the test was not clear. Change the prompt or the note so that the test is clear, and check the answers again.
- **Dropped** when the question cannot have a clear, sourced answer list.

Keep a short record of each difference and its decision for the review page.

- [ ] **Step 4: Replace dropped questions**

If a question is dropped, write a new question with the same category and difficulty. Verify the new question in the same way as in Steps 2 and 3.

- [ ] **Step 5: Check and commit**

```bash
npm run content:check
```

Expected: `60 questions, 0 approved, 0 days, 0 errors`.

```bash
git add content/questions
git commit -m "content: fix the drafts after the blind check" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Independent review of the drafts

- [ ] **Step 1: Review the question quality**

Use 1 Sonnet subagent (type `Plan`, which cannot edit files) to review the 60 questions against the question rules and spec section 6. It must look for: tests that are not yes-or-no, wrong difficulty, prompts that are not clear, duplicate topics, sensitive topics, notes that do not explain an edge case, and sources that do not show the full list. It reports findings by question `id`. It does not judge the answer lists, because Task 2 did that.

- [ ] **Step 2: Fix the findings**

Fix each finding that is real. Run `npm run content:check` again. Commit with the message `content: improve the drafts after review`.

---

### Task 4: Owner review

- [ ] **Step 1: Make the review page**

Load the `artifact-design` and `artifact-capabilities` skills. Make a private Artifact page that shows, for each question:
- the category, the difficulty and the prompt;
- the answers as country names, in alphabetical order, with the count;
- the note, the source link and the `asOf` date;
- the verification result (Verified, Fixed or Rewritten), with the record of each fix;
- the choices Approve, Reject and Change, and a comment box.

At the top, the page shows the number of decisions so far, and the approved count for each difficulty against the target of 14.

The page saves each decision in the page's shared data store. If that capability is not available, the page shows the questions only, and the owner gives the decisions in the chat.

- [ ] **Step 2: Ask the owner to review**

Give the owner the link. Wait for the owner to say that the review is done. This step needs the owner.

---

### Task 5: Apply the decisions

- [ ] **Step 1: Read the decisions**

Read the decisions from the page's data store (or from the chat).

- [ ] **Step 2: Apply them**

- Approve: set `"status": "approved"`.
- Change: make the change that the comment asks for. Verify the changed answer list again (Task 2, Steps 2 and 3). Show the changed question to the owner for approval.
- Reject: remove the question from its file.

- [ ] **Step 3: Check the counts**

The launch needs at least 14 approved questions of each difficulty. If a difficulty has fewer, write new drafts for it, verify them (Task 2) and show them to the owner. Repeat until each difficulty has at least 14.

```bash
npm run content:check
```

Expected: `0 errors`, and at least 42 approved questions.

- [ ] **Step 4: Commit**

```bash
git add content/questions
git commit -m "content: approve the launch questions" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Schedule and final checks

- [ ] **Step 1: Make the schedule**

```bash
npm run content:schedule
```

Expected: at least 14 new days. If the command makes fewer than 14 days, the approved questions do not cover 3 different categories on enough days. Write and approve more questions in the missing categories and difficulties, then run the command again.

- [ ] **Step 2: Run all checks**

```bash
npm run content:check
npm test
```

Expected: `0 errors` with at least 14 days. All tests pass.

- [ ] **Step 3: Record the result in the roadmap**

In `docs/plans/2026-11-27-phase-1-roadmap.md`, add this item at the end of the list under "### Plan 6: Publishing":

```markdown
7. Plan 5 made a schedule from its own date. On launch day, reset `content/schedule.json` to `[]` and make the schedule again (item 3).
```

- [ ] **Step 4: Commit**

```bash
git add content/schedule.json docs/plans/2026-11-27-phase-1-roadmap.md
git commit -m "content: schedule the first 14 puzzle days" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

Expected: `git status --short` shows nothing.
