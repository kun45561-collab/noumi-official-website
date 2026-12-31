---
name: duplicate-bidder-question-detection-skill
description: "Group closely matching supplier questions within a clause and lot. Keep changes in format, deadline, permission and scope visible."
---

# Find bidder questions that can share an answer

Start with a numbered internal log. Give each bidder an alias. Keep the exact question, clause and lot on each row. Use a common lot label only for questions that truly apply across the tender. Mark sensitive rows private before running the script. Use a local copy without personal details.

## Decide which questions can share a draft

First read Possible shared answers. Groups require the same clause, lot and normalized wording. The small English phrase list treats Do we have to and Are we required to like Must we. It equates provide and submit only at the beginning of a must or may question. The comparison ignores case, redundant spaces and one final punctuation mark.

Then check Similar text to keep apart. A shared-word ratio of at least 0.65 flags possible near matches. They stay separate. Compare attachment types, dates, negation and whether the bidder asks about permission or obligation. Review unmatched paraphrases manually.

Keep the complete mapping internally. Verify each proposed group and remove bidder details before drafting a response. The script omits the text of private questions from the report, but the input still contains it. It never publishes a reply. The sample pairs Q1 with Q2 until the deadline is added.

## Run the fictional cases

Use a local shell in the extracted folder with Python 3.9 or later. The script uses only the standard library and prints a plain text report.

```sh
python3 questions.py inputs/A.json
python3 questions.py inputs/B.json
```

Compare the reports with `results/A1/report.txt` and `results/B1/report.txt`. Each case has a second run for comparison. See `results/runs.json` for versions and commands. For a new case, edit a copy of the input and pass its path to the script. If a validation error stops the run, fix the named field and rerun before sharing findings.
