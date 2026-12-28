# Select direct notification for review
R7 puts A at the inclusive 120 ms p95 limit. B takes 180 ms. There is no headroom for A.
## Ownership
repo/orders.py and repo/schema.sql persist a unique ID before returning {"id": order_id}. Keep POST /orders. repo/AGENTS.md gives Orders the data and Messaging responsibility for delivery and ID deduplication.
A | Stage a direct POST /notice with order_id after commit. Low setup cost and easy endpoint stubbing. Failure between commit and delivery may lose notices. Preserve callers on failure.
B | Add an outbox keyed by order_id in the same transaction. Deploy the worker allowed by repo/deploy.txt. Test restart and replay. Higher monitoring and migration costs, better recovery.
## Before and after
```mermaid
flowchart LR
  Before --> Order --> Database
  After --> Commit --> Notice --> Messaging
```
At 119 ms neither passes. At 120 or 121 ms A alone passes. Confirm design A and advise whether to document an ADR before coding.
