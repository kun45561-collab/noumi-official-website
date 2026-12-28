# Harbor Stock rollout decision
Ren, approve Option B in writing by 10 May 2027 so Tia can reserve crews to supervise 3 warehouses on 5 June and the remaining 3 on 12 June.
## Findings
- Option A requires 6 crews on 5 June. Only 3 are available, and Operations prohibits unsupervised starts.
- The rehearsal matched 59,940 of 60,000 movements automatically. Staff used source records to resolve the remaining 60.
- East restored its ledger in 42 minutes against a 60-minute limit. The other 5 sites still need rollback tests.
- Missing the booking moves the next available window to 10 July, after legacy support expires on 30 June.
## Delivery recommendation
After written approval, Tia should reserve all 3 crews by 12 May and assign each crew to a different site per Saturday. The implementation team should migrate open movements, validate balances and train shift leads before each site opens.
Require site managers to sign off every difference the migration script flags. Keep the old ledger available for reading once a site passes. Track supervised starts across all 6 warehouses and check that no unresolved movements remain.
## Risks and controls
- A split rollout adds another extract and a week of reconciliation. Finance should measure the workload against its allowance of 12 analyst hours before confirming staffing.
- Transfers between groups could leave the ledgers out of balance. Finance must check the manual register against both ledgers daily, escalate mismatches to Tia and stop the next wave while any entry remains open.
## Decision required
Only Ren can authorize the exception to the standard cutover. Record the written decision by 10 May. Each site must still prove it can restore its ledger before release.
## Claims to verify
- Faster stock counts lack a measured baseline.
- The rehearsal did not test the 12-hour allowance.
- The provider has yet to quote an extension.
