---
name: software-plan-limits-extraction-skill
description: "Extract plan allowances, scope, reset periods and overage terms from short English descriptions. Compare one workspace with the published cap."
---

# Read usage caps from software plans

Collect the current description and source reference for each plan. Copy one allowance per excerpt, including the billing sentence and any overage statement. Keep the original terms. Split unrelated metrics into separate entries.

## Inspect the extracted terms

The local parser recognizes full sentences such as Billed annually. Includes 200 exports per user per calendar month. Extra exports cost USD 0.03 each. It also recognizes a hard stop stated as Exports stop at the cap. Use the supplied examples to check the supported phrasing. Treat unrecognized language and missing prices as unresolved. Review every restriction in the original text.

A billing term is separate from the allowance period. Keep units, scope and reset labels intact. Ask whether a missing scope applies per user or to the workspace. Never read silence as free overage.

## Test the expected workload

Enter counts for individual users in one workspace for one matching period. The script sums excess separately for user or person caps and pools usage only for workspace caps. It offers no usage comparison for seats, accounts, unknown scope or mismatched units and periods.

Return the excerpt, limits, unresolved terms and any incremental usage charge. The sample has 240 exports across two people. Only the second source for Team gives enough information to price the 40 extra exports. Check any tiers, blocks, minimums, taxes or other restrictions separately.

## Run the fictional cases

Use a local shell in the extracted folder with Python 3.9 or later. The script uses only the standard library and prints a plain text report.

```sh
python3 limits.py inputs/A.json
python3 limits.py inputs/B.json
```

Compare the reports with `results/A1/report.txt` and `results/B1/report.txt`. Each case has a second run for comparison. See `results/runs.json` for versions and commands. For a new case, edit a copy of the input and pass its path to the script. If a validation error stops the run, fix the named field and rerun before sharing findings.
