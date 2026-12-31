# Which hours can go on the draft invoice?

Open `SKILL.md` for the review steps. Run these fictional cases in a terminal from the extracted folder. Use Python 3.9 or later. The script works offline and needs no extra packages.

```sh
python3 timecheck.py inputs/A.json
python3 timecheck.py inputs/B.json
```

**Case A**

Only T1 and T2 have enough support for the draft. Their 3.50 hours total USD 570. T4 has notes but its approval is still a draft.

**Case B**

Approval E4 is signed. T4 adds USD 187.50. Hold T5 for scope review and T6 for the missing map.

Compare your output with `results/A1/report.txt` and `results/B1/report.txt`.

## Try one more check

Save a copy of `inputs/B.json` as `trial.json` beside the script. In approval E6, replace the `null` value of `work_record` with `"Map M6"`.

Run `python3 timecheck.py trial.json`. Mapping should reach its two-hour limit exactly. The draft should show 5.25 hours and USD 847.50. T5 stays on hold.
