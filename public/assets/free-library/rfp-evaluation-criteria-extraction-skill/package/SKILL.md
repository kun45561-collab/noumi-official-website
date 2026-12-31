---
name: rfp-evaluation-criteria-extraction-skill
description: "Extract scoring criteria and mandatory clauses from page-labeled schedules. Check each revised lot independently and hold incomplete weights."
---

# Check lot weights after an RFP amendment

Use a two-level, 100-point schedule and one amendment that replaces entire criterion groups. Read the issued pages first. Record separate page labels and lot IDs in the JSON. Keep the wording, identifiers and numbers from the source. The script reads transcribed lines, so verify each against the page.

## Mark the lines

Use a capital letter code for each parent and a decimal suffix for a component. For example, Q Delivery 60% and Q.1 Training 35% mean 35 points out of the full 100. End weighted lines with the stated percentage. Leave it absent if the source omits it. Prefix nonweighted clauses as in Mandatory M1. Signed form required. or Method S1. Rate quality from zero to five.

## Check the amendment

Supply each replacement parent and its full set of components in amendment. An omitted earlier component stays unknown. Unchanged groups, gates and methods carry forward. If the issuer explicitly deletes a criterion or applies a partial edit, reconcile that change with the buyer before using this format.

Check the source lines, parent total and component sums for each lot. Return the page and line for every gap. Never fill a missing weight by subtraction. In the exercise, Lot 1 can proceed after its gate check. Lot 2 needs a published Q.2 weight even though the parent total is 100%. A ready schedule says nothing about whether a particular bid passes.

## Run the fictional cases

Use a local shell in the extracted folder with Python 3.9 or later. The script uses only the standard library and prints a plain text report.

```sh
python3 criteria.py inputs/A.json
python3 criteria.py inputs/B.json
```

Compare the reports with `results/A1/report.txt` and `results/B1/report.txt`. Each case has a second run for comparison. See `results/runs.json` for versions and commands. For a new case, edit a copy of the input and pass its path to the script. If a validation error stops the run, fix the named field and rerun before sharing findings.
