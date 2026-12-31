---
name: weekly-status-change-detection-skill
description: "Compare dated issue lists by stable ID. Flag new blockers, changed deadlines and disappearances that lack a closure record."
---

# Check what changed in the weekly report

Before sending a weekly update, export the same project and filters for both dates. Keep one row per issue and preserve the original IDs, even if the owner changed.

## Reconcile the snapshots

In previous and current, use ISO dates for as_of and due, or null for an unknown due date. Use open, blocked or closed as status. Set closures to an empty list when there are no records. Otherwise supply one dated reference and resolution per issue ID.

Read changes by ID. Slippage counts calendar days. Separate an erased date from an earlier target. For missing and closed issues, look for a reference dated no later than the current report. For an issue previously open or blocked, the closure must also follow the previous snapshot. Review active rows with conflicting closure records.

## Prepare the update

Contact the last known owner of any missing issue without evidence. Restore it to the draft until someone can verify the resolution. A supplied reference still needs a human check. In the sample, a receipt clears the question about I-18. It does nothing for the separate unsupported close on I-24.

## Run the fictional cases

Use a local shell in the extracted folder with Python 3.9 or later. The script uses only the standard library and prints a plain text report.

```sh
python3 weekly.py inputs/A.json
python3 weekly.py inputs/B.json
```

Compare the reports with `results/A1/report.txt` and `results/B1/report.txt`. Each case has a second run for comparison. See `results/runs.json` for versions and commands. For a new case, edit a copy of the input and pass its path to the script. If a validation error stops the run, fix the named field and rerun before sharing findings.
