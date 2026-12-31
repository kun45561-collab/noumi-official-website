# Who can explain the delay at Ridge?

Open `SKILL.md` for the review steps. Run these fictional cases in a terminal from the extracted folder. Use Python 3.9 or later. The script works offline and needs no extra packages.

```sh
python3 interviews.py inputs/A.json
python3 interviews.py inputs/B.json
```

**Case A**

Three of four people point to approval. Yet R21 and R22 each spent 65 minutes between approval and dispatch. Ask the Ridge dispatcher about both jobs.

**Case B**

I5 adds the dispatcher’s account. Check route sheet print times against dispatch records. The next missing perspective is the Wharf approver’s account of W17 and W18.

Compare your output with `results/A1/report.txt` and `results/B1/report.txt`.

## Try one more check

Save a copy of `inputs/A.json` as `trial.json` beside the script. Set `transactions` to `[]` and leave all four interviews in place.

Run `python3 interviews.py trial.json`. The report should show the missing roles at both branches and leave the interview choice open.
