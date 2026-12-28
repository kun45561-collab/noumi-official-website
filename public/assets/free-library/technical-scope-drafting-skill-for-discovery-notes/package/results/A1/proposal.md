# Pelican Ledger refund matching
Sam, controller | 3 May 2027. Valid through 2 June 2027.
## Current work
“Four clerks spend 32 hours a month in total matching refunds by hand.” Jo needs unmatched IDs before closing the books.
At USD 50 per hour, the team spends USD 1,600 per month on matching. Twelve similar months would cost USD 19,200. Actual savings depend on how many exceptions still need review.
## Proposed outcomes
Phase 1 | A two-week pilot maps refund IDs and gives Jo an exceptions CSV to check before close.
Phase 2 | A nightly pull could replace manual file collection once Liv confirms access and engineering checks the schema. No writeback.
## Investment
Combined | USD 21,000 for both phases. Start and completion of the scheduled pull depend on the access review.
Pilot only | USD 12,000 fixed. Start here if export access remains open. Both prices expire on 2 June 2027.
## Next step
Sam, please join Liv for an access review on 6 May to assess the requested 14 June start.
## Technical appendix
I1 and I2 | “I need a list of unmatched IDs before I can close.” The verified ID and amount columns support estimating sample matching and exception output.
I3 | “We want nightly pulls too.” Engineering still needs export permissions and schema validation to estimate the scheduled work.
