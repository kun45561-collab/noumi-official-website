# Can two people share the export allowance?

Open `SKILL.md` for the review steps. Run these fictional cases in a terminal from the extracted folder. Use Python 3.9 or later. The script works offline and needs no extra packages.

```sh
python3 limits.py inputs/A.json
python3 limits.py inputs/B.json
```

**Case A**

Solo allows 200 exports per person. Team shares 200 across the workspace. At 120 exports each, the two users exceed Team’s monthly limit by 40.

**Case B**

Team now quotes USD 0.03 per extra export. The 40 extras cost USD 1.20 for the month, before subscription fees. Verify Studio’s sharing rules separately.

Compare your output with `results/A1/report.txt` and `results/B1/report.txt`.

## Try one more check

Save a copy of `inputs/A.json` as `trial.json` beside the script. Under `usage`, set the two user counts to `210` for U1 and `30` for U2.

Run `python3 limits.py trial.json`. U1 should exceed Solo’s hard cap by 10 even though U2 has room. Team should still exceed the shared allowance by 40.
