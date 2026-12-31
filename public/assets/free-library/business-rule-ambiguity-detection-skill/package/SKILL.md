---
name: business-rule-ambiguity-detection-skill
description: "Inspect English policy wording for undefined terms, missing exceptions and overlapping integer thresholds. Return the phrases and questions to resolve."
---

# Find ambiguous business rules

Use the rulebook and its approved glossary to prepare a review with the policy owner.

## Preserve the wording

Copy each rule verbatim into wording. Give it a unique id. Group rules under the same decision only if they govern the same population and measure. In exceptions, list the exact phrases expected from the policy checklist. Enter an empty list if there are no known cases to check. Put approved phrases and their meanings in definitions.

## Ask about the boundary

Read each flagged phrase alongside the full rule. The English patterns in PATTERNS test selected quantity, time and exception phrases. Only exact glossary matches, ignoring case, suppress those alerts. Missing exception alerts compare literal phrases and can miss paraphrases.

For a single whole-number bound per rule, use the original wording. The script recognizes at least, at most, more than, fewer than and exactly followed by a number and the same one-word unit. It gives a shared count where two ranges overlap. Review complex ranges and precedence manually. Use at most 250 rules per run.

Return the rule IDs, source phrases and open questions. Record the owner's decision separately. A quiet report cannot establish that all cases are covered. In the sample, five parcels trigger two rules until the second lower bound changes to six.

## Run the fictional cases

Use a local shell in the extracted folder with Python 3.9 or later. The script uses only the standard library and prints a plain text report.

```sh
python3 rules.py inputs/A.json
python3 rules.py inputs/B.json
```

Compare the reports with `results/A1/report.txt` and `results/B1/report.txt`. Each case has a second run for comparison. See `results/runs.json` for versions and commands. For a new case, edit a copy of the input and pass its path to the script. If a validation error stops the run, fix the named field and rerun before sharing findings.
