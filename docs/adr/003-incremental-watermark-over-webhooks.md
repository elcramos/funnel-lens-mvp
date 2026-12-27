# ADR-003: Incremental Watermark Polling vs. Real-Time Webhooks

- **Context:** HubSpot CRM sync must stay fresh without hitting API rate limits or losing records due to HubSpot's eventual-consistency search index lag.
- **Decision:** Poll HubSpot's Search API using an incremental lastmodifieddate watermark stored in sync_logs, paired with a 5-minute lookback buffer and idempotent upserts.
- **Alternatives Rejected:** Real-time HubSpot Webhooks (requires public webhook signature verification, retry queues, and dead-letter handling—over-engineered for an MVP) and full-table nightly dumps (wastes API quota and delays reporting).
- **Consequences & Reversibility:** Zero missed updates during index lag and simple on-demand syncs. At 500+ active tenants, evolve to HubSpot Webhooks + a managed queue (Inngest/BullMQ) while keeping this exact watermark job as a nightly reconciliation safety net.
