# AADR-002: Database-Enforced RLS Multi-Tenancy vs. App-Layer Filtering

- **Context:** Multi-tenant analytics SaaS where cross-tenant data leakage is a catastrophic trust failure.
- **Decision:** Enforce tenant isolation at the PostgreSQL layer via Row-Level Security (RLS), security_invoker = true analytical views, and @supabase/ssr JWT cookies—with zero service_role keys in the web runtime.
- **Alternatives Rejected:** Application-layer WHERE workspace_id = ? filtering (one forgotten clause in a new route leaks all tenants' data) and separate database-per-tenant (unnecessary operational and cost overhead for an MVP).
- **Consequences & Reversibility:** Verified 0% cross-tenant leakage via adversarial Tenant B testing. Trade-off is slightly more complex SQL policy maintenance; enterprise clients requiring physical isolation can later be routed to dedicated Supabase projects via a tenant connection registry.
