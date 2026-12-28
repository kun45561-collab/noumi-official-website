# Hold the order notification decision
Neither measured design meets 100 ms p95 from commit to receipt. R7 shows 120 ms direct and 180 ms through a worker.
## API and state
repo/orders.py inserts a unique ID per repo/schema.sql. Keep POST /orders returning {"id": order_id}. repo/AGENTS.md keeps writes with Orders and deduplication with Messaging.
A | Call POST /notice with order_id after commit. Low-cost staged switch, easy to stub. Preserve order success even on failure. The crash gap risks lost notices.
B | Commit an order and a pending notice atomically. A worker on the same host per repo/deploy.txt retries the same POST. Costs a schema migration and monitoring. Test crash recovery.
```mermaid
flowchart LR
  Before --> Write
  Candidate --> Commit --> Direct --> Messaging
  Candidate --> Outbox --> Worker --> Messaging
```
At 119 ms both fail. At 120 and 121 ms only A passes. Keep code unchanged and investigate faster delivery before reconsideration.
