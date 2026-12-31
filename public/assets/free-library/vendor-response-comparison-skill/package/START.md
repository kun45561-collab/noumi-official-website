# Which bid claims have supporting exhibits?

Open `SKILL.md` for the review steps. Run these fictional cases in a terminal from the extracted folder. Use Python 3.9 or later. The script works offline and needs no extra packages.

```sh
python3 bids.py inputs/A.json
python3 bids.py inputs/B.json
```

**Case A**

Alder names the actor and timestamp in E2 but cites no exhibit. Bay cites both fields in B2.

**Case B**

Alder adds `[A2]` to E2. Read the excerpt on page 9. Keep the questions about Bay’s JSON export and both vendors’ weekly emails open.

Compare your output with `results/A1/report.txt` and `results/B1/report.txt`.

## Try one more check

Save a copy of `inputs/B.json` as `trial.json` beside the script. Replace `[A2]` with `[A1]` in Alder’s E2 reply. Leave the exhibit list alone.

Run `python3 bids.py trial.json`. The report should flag a misdirected exhibit. A1 covers export formats, so it cannot support the logging claim.
