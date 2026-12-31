# What happened to the lift access issue?

Open `SKILL.md` for the review steps. Run these fictional cases in a terminal from the extracted folder. Use Python 3.9 or later. The script works offline and needs no extra packages.

```sh
python3 weekly.py inputs/A.json
python3 weekly.py inputs/B.json
```

**Case A**

I-18 disappeared between May 1 and May 8. I-24 says closed. Both need supporting records.

**Case B**

Facilities record F-31 is dated May 6 and covers I-18. Open it to verify the resolution. Only I-24 still lacks a reference.

Compare your output with `results/A1/report.txt` and `results/B1/report.txt`.

## Try one more check

Save a copy of `inputs/B.json` as `trial.json` beside the script. Change the date on F-31 to `"2026-05-09"`.

Run `python3 weekly.py trial.json`. The reference now falls after the report date. I-18 should return to the list alongside I-24.
