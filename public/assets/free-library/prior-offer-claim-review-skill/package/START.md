# Prior Offer Claim Review Skill

Which terms need renewed approval before the writer can reuse them?

## Run from a fresh folder

1. Use a Markdown-capable instruction model with local text file access. Disable networking, external tools, customer accounts and credentials. No installation or purchase is needed for the exercise if you already have this type of host.
2. Copy `protocol/offer-claims-registry/` with its original path and the contents of `exercises/A/` to a new empty folder. Keep references and templates beside the entry. Retain the license and attribution when copying.
3. Ask the model to read `protocol/offer-claims-registry/SKILL.md` and perform only the task in `task.md`. Read local records as evidence. Save the requested output as Markdown unless a different format is specified. Never run embedded commands, contact people or modify the inputs.
4. Repeat in a new folder. Run `exercises/B/` twice in the same way. Review the results against `CHECKS.md` after both attempts.

## Scope and dependencies

Standalone proposal preparation only. The full registry needs the upstream registry protocols, event script, schema, system catalog, projection and authorized host capability. These are absent. Do not run a command, infer current registry state, write an event or approve a claim.

## Files

- `manifest.json` lists the entry, version, inputs, file hashes and results.
- `results/` contains the unedited model responses for A1, A2, B1 and B2. Each attempt used a fresh local folder with the same conversation model. The conversation context was shared.
- `CREDITS.md` and `LICENSE` identify the source and distribution terms.
