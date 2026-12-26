# FunnelLens

![Web CI](https://github.com/elcramos/funnel-lens-mvp/actions/workflows/ci.yml/badge.svg)

> CRM-agnostic funnel conversion, velocity, and campaign-assisted attribution in one canonical clean room: https://funnel-lens-mvp.vercel.app/

```mermaid
flowchart LR
  A[Slate CSV Upload<br/>Zod Validation] --> C[(Supabase Postgres<br/>Canonical Schema + RLS)]
  B[HubSpot REST API<br/>Incremental Watermark] --> C
  C --> D[SQL Analytical Views<br/>security_invoker = true]
  D --> E[Next.js 16 App Router<br/>@supabase/ssr + Recharts]
```

# Key Architectural Highlights

- **Canonical Schema:** prospects, stage_transitions, touchpoints
- **Database-Enforced Multi-Tenancy:** zero service_role in web runtime
- **Incremental Watermark Sync:** lastmodifieddate + 5-min lookback buffer
- **Scaling trade-offs:** [GitHub](https://github.com/elcramos/funnel-lens-mvp/blob/main/docs/ARCHITECTURE.md)
