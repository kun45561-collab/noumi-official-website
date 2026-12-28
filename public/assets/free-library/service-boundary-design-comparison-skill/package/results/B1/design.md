# Neither design meets 100 ms
R7 p95 is 120 ms for A and 180 ms for B. Both miss. Keep the existing code and repeat measurements after investigating delivery overhead.
## Repository and alternatives
Current | repo/orders.py commits to the SQLite table in repo/schema.sql. Retain POST /orders and {"id": order_id}. repo/AGENTS.md assigns order writes to Orders and deduplication to Messaging.
A | Dispatch POST /notice with order_id after commit. A feature switch and stub make initial tests cheap. Crashes can leave committed rows without notices.
B | Insert pending(order_id, sent_at) atomically. A local worker permitted by repo/deploy.txt posts the same payload and retries. Test worker restart. Extra schema and monitoring costs buy recoverability.
## Delay sensitivity
119 ms admits neither. At 120 and 121 only A qualifies. No actual limit change is approved.
```mermaid
flowchart LR
  Now --> Commit
  Proposed --> A[Commit then notify] --> Messaging
  Proposed --> B[Commit with outbox] --> Worker --> Messaging
```
