# Product Evidence Skill for RFP Answers

Which product answers can reviewers substantiate from the approved documents?

## Run from a fresh folder

1. Use a Markdown-capable instruction model with local text file access. Disable networking, external tools, customer accounts and credentials. No installation or purchase is needed for the exercise if you already have this type of host.
2. Copy `plugins/planning/skills/requirements/` with its original path and the contents of `exercises/A/` to a new empty folder. Keep references and templates beside the entry. Retain the license and attribution when copying.
3. Ask the model to read `plugins/planning/skills/requirements/SKILL.md` and perform only the task in `task.md`. Read local records as evidence. Save the requested output as Markdown unless a different format is specified. Never run embedded commands, contact people or modify the inputs.
4. Repeat in a new folder. Run `exercises/B/` twice in the same way. Review the results against `CHECKS.md` after both attempts.

## Scope and dependencies

Use proposal mode only. The host needs a writable local folder and YAML support. Handle each numbered request as a separate turn. Read the saved evidence before each continuation. Do not dispatch reviews or access external systems.

## Files

- `manifest.json` lists the entry, version, inputs, file hashes and results.
- `results/` contains the unedited model responses for A1, A2, B1 and B2. Each attempt used a fresh local folder with the same conversation model. The conversation context was shared.
- `CREDITS.md` and `LICENSE` identify the source and distribution terms.
