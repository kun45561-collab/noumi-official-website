# Which supplier can fill the order for 12 adapters at the lowest cost?

Open `SKILL.md` for the review steps. Run these fictional cases in a terminal from the extracted folder. Use Python 3.9 or later. The script works offline and needs no extra packages.

```sh
python3 quotes.py inputs/A.json
python3 quotes.py inputs/B.json
```

**Case A**

Quarry quotes USD 18.60 per adapter but sells cartons of ten. Two cartons cost USD 372. Birch can supply 12 singles for USD 240.

**Case B**

Slate confirms three adapters per kit. Four kits cost USD 230.40. Check freight and other charges before ordering.

Compare your output with `results/A1/report.txt` and `results/B1/report.txt`.

## Try one more check

Save a copy of `inputs/A.json` as `trial.json` beside the script. Change `quantity` to `0`.

Run `python3 quotes.py trial.json`. The script should stop and request a positive whole number. It should produce no price ranking.
