---
name: vendor-response-comparison-skill
description: "Align written software bid responses with buyer IDs. Identify unanswered questions, missing terms, exceptions and unsupported citations."
---

# Compare vendor answers by requirement

Before scoring, prepare a list of buyer questions and the literal terms each answer should address. Keep the source page and exact text. Choose distinctive terms like CSV and JSON. Use a separate requirement for each question.

## Align the replies

Copy one free-text response per line with its buyer ID at the start, such as E1. Users can export CSV [A1]. Use letters, digits, hyphens or underscores in IDs. When adding an exhibit marker, do so only for an explicit citation. For each vendor, enter the cited passage, source page, exhibit ID and requirement it supports.

## Read the comparison

Review unmapped lines and multiple answers before relying on a status. Check for alternate wording because term matching ignores case but does not understand synonyms. Missing terms indicate partial wording. A complete claim with no matching evidence is unsupported. The qualifier list catches selected limits and future promises. No row establishes compliance.

Quote both suppliers under each ID. Request the missing part or passage by name. In case A, Alder's log claim lacks a citation. The additional reference in B points to an existing exhibit. It leaves Bay's missing JSON answer and unanswered E3 unchanged.

## Run the fictional cases

Use a local shell in the extracted folder with Python 3.9 or later. The script uses only the standard library and prints a plain text report.

```sh
python3 bids.py inputs/A.json
python3 bids.py inputs/B.json
```

Compare the reports with `results/A1/report.txt` and `results/B1/report.txt`. Each case has a second run for comparison. See `results/runs.json` for versions and commands. For a new case, edit a copy of the input and pass its path to the script. If a validation error stops the run, fix the named field and rerun before sharing findings.
