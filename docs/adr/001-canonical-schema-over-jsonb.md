# ADR-001: Canonical 3-Table Schema vs. JSONB/EAV

## Context

Need to unify heterogeneous CRMs (Higher-Ed Slate CSV exports + B2B HubSpot REST API) into real-time conversion, velocity, and campaign-assisted attribution views.

## Decision

Normalize all sources into a strict 3-table relational schema (`prospects`, `stage_transitions`, `touchpoints`) enforced by Zod at ingestion.

## Alternatives Considered:

Raw JSONB document store (fast to ingest, but pushes schema-drift complexity into slow, brittle SQL queries) and Entity-Attribute-Value / EAV (notorious join overhead at scale).

## Consequences & Reversibility

Slightly higher upfront adapter work per CRM, in exchange for sub-50ms indexed SQL views and zero-cost cross-CRM comparisons. At 10M+ rows, append a raw JSONB landing table (Bronze layer) feeding these canonical tables (Silver/Gold).
