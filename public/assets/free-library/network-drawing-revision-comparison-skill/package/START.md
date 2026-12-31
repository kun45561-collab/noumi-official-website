# Did the warehouse links change?

Open `SKILL.md` for the review steps. Run these fictional cases in a terminal from the extracted folder. Use Python 3.9 or later. The script works offline and needs no extra packages.

```sh
python3 compare.py inputs/A.json
python3 compare.py inputs/B.json
```

**Case A**

Revision C lists L-07 twice. Check both rows before deciding what moved. L-01 simply reverses the order of the endpoints.

**Case B**

The last row in C now says L-08. L-07 stays put. L-04 and L-08 are additions, and L-02 moves to SW1/06.

Compare your output with `results/A1/report.txt` and `results/B1/report.txt`.

## Try one more check

Save a copy of `inputs/A.json` as `trial.json` beside the script. Set `complete` inside `after` to `false` to simulate a filtered export.

Run `python3 compare.py trial.json`. L-03 should move from Removed to Review. Ask for the full export before issuing a removal order.
