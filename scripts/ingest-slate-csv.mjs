import fs from 'fs';
import { parse } from 'csv-parse/sync';
import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const WORKSPACE_ID = '00000000-0000-0000-0000-000000000001';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const SOURCE = 'slate';
const STAGE_MAP = [
  { col: 'Inquiry_Date', name: 'Inquiry', order: 1 },
  { col: 'App_Started_Date', name: 'App Started', order: 2 },
  { col: 'App_Submitted_Date', name: 'Submitted', order: 3 },
  { col: 'Deposited_Date', name: 'Deposited', order: 4 },
];

async function run() {
  const raw = fs.readFileSync('data/mock-slate-export.csv', 'utf8');
  const records = parse(raw, { columns: true, skip_empty_lines: true });
  console.log(`Loaded ${records.length} CSV rows...`);

  // 1. Upsert Prospects
  const prospectRows = records.map((r) => ({
    workspace_id: WORKSPACE_ID,
    source_system: SOURCE,
    external_id: r.Slate_Ref_ID,
    cohort: r.Entry_Term,
    segment: r.Program_Interest,
  }));

  const { data: prospects, error: pErr } = await supabase
    .from('prospects')
    .upsert(prospectRows, { onConflict: 'workspace_id,source_system,external_id' })
    .select('id, external_id');
  if (pErr) throw pErr;

  const prospectMap = new Map(prospects.map((p) => [p.external_id, p.id]));

  // 2. Upsert Unique Campaigns
  const uniqueCamps = new Map();
  for (const r of records) {
    const key = `${r.Campaign_Name}|${r.Channel}`;
    if (!uniqueCamps.has(key)) {
      uniqueCamps.set(key, {
        workspace_id: WORKSPACE_ID,
        source_system: SOURCE,
        campaign_name: r.Campaign_Name,
        channel: r.Channel,
      });
    }
  }

  const { data: campaigns, error: cErr } = await supabase
    .from('campaigns')
    .upsert([...uniqueCamps.values()], { onConflict: 'workspace_id,source_system,campaign_name,channel' })
    .select('id, campaign_name, channel');
  if (cErr) throw cErr;

  const campaignMap = new Map(
    campaigns.map((c) => [`${c.campaign_name}|${c.channel}`, c.id])
  );

  // 3. Unpivot Wide Dates -> Immutable stage_transitions + touchpoints
  const transitions = [];
  const touchpoints = [];

  for (const r of records) {
    const prospect_id = prospectMap.get(r.Slate_Ref_ID);
    for (const s of STAGE_MAP) {
      if (r[s.col]) {
        transitions.push({
          prospect_id,
          stage_name: s.name,
          stage_order: s.order,
          occurred_at: r[s.col],
          workspace_id: WORKSPACE_ID,
        });
      }
    }
    if (r.Touchpoint_Date) {
      touchpoints.push({
        prospect_id,
        campaign_id: campaignMap.get(`${r.Campaign_Name}|${r.Channel}`),
        action_type: 'campaign_touch',
        occurred_at: r.Touchpoint_Date,
        workspace_id: WORKSPACE_ID,
      });
    }
  }

  const { error: tErr } = await supabase
    .from('stage_transitions')
    .upsert(transitions, { onConflict: 'prospect_id,stage_name,occurred_at', ignoreDuplicates: true });
  if (tErr) throw tErr;

  const { error: tpErr } = await supabase
    .from('touchpoints')
    .upsert(touchpoints, { onConflict: 'prospect_id,campaign_id,action_type,occurred_at', ignoreDuplicates: true });
  if (tpErr) throw tpErr;

  console.log(`Synced ${prospects.length} prospects, ${transitions.length} stage transitions, ${touchpoints.length} touchpoints.`);
}

run().catch((err) => {
  console.error('Ingestion failed:', err.message);
  process.exit(1);
});