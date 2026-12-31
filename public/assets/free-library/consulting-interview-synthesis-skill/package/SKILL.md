---
name: consulting-interview-synthesis-skill
description: "Trace competing explanations for dispatch delays to individual quotes, check local transaction times and select an uncovered role to interview."
---

# Choose the next branch interview

Use this when a service team disagrees about whether jobs wait for approval or dispatch. Remove names and replace them with stable respondent codes. Ask each branch for the same three event times and an interview coverage plan.

## Code what people said

Use one quote per source line. Keep its ID, respondent, branch and role. List the exact phrases associated with approval and dispatch in themes and name the role responsible for each stage. Use consistent role labels across the plan and interviews.

The script groups a quotation only when one theme matches a listed phrase. It sets aside unmatched, mixed and selected negated statements for manual review. Read each phrase in context and retain dissent. Repeated comments from one person count once per theme.

## Check each branch before scheduling

Enter received, approved and dispatched timestamps in the same local clock, to the minute. Use null for missing times. Treat a job as late only when its total exceeds late_after_minutes. Compare the two elapsed intervals. A tie cannot identify the longer stage.

Among missing stage owners linked to late jobs, first consider the stage opposite the most frequently cited theme. Then prefer the branch and role with more such cases. Keep tied choices visible. If no theme leads, use the case counts alone. Never infer cause or a branch-wide rate from this sample.

Return the source IDs, verbatim quotes, conflicting transactions, missing roles and a question for the next interview. In A, ask the Ridge dispatcher about R21 and R22. Once that role is represented in B, ask the Wharf approver about W17 and W18.

## Run the fictional cases

Use a local shell in the extracted folder with Python 3.9 or later. The script uses only the standard library and prints a plain text report.

```sh
python3 interviews.py inputs/A.json
python3 interviews.py inputs/B.json
```

Compare the reports with `results/A1/report.txt` and `results/B1/report.txt`. Each case has a second run for comparison. See `results/runs.json` for versions and commands. For a new case, edit a copy of the input and pass its path to the script. If a validation error stops the run, fix the named field and rerun before sharing findings.
