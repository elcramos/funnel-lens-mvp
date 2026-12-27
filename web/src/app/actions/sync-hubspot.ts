"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { logEvent } from "@/lib/logger";

const HUBSPOT_STAGE_MAP: Record<string, { name: string; order: number }> = {
  lead: { name: "Lead", order: 1 },
  marketingqualifiedlead: { name: "MQL", order: 2 },
  salesqualifiedlead: { name: "SQL", order: 3 },
  opportunity: { name: "Opportunity", order: 3 },
  customer: { name: "Customer", order: 4 },
};

export async function syncHubSpotAction() {
  const startedAt = Date.now();
  const token = process.env.HUBSPOT_ACCESS_TOKEN;
  let workspaceId: string | undefined;

  if (!token) {
    return {
      ok: false,
      message: "Missing HUBSPOT_ACCESS_TOKEN in web/.env.local",
    };
  }

  const supabase = await getSupabaseServerClient();

  try {
    // 1. Authenticate user & resolve workspace_id on the server
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Unauthorized" };
    }

    const { data: membership } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership) {
      return { ok: false, message: "No workspace membership found" };
    }

    workspaceId = membership.workspace_id;

    // 2. Read the last successful watermark from sync_logs
    const { data: lastSync } = await supabase
      .from("sync_logs")
      .select("synced_at")
      .eq("workspace_id", workspaceId)
      .eq("source_system", "hubspot")
      .eq("status", "success")
      .order("synced_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // 3. Build HubSpot CRM Search API payload (incremental if watermark exists)
    const searchBody: Record<string, unknown> = {
      properties: [
        "firstname",
        "lastname",
        "lifecyclestage",
        "createdate",
        "lastmodifieddate",
      ],
      limit: 100,
    };

    if (lastSync?.synced_at) {
      const LOOKBACK_MS = 5 * 60 * 1000; // 5-min buffer for HubSpot search index lag
      const watermarkMs = String(
        new Date(lastSync.synced_at).getTime() - LOOKBACK_MS,
      );
      searchBody.filterGroups = [
        {
          filters: [
            {
              propertyName: "lastmodifieddate",
              operator: "GTE",
              value: watermarkMs,
            },
          ],
        },
      ];
    }

    const res = await fetch(
      "https://api.hubapi.com/crm/2026-09/objects/contacts/search",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(searchBody),
      },
    );

    if (!res.ok) {
      const errText = await res.text();
      await supabase.from("sync_logs").insert({
        workspace_id: workspaceId,
        source_system: "hubspot",
        status: "error",
        records_synced: 0,
      });
      logEvent("error", "hubspot_sync_failed", {
        workspace_id: workspaceId,
        status_code: res.status,
        duration_ms: Date.now() - startedAt,
      });
      return {
        ok: false,
        message: `HubSpot API ${res.status}: ${errText.slice(0, 140)}`,
      };
    }

    const payload = await res.json();
    const contacts = payload.results ?? [];

    // 4. Upsert modified prospects & stage transitions
    if (contacts.length > 0) {
      const prospectPayloads = contacts.map((c: { id: string }) => ({
        workspace_id: workspaceId,
        source_system: "hubspot",
        external_id: String(c.id),
      }));

      const { data: upserted, error: pErr } = await supabase
        .from("prospects")
        .upsert(prospectPayloads, {
          onConflict: "workspace_id,source_system,external_id",
        })
        .select("id, external_id");

      if (pErr || !upserted) {
        throw new Error(pErr?.message || "Prospect upsert failed");
      }

      const idByExternal = new Map(upserted.map((p) => [p.external_id, p.id]));
      const transitions = [];

      for (const contact of contacts) {
        const prospectId = idByExternal.get(String(contact.id));
        const rawStage = String(
          contact.properties?.lifecyclestage || "lead",
        ).toLowerCase();
        const mapped = HUBSPOT_STAGE_MAP[rawStage] ?? HUBSPOT_STAGE_MAP.lead;
        const occurredAt =
          contact.properties?.lastmodifieddate ||
          contact.properties?.createdate ||
          new Date().toISOString();

        if (prospectId) {
          transitions.push({
            workspace_id: workspaceId,
            prospect_id: prospectId,
            stage_name: mapped.name,
            stage_order: mapped.order,
            occurred_at: new Date(occurredAt).toISOString(),
          });
        }
      }

      if (transitions.length > 0) {
        const { error: tErr } = await supabase
          .from("stage_transitions")
          .upsert(transitions, { onConflict: "prospect_id,stage_order" });

        if (tErr) {
          throw new Error(tErr.message);
        }
      }
    }

    // 5. Log the sync watermark and refresh dashboard data
    await supabase.from("sync_logs").insert({
      workspace_id: workspaceId,
      source_system: "hubspot",
      status: "success",
      records_synced: contacts.length,
    });

    logEvent("info", "hubspot_sync_completed", {
      workspace_id: workspaceId,
      records_synced: contacts.length,
      duration_ms: Date.now() - startedAt,
    });

    revalidatePath("/");

    return {
      ok: true,
      message:
        contacts.length === 0
          ? "Up to date (0 modified contacts since last sync)."
          : `Synced ${contacts.length} HubSpot contacts.`,
    };
  } catch (err) {
    logEvent("error", "hubspot_sync_failed", {
      workspace_id: workspaceId,
      duration_ms: Date.now() - startedAt,
      error_message: err instanceof Error ? err.message : "Unknown error",
    });

    return {
      ok: false,
      message: err instanceof Error ? err.message : "HubSpot sync failed",
    };
  }
}
