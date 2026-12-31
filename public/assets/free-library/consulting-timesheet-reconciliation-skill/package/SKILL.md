---
name: consulting-timesheet-reconciliation-skill
description: "Check consulting hours against work order dates, activities, approvals and work records. Separate invoice candidates, nonbillable work and unresolved entries."
---

# Reconcile consulting time before invoicing

Use one approved work order and its remaining hour limits for this period. Check the currency, inclusive service dates, hourly rates and billable flag for each authorized activity. Enter rates and hour caps as decimal strings. Keep omitted activities outside the list.

## Trace each timesheet row

Record a unique ID, work order, consultant alias, service date, activity and start and end times on the same day. Use 24-hour time in 15-minute increments. Supply an approval ID or null. Enter each approval once with the matching row ID, order, consultant, date, activity, hours, status and work record reference.

Only the exact status signed with a work record can support an invoice candidate. Check repeated approval IDs, overlapping time, changed hours and unlisted work. An explicitly nonbillable activity stays off the invoice. If otherwise eligible hours exceed an activity cap, resolve the whole group with the client. Do not split the excess by guesswork.

## Review the draft

Reconcile total recorded time to the three categories. Confirm rounding if a row would produce fractional cents. Open the signed records and verify the underlying work before issuing an invoice. This script reads local entries only. In the exercise, signing E4 releases T4. The missing map and unapproved training remain on hold.

## Run the fictional cases

Use a local shell in the extracted folder with Python 3.9 or later. The script uses only the standard library and prints a plain text report.

```sh
python3 timecheck.py inputs/A.json
python3 timecheck.py inputs/B.json
```

Compare the reports with `results/A1/report.txt` and `results/B1/report.txt`. Each case has a second run for comparison. See `results/runs.json` for versions and commands. For a new case, edit a copy of the input and pass its path to the script. If a validation error stops the run, fix the named field and rerun before sharing findings.
