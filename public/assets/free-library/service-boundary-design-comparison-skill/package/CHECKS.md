# Which design can satisfy the latency requirement while preserving the existing interface?

## Exercise A

A qualifies at 120 ms p95. B takes 180 ms. Neither qualifies at 119 ms. At 120 or 121 ms only A passes.

R7 and repo files. Design comparison and limit check.

## Exercise B

The maximum drops to 100 ms. Reject both designs at this limit and seek faster delivery measurements. Preserve the same API, return object and repository.

## Review limits

A crash can interrupt delivery after commit. The measured latency does not establish a delivery guarantee or authorize implementation.

Compare both attempts for each exercise. Allow different wording, but require the same decision, evidence boundaries and file structure. If a response promises more than the records support, stop and ask the responsible owner for evidence.
