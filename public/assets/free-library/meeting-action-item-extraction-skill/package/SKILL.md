---
name: meeting-action-item-extraction-skill
description: "Build an action list from direct English commitments. Keep source lines and leave unconfirmed names and dates blank."
---

# Extract commitments from meeting notes

Use speaker-labeled lines from one meeting. Enter its date in YYYY-MM-DD format. Preserve each quote and line ID. Leave the speaker empty if unidentified. List the base verbs used for concrete actions, such as send or verify, in action_verbs.

## Trace each commitment

Read the full line first. The script looks for one first-person commitment beginning with I or we followed by will, 'll, agree to or commit to and a listed verb. Questions, suggestions, selected conditional or negative statements and multi-clause lines stay outside the action list. Inspect that section for wording the patterns missed.

Use the named speaker only for an individual commitment. Leave the owner blank for a group promise. Dates must end the statement and follow by or on, with a full English month, day and year or an ISO date. Ask about relative, missing, invalid or past dates. Never supply a deadline from the meeting date.

## Hand back the list

Compare every action with its original quote. Ask participants about blanks, retractions and later changes before copying anything into a tracker. In the sample, Ravi's group promise in L2 has no named owner. An individual commitment in the revised line assigns it to Ravi. L3 still has no deadline.

## Run the fictional cases

Use a local shell in the extracted folder with Python 3.9 or later. The script uses only the standard library and prints a plain text report.

```sh
python3 actions.py inputs/A.json
python3 actions.py inputs/B.json
```

Compare the reports with `results/A1/report.txt` and `results/B1/report.txt`. Each case has a second run for comparison. See `results/runs.json` for versions and commands. For a new case, edit a copy of the input and pass its path to the script. If a validation error stops the run, fix the named field and rerun before sharing findings.
