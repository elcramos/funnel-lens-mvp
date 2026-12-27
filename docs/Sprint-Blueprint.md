# Sprint Blueprint

## Out of Scope Until January 3

- No Stripe billing or subscription tiers yet.
- No complex RBAC (just owner / member).
- No automated SFTP polling or OAuth multi-user HubSpot app marketplace review (Private App token + CSV upload is plenty for MVP).
- No custom report builder—stick strictly to your 3 high-signal Money Metrics.

## Questions

### How do I prevent cross-tenant data leaks in a multi-tenant analytics platform?

Use tenant-scoped unique keys, Postgres RLS enforced at the engine layer, and server-only ingestion credentials.

### What parameters may prompt expansion of scope?

All sprint work is completed before January 3 and clear needs are identified, prioritizing items marked as out-of-scope above.
