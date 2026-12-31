# Who agreed to reserve the test room?

Open `SKILL.md` for the review steps. Run these fictional cases in a terminal from the extracted folder. Use Python 3.9 or later. The script works offline and needs no extra packages.

```sh
python3 actions.py inputs/A.json
python3 actions.py inputs/B.json
```

**Case A**

Ravi says “We will” on L2. The booking has a date but no individual owner.

**Case B**

Ravi says “I will” instead. The action now belongs to Ravi and keeps the April 16 deadline. Ask Lena when she will complete the file check on L3.

Compare your output with `results/A1/report.txt` and `results/B1/report.txt`.

## Try one more check

Save a copy of `inputs/B.json` as `trial.json` beside the script. Keep just one transcript line. Set its `id` to `"L8"`, `speaker` to `""` and `quote` to `"I will send the memo."`.

Run `python3 actions.py trial.json`. The memo should appear as an action with both owner and due date blank.
