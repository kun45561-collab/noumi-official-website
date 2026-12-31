# Where should a five-parcel return go?

Open `SKILL.md` for the review steps. Run these fictional cases in a terminal from the extracted folder. Use Python 3.9 or later. The script works offline and needs no extra packages.

```sh
python3 rules.py inputs/A.json
python3 rules.py inputs/B.json
```

**Case A**

R1 and R2 both apply at five parcels. The counter and the dock each have a claim.

**Case B**

The dock threshold rises to six. Five parcels now go to the counter. R3 still leaves three questions for the policy owner.

Compare your output with `results/A1/report.txt` and `results/B1/report.txt`.

## Try one more check

Save a copy of `inputs/B.json` as `trial.json` beside the script. Add an entry named `Large` to `definitions` with the value `"At least ten parcels."`.

Run `python3 rules.py trial.json`. R3 should still flag “close of business” and the missing exception for chilled goods.
