# FunnelLens

![Web CI](https://github.com/elcramos/funnel-lens-mvp/actions/workflows/ci.yml/badge.svg)

> CRM-agnostic funnel conversion, velocity, and campaign-assisted attribution in one canonical clean room: https://funnel-lens-mvp.vercel.app/

## Live Production Preview

![FunnelLens Production Dashboard](docs/assets/dashboard-overview.png)

![FunnelLens Production Dashboard](docs/assets/dashboard-conversion-table.png)

<details>
<summary>View Automated CI/CD Quality Gate (Node 26, TypeScript, Vitest, Next.js Build)</summary>

![GitHub Actions CI Pipeline](docs/assets/ci-pipeline-green.png)

</details>

## Architecture Overview

```mermaid
flowchart LR
  A[Slate CSV Upload<br/>Zod Validation] --> C[(Supabase Postgres<br/>Canonical Schema + RLS)]
  B[HubSpot REST API<br/>Incremental Watermark] --> C
  C --> D[SQL Analytical Views<br/>security_invoker = true]
  D --> E[Next.js 16 App Router<br/>@supabase/ssr + Recharts]
```

### Key Architectural Highlights

- **Canonical Schema:** prospects, stage_transitions, touchpoints
- **Database-Enforced Multi-Tenancy:** zero service_role in web runtime
- **Incremental Watermark Sync:** lastmodifieddate + 5-min lookback buffer
- **Scaling trade-offs:** [Architecture](docs/ARCHITECTURE.md)

### Architecture Decision Records (ADRs)

- [ADR-001: Canonical 3-Table Schema vs. JSONB/EAV](docs/adr/001-canonical-schema-over-jsonb.md)
- [ADR-002: Database-Enforced RLS Multi-Tenancy vs. App-Layer Filtering](docs/adr/002-database-enforced-rls-multi-tenancy.md)
- [ADR-003: Incremental Watermark Polling vs. Real-Time Webhooks](docs/adr/003-incremental-watermark-over-webhooks.md)
