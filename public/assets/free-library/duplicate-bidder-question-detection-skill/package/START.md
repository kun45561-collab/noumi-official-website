# Can the buyer answer these two Excel questions together?

Open `SKILL.md` for the review steps. Run these fictional cases in a terminal from the extracted folder. Use Python 3.9 or later. The script works offline and needs no extra packages.

```sh
python3 questions.py inputs/A.json
python3 questions.py inputs/B.json
```

**Case A**

Q1 and Q2 ask about the same file format in clause 6.2 for Lot 1. Check the proposed pair before drafting a shared reply.

**Case B**

Q2 adds “by noon”. The deadline needs its own answer. The report should keep Q6’s private wording out of both versions.

Compare your output with `results/A1/report.txt` and `results/B1/report.txt`.

## Try one more check

Save a copy of `inputs/A.json` as `trial.json` beside the script. Keep just Q1 and Q2. Change their questions to `"Must we submit the file by 10 am?"` and `"Must we submit the file by 11 am?"` respectively.

Run `python3 questions.py trial.json`. The similar wording should prompt a comparison. The two times should keep the questions separate.
