# Which East Yard photos need a second look?

Open `SKILL.md` for the review steps. Run these fictional cases in a terminal from the extracted folder. Use Python 3.9 or later. The script works offline and needs no extra packages.

```sh
python3 match.py inputs/A.json
python3 match.py inputs/B.json
```

**Case A**

R-02 and R-03 both claim `R-02_side.jpg`. Only R-01 and R-10 have candidate matches.

**Case B**

R-03 drops that claim. R-02 gains a candidate, while `R-03_R-04.jpg` still names two points. Check both locations against the original images and field notes.

Compare your output with `results/A1/report.txt` and `results/B1/report.txt`.

## Try one more check

Save a copy of `inputs/A.json` as `trial.json` beside the script. Set `photos` to `[]`. Keep all point references.

Run `python3 match.py trial.json`. All six points should lack candidates. The four distinct filenames in the register should appear as missing.
