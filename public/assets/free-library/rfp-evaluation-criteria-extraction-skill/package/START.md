# Can the panel use the revised scoring schedule?

Open `SKILL.md` for the review steps. Run these fictional cases in a terminal from the extracted folder. Use Python 3.9 or later. The script works offline and needs no extra packages.

```sh
python3 criteria.py inputs/A.json
python3 criteria.py inputs/B.json
```

**Case A**

Amendment A1 gives Lot 2 a new rollout weight but leaves handover blank. Hold Lot 2. Lot 1 has a complete schedule.

**Case B**

Page 3 of the amendment assigns 30% to handover. Together with 25% for rollout, that accounts for all 55 quality points. Check mandatory submissions before scoring.

Compare your output with `results/A1/report.txt` and `results/B1/report.txt`.

## Try one more check

Save a copy of `inputs/B.json` as `trial.json` beside the script. In the Lot 2 amendment, change `Q.2 Handover 30%` to `Q.2 Handover 31%`.

Run `python3 criteria.py trial.json`. The quality components should total 56 out of 55. Lot 2 goes back on hold even though quality and price still total 100.
