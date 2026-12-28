---
artifact: acceptance-criteria
version: "1.0"
created: 2026-12-25
status: draft
---
# IMP-4 file size
## Story context
Start with a signed-in operator and no products. Each UTF-8 CSV has 10 valid unique rows. Only description length varies.
## Happy path
AC-1 IMP-4.1 | Given 4,999,999 bytes, When submitted, Then import 10 rows.
AC-2 IMP-4.1 | Given 4,999,999 bytes, When submitted, Then summarize 10 imports.
## Edge cases
Equality awaits confirmation.
## Error states
AC-3 IMP-4.3 | Given 5,000,001 bytes, When submitted, Then display “File too large” with retry.
AC-4 IMP-4.3 | Given 5,000,001 bytes, When submitted, Then add zero products.
## Non-functional criteria
AC-5 IMP-4.4 | Given a valid test file, When submitted, Then a log shows operator, bytes and result.
## Notes
Does a file of exactly 5,000,000 bytes pass? Seek a decision before judging equality.
