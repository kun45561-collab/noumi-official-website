---
name: network-drawing-revision-comparison-skill
description: "Find cable moves, additions, removals and uncertain IDs in two exports of the same physical network drawing."
---

# Compare network drawing revisions

Before revising the patch list, get both exports from the drawing owner. Confirm the drawing number and scope. Use this comparison for undirected physical links.

## Prepare the exports

Copy the two link tables into before and after in the sample JSON. Supply a revision name and a complete flag for each. Set complete to false for a filtered export. Use one row per link with its stable id and the full endpoint labels a and b. Keep duplicates and use an empty string for a missing field.

## Check the result against both drawings

- IDs ignore case. Endpoint labels must match exactly. Reversing the order of a pair leaves the link unchanged. Moving one end keeps the same ID.
- Check both source row numbers for each move. An addition or removal needs a complete export on the side where the ID is absent.
- Hold missing or repeated IDs, incomplete pairs, changes at both ends and pairs that reappear under another ID. Ask the drafter to verify those records. Never infer a cable pull from a drawing change alone.

In the sample, L-07 appears twice in revision C. Correcting the second ID to L-08 clears that conflict. The reversed ends of L-01 should still count as unchanged.

## Run the fictional cases

Use a local shell in the extracted folder with Python 3.9 or later. The script uses only the standard library and prints a plain text report.

```sh
python3 compare.py inputs/A.json
python3 compare.py inputs/B.json
```

Compare the reports with `results/A1/report.txt` and `results/B1/report.txt`. Each case has a second run for comparison. See `results/runs.json` for versions and commands. For a new case, edit a copy of the input and pass its path to the script. If a validation error stops the run, fix the named field and rerun before sharing findings.
