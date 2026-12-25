import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);

const WORKSPACE_ID = "00000000-0000-0000-0000-000000000001";
const SOURCE = "hubspot";

const HUBSPOT_STAGES = [
  {
    key: "lead",
    dateProp: "hs_lifecyclestage_lead_date",
    name: "Lead",
    order: 1,
  },
  {
    key: "marketingqualifiedlead",
    dateProp: "hs_lifecyclestage_marketingqualifiedlead_date",
    name: "MQL",
    order: 2,
  },
  {
    key: "opportunity",
    dateProp: "hs_lifecyclestage_opportunity_date",
    name: "Opportunity",
    order: 3,
  },
  {
    key: "customer",
    dateProp: "hs_lifecyclestage_customer_date",
    name: "Customer",
    order: 4,
  },
];

const PROPERTIES = [
  "createdate",
  "lifecyclestage",
  "industry",
  "hs_analytics_source",
  ...HUBSPOT_STAGES.map((s) => s.dateProp),
].join(",");

async function fetchWithRetry(url, retries = 3) {
  for (let attempt = 0; attempt < retries; attempt++) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${process.env.HUBSPOT_ACCESS_TOKEN}` },
    });
    if (res.status === 429) {
      const waitMs = 1000 * (attempt + 1);
      console.warn(`Rate limited (429). Retrying in ${waitMs}ms...`);
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    if (!res.ok)
      throw new Error(`HubSpot API error ${res.status}: ${await res.text()}`);
    return res.json();
  }
  throw new Error("Max retries exceeded for HubSpot API.");
}

async function fetchAllContacts() {
  const contacts = [];
  let after = null;

  do {
    const url = new URL("https://api.hubapi.com/crm/2026-09/objects/contacts");
    url.searchParams.set("limit", "100");
    url.searchParams.set("properties", PROPERTIES);
    if (after) url.searchParams.set("after", after);

    const page = await fetchWithRetry(url.toString());
    contacts.push(...(page.results || []));
    after = page.paging?.next?.after || null;
  } while (after);

  return contacts;
}

async function run() {
  const contacts = await fetchAllContacts();
  console.log(`Fetched ${contacts.length} contacts from live HubSpot Sandbox.`);

  // 1. Upsert Prospects into Canonical Schema
  const prospectRows = contacts.map((c) => {
    const created = c.properties.createdate
      ? new Date(c.properties.createdate)
      : new Date();
    const cohort = `Q${Math.floor(created.getUTCMonth() / 3) + 1}-${created.getUTCFullYear()}`;
    return {
      workspace_id: WORKSPACE_ID,
      source_system: SOURCE,
      external_id: String(c.id),
      cohort,
      segment: c.properties.industry || "General",
    };
  });

  const { data: prospects, error: pErr } = await supabase
    .from("prospects")
    .upsert(prospectRows, {
      onConflict: "workspace_id,source_system,external_id",
    })
    .select("id, external_id");
  if (pErr) throw pErr;

  const prospectMap = new Map(prospects.map((p) => [p.external_id, p.id]));

  // 2. Normalize Lifecycle Stages into Immutable stage_transitions
  const transitions = [];
  for (const c of contacts) {
    const prospect_id = prospectMap.get(String(c.id));
    const currentStageKey = c.properties.lifecyclestage || "lead";
    const maxOrder =
      HUBSPOT_STAGES.find((s) => s.key === currentStageKey)?.order || 1;
    const baseTime = new Date(c.properties.createdate || Date.now()).getTime();

    for (const stage of HUBSPOT_STAGES) {
      if (stage.order <= maxOrder) {
        // Use native HubSpot timestamp if present; otherwise deterministic offset from createdate
        const occurredAt = c.properties[stage.dateProp]
          ? new Date(c.properties[stage.dateProp]).toISOString()
          : new Date(baseTime + (stage.order - 1) * 5 * 86400000).toISOString();

        transitions.push({
          workspace_id: WORKSPACE_ID,
          prospect_id,
          stage_name: stage.name,
          stage_order: stage.order,
          occurred_at: occurredAt,
        });
      }
    }
  }

  const { error: tErr } = await supabase
    .from("stage_transitions")
    .upsert(transitions, {
      onConflict: "prospect_id,stage_name,occurred_at",
      ignoreDuplicates: true,
    });
  if (tErr) throw tErr;

  console.log(
    `Synced ${prospects.length} HubSpot prospects and ${transitions.length} stage transitions.`,
  );
}

run().catch((err) => {
  console.error("HubSpot sync failed:", err.message);
  process.exit(1);
});
