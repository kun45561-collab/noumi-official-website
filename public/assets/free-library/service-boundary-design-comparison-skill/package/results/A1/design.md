# Order notices at 120 ms
Approve design A for planning only. R7 measured 120 ms at p95 from commit to receipt. It meets the inclusive target with no margin.
## Existing boundary
repo/orders.py commits the primary key in repo/schema.sql and returns {"id": order_id}. Keep POST /orders and that response. Under repo/AGENTS.md Orders owns writes and Messaging deduplicates notices. repo/deploy.txt allows a local worker without a broker.
## Two designs
A  Direct | After commit, call POST /notice with JSON field order_id. Preserve the order result on delivery failure. Low operating cost, simple stub tests. A crash before dispatch can lose a notice. Stage behind a switch and test retries.
B  Outbox | Store pending(order_id, sent_at) with the order. An Orders worker retries the same notice endpoint. More durable, but requires a schema rollout, restart tests and queue monitoring on the SQLite host. R7 measured 180 ms.
## Limit check
119 ms | Both miss. At 120 and 121 ms only A qualifies. B needs at least 180 ms at the measured load.
## Flow
```mermaid
flowchart LR
  Old[Existing caller] --> Create[Create order] --> DB[(SQLite)]
  New[Same caller] --> Save[Commit order] --> Notice[POST /notice] --> Msg[Messaging]
```
Confirm A and whether to record the decision in docs/adr/ before implementation. Require failure handling review before launch.
