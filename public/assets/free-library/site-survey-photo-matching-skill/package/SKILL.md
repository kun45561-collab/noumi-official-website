---
name: site-survey-photo-matching-skill
description: "Compare survey point IDs with photo filenames and register references. Flag duplicate claims, ambiguous names and missing shots before handoff."
---

# Match site photos to survey points

Use this after a site visit, before attaching pictures to a survey report. Work on a copy of the point register. Keep the original photos intact.

## Prepare the register

- Copy `inputs/A.json`. Set `survey` to the visit name. For each point, supply its `id`, `location` and all existing filename `references`. Use `[]` where no file is cited. Keep repeated references.
- Use unique IDs with 1 to 12 letters, an optional hyphen and 1 to 8 digits. Preserve leading zeros. Separate the ID in a filename with spaces, dots or underscores. For example, `R-01_front.jpg` matches R-01. R-1 and R-10 are distinct. An ID embedded in a longer label, such as `R-03-R-04`, goes to review.
- Either list filenames in `photos` or run `python3 match.py register.json photos` with a local folder. The folder replaces the list. Only regular files directly inside it count. Supported extensions are JPG, JPEG, PNG, HEIC, HEIF, DNG, WEBP, TIF and TIFF. The script skips links and subfolders.

## Review the handoff

1. Compare the photo count with the folder. Names and IDs are case-insensitive. The script withholds a photo if its name occurs twice, the register cites it twice, its ID conflicts with the register, or the name yields zero, unknown or multiple distinct IDs.
2. Return candidate filenames with point IDs and locations. Check each image and the field notes before accepting the location. The script never reads image content. A point can have several candidates.
3. Report every held photo, every cited file absent from the inventory and each point without a candidate. Check unassigned files with the survey lead before requesting another visit. Keep unresolved cases open.

In the fictional cases, removing only R-03's reference to `R-02_side.jpg` gives R-02 a candidate. The shared filename `R-03_R-04.jpg` still needs review. Both R-03 and R-04 should remain open.

## Run the fictional cases

Use a local shell in the extracted folder with Python 3.9 or later. The script uses only the standard library and prints a plain text report.

```sh
python3 match.py inputs/A.json
python3 match.py inputs/B.json
```

Compare the reports with `results/A1/report.txt` and `results/B1/report.txt`. Each case has a second run for comparison. See `results/runs.json` for versions and commands. For a new case, edit a copy of the input and pass its path to the script. If a validation error stops the run, fix the named field and rerun before sharing findings.
