# FunnelLens — 3-Minute Executive Walkthrough Script

**Target Runtime:** ~3 minutes (~430 words at a natural, unhurried pace)  
**Tone:** Peer-to-peer, direct, zero buzzwords.

---

### 0:00–0:30 — The Business Problem

_[Screen: Title slide or Repo README]_

"If you’ve ever run marketing tech across an acquisition—or managed a stack where one side of the house is in Slate and the other is in HubSpot—you know this headache. Everyone’s arguing over attribution because every CRM models its funnel differently. So analysts end up exporting CSVs on Friday afternoons and gluing them together in spreadsheets.

FunnelLens is a lightweight analytics clean room built to kill that manual glue work."

---

### 0:30–1:30 — Live Demo & Canonical Clean Room

_[Screen: Open `https://funnel-lens-mvp.vercel.app`]_

"Here’s the live app running on Next.js, Supabase, and Vercel. The core design choice here is decoupling ingestion from reporting. Right now, I’ve got two completely different adapters feeding the system: a batch CSV adapter for synthetic Slate admissions data, and a live REST API adapter pulling straight from HubSpot.

Both normalize into the exact same three-table Postgres schema—`prospects`, `stage_transitions`, and `touchpoints`—which powers three real-time SQL views for conversion, velocity, and attribution.

_[Action: Toggle `?source=slate` → `?source=hubspot`]_

Because the underlying model is canonical, flipping from Slate to HubSpot doesn’t require a single line of CRM-specific chart logic. The metrics recalculate on the spot. And for the exec who still wants raw numbers for a board deck—

_[Action: Click **Export CSV**]_

—one click gives them a clean, properly escaped CSV."

---

### 1:30–2:15 — Security & Reliability Engineering

_[Screen: Briefly show `docs/ARCHITECTURE.md` or ADR-002]_

"Making a dashboard look clean is the easy part. What actually matters in production is security and data integrity.

First, multi-tenancy is enforced by Postgres itself, not in my application routes. The web runtime uses `@supabase/ssr` JWT cookies and `security_invoker = true` views, with zero `service_role` keys anywhere in the app. Even if a route had a logic bug, the database blocks cross-tenant reads—which I verified with an adversarial Tenant B test.

Second, every CSV upload hits a Zod schema at the door so malformed rows never pollute the tables. And for HubSpot, I built an incremental watermark sync with a five-minute lookback buffer—specifically to absorb HubSpot’s search-index lag without dropping records or creating duplicates."

---

### 2:15–3:00 — The 100x Scaling Path

_[Screen: Scroll to the Scaling Path section of `docs/ARCHITECTURE.md`]_

"Since the next question is always, _'Okay, where does this break at scale?'_—here’s where the MVP stops and how it evolves.

Live SQL views and watermark polling are great up to a few hundred tenants and roughly a million transitions. Once you push past 10 million rows on velocity queries, you promote those views to Postgres Materialized Views—and eventually offload heavy analytical rollups to ClickHouse or BigQuery.

On the write side, past 500 active tenants, polling starts competing with HubSpot’s rate limits. That’s when you introduce HubSpot Webhooks feeding a durable worker queue like BullMQ or Inngest—and demote this exact watermark poller to a nightly reconciliation job so dropped webhooks self-heal. Same clean core, built to scale without a rewrite."
