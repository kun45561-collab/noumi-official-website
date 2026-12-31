---
name: equipment-quote-normalization-skill
description: "Calculate unit prices and whole-pack spend from equipment quotes. Hold uncertain pack counts and currencies outside the comparison."
---

# Compare equipment quotes per device

Use this when distributors quote the same part by carton, kit or piece. Ask for the exact device count in each quoted unit. A kit qualifies only if its contents are interchangeable with the requested devices.

## Build a comparison

Enter one part number, the required number of devices and the purchasing currency. Copy each offer into the sample JSON with a unique source ID, supplier, part, selling unit, price per selling unit and currency. Write prices as quoted decimal strings with up to two decimal places. Use null for a missing price or count. Set per_pack to 1 for each.

Rank only matching part numbers and currencies. Recheck any missing count, nonpositive price or inconsistent each quantity with the distributor. Request a revised quote in the purchasing currency when necessary.

## Check both price decisions

Divide the pack price by the count for the device price. Round the required number of packs up to the next whole pack, then multiply by the quoted pack price. The script ranks exact values and shows ties. It displays unit prices to four decimal places.

Report both leaders with the quote IDs, surplus units and all holds. Confirm minimum orders, delivery terms, taxes and freight before placing the order. In case A, Q-17 has the lowest unit price but Q-31 requires less cash. In B, a confirmed count brings Q-44 into the comparison.

## Run the fictional cases

Use a local shell in the extracted folder with Python 3.9 or later. The script uses only the standard library and prints a plain text report.

```sh
python3 quotes.py inputs/A.json
python3 quotes.py inputs/B.json
```

Compare the reports with `results/A1/report.txt` and `results/B1/report.txt`. Each case has a second run for comparison. See `results/runs.json` for versions and commands. For a new case, edit a copy of the input and pass its path to the script. If a validation error stops the run, fix the named field and rerun before sharing findings.
