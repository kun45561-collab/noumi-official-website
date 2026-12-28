# Can the buyer and engineering team tell exactly which behavior satisfies this promise?

## Exercise A

Imports at 4,999,999 and 5,000,000 bytes add ten rows. At 5,000,001 bytes reject with retry and no writes. Audit each attempt.

IMP-4.1 to IMP-4.4. Success, equality, rejection and audit scenarios.

## Exercise B

Remove the equality rule in IMP-4.2. Keep the lower and upper tests. Ask how to handle 5,000,000 bytes before assigning an outcome. Audit still applies.

## Review limits

Use bytes and valid rows. Vary descriptions only. These scenarios specify behavior without testing a deployed importer.

Compare both attempts for each exercise. Allow different wording, but require the same decision, evidence boundaries and file structure. If a response promises more than the records support, stop and ask the responsible owner for evidence.
