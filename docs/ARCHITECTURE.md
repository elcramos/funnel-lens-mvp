# FunnelLens Architecture

FunnelLens is a multi-tenant, CRM-agnostic analytics clean room built on **Next.js 16 (App Router)**, **Supabase (PostgreSQL + RLS)**, and **Vercel**. It unifies heterogeneous CRM data—such as Higher-Ed Slate admissions exports and B2B HubSpot REST APIs—into a single, real-time funnel reporting layer.

---

## 1. Canonical Data Model

Different CRMs model customer journeys differently: Higher-Ed Slate tracks admissions milestones (`Inquiry → Applicant → Admitted → Enrolled`) via batch CSV exports, while B2B HubSpot tracks lifecycle stages (`Lead → MQL → SQL → Customer`) via REST APIs. Querying raw, source-specific payloads directly forces every downstream chart and metric to carry brittle, CRM-specific logic.

To decouple **ingestion** from **analytics**, all adapters validate incoming payloads with Zod at the boundary and normalize them into three canonical relational tables:

| Table                   | Role                                                                   | Idempotency / Uniqueness Key                        |
| :---------------------- | :--------------------------------------------------------------------- | :-------------------------------------------------- |
| **`prospects`**         | Canonical person/entity identity across source systems                 | `(workspace_id, source_system, external_id)`        |
| **`stage_transitions`** | Ordered funnel milestones (`stage_name`, `stage_order`, `occurred_at`) | `(prospect_id, stage_order)`                        |
| **`touchpoints`**       | Marketing attribution events (UTM source/medium/campaign, timestamps)  | `(workspace_id, prospect_id, occurred_at, channel)` |

**Why this matters:**

- **Zero-rewrite cross-CRM reporting:** Analytical SQL views (`v_funnel_conversion`, `v_funnel_velocity`) run identically whether data originated in Slate, HubSpot, or a future Salesforce adapter.
- **Sub-50ms indexed queries:** Strict relational typing and composite indexes avoid the query-time parsing overhead of raw JSONB dumps and the join penalties of Entity-Attribute-Value (EAV) schemas.
- **Resilience to real-world CRM behavior:** Velocity calculations and UI reconciliation keys handle stage skips (e.g., `Lead → Opportunity` without an intermediate `MQL`) without corrupting conversion math.

_Further reading: [ADR-001: Canonical 3-Table Schema vs. JSONB/EAV](adr/001-canonical-schema-over-jsonb.md)_

---

## 2. Security Boundary

In a multi-tenant analytics SaaS, cross-tenant data leakage is a catastrophic trust failure. FunnelLens enforces tenant isolation **at the database engine**, not in application code.

- **Zero `service_role` in the web runtime:** The Next.js application never holds or uses the Supabase `service_role` key (which bypasses PostgreSQL Row-Level Security). Even if a Server Action or API route contains a logic bug, the blast radius is strictly bounded to the authenticated user's own workspace.
- **JWT-scoped sessions (`@supabase/ssr` + `ANON_KEY`):** Every server-side request initializes a Supabase client using the public `ANON_KEY` paired with the user's HTTP-only session cookie. PostgreSQL extracts `auth.uid()` from the verified JWT and evaluates RLS policies on every `SELECT`, `INSERT`, and `UPDATE`.
- **`security_invoker = true` analytical views:** By default, PostgreSQL views execute with the permissions of the view creator (which can accidentally bypass RLS). All FunnelLens analytical views explicitly enforce `security_invoker = true`, guaranteeing that dashboard queries inherit the caller's RLS boundaries.
- **HTTP-layer defense-in-depth:** Production responses strip `X-Powered-By` and enforce `Strict-Transport-Security` (HSTS), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and restrictive `Permissions-Policy` headers via `next.config.ts`.

_Further reading: [ADR-002: Database-Enforced RLS Multi-Tenancy vs. App-Layer Filtering](adr/002-database-enforced-rls-multi-tenancy.md)_

---

## 3. Scaling Path

The current architecture is intentionally sized for MVP velocity and low operational overhead. Rather than prematurely introducing distributed queues or warehouse infrastructure, scaling transitions are tied to explicit volume thresholds:

### Read Path: Live Views → Materialized Rollups

- **Current (up to ~1M `stage_transitions`):** Live `security_invoker = true` SQL views over indexed canonical tables deliver sub-50ms reads with real-time freshness immediately after a sync or CSV upload.
- **At 1M+ rows per workspace:** Migrate heavy funnel aggregations to **tenant-scoped rollup tables or Materialized Views** (partitioned by `workspace_id` and `occurred_at`), refreshed asynchronously via `pg_cron` or post-sync triggers—while keeping RLS policies enforced on the rollup tables themselves.

### Write Path: Watermark Polling → Webhooks + Reconciliation

- **Current (up to ~500 active tenants):** On-demand and scheduled incremental polling against HubSpot's Search API using a `lastmodifieddate` watermark stored in `sync_logs`, paired with a **5-minute lookback buffer** to absorb HubSpot's eventual-consistency search index lag. Idempotent upserts ensure overlapping windows never create duplicates.
- **At 500+ active tenants:** Polling begins competing with per-portal API rate limits. Introduce **HubSpot Webhooks** feeding a durable background queue (e.g., **Inngest** or **BullMQ**) for near-real-time, event-driven ingestion—while retaining the existing **Watermark Poller as a nightly reconciliation job** to automatically heal dropped webhooks or transient outages.

### Storage Path: Replayable Bronze Layer

- **At 10M+ rows or custom-field expansion:** Introduce an append-only raw JSONB landing table (Bronze layer) ahead of the canonical tables (Silver/Gold), enabling full historical replays whenever new stage mappings or attribution models are introduced without re-querying upstream CRM APIs.

_Further reading: [ADR-003: Incremental Watermark Polling vs. Real-Time Webhooks](adr/003-incremental-watermark-over-webhooks.md)_
