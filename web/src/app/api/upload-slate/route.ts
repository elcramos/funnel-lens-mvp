import { NextResponse } from "next/server";
import { parse } from "csv-parse/sync";
import { z } from "zod";
import { getSupabaseServerClient } from "@/lib/supabase-server";

const SlateRowSchema = z
  .object({
    slate_ref_id: z.string().min(1, "Missing slate_ref_id"),
    inquiry_date: z.string().optional().default(""),
    app_started_date: z.string().optional().default(""),
    app_submitted_date: z.string().optional().default(""),
    accepted_date: z.string().optional().default(""),
    deposited_date: z.string().optional().default(""),
    enrolled_date: z.string().optional().default(""),
  })
  .passthrough();

const STAGE_MAP = [
  { key: "inquiry_date", name: "Inquiry", order: 1 },
  { key: "app_started_date", name: "Applied", order: 2 },
  { key: "applied_date", name: "Applied", order: 3 },
  { key: "admitted_date", name: "Admitted", order: 4 },
  { key: "deposited_date", name: "Enrolled", order: 5 },
  { key: "enrolled_date", name: "Enrolled", order: 6 },
] as const;

export async function POST(request: Request) {
  const supabase = await getSupabaseServerClient();

  // 1. Authenticate user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Resolve workspace_id on the server (never trust client input)
  const { data: membership, error: memErr } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  if (memErr || !membership) {
    return NextResponse.json(
      { error: "No workspace membership found" },
      { status: 403 },
    );
  }

  const workspaceId = membership.workspace_id;

  // 3. Parse CSV from FormData
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "No CSV file provided" },
      { status: 400 },
    );
  }

  const text = await file.text();
  let rawRows: Record<string, string>[];

  try {
    rawRows = parse(text, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
  } catch {
    return NextResponse.json({ error: "Invalid CSV format" }, { status: 400 });
  }

  // 4. Validate rows with Zod
  const validatedRows = [];
  for (let i = 0; i < rawRows.length; i++) {
    const result = SlateRowSchema.safeParse(rawRows[i]);
    if (!result.success) {
      return NextResponse.json(
        { error: `Row ${i + 2} invalid: ${result.error.issues[0].message}` },
        { status: 400 },
      );
    }
    validatedRows.push(result.data);
  }

  // 5. Upsert prospects
  const prospectPayloads = validatedRows.map((row) => ({
    workspace_id: workspaceId,
    source_system: "slate",
    external_id: row.slate_ref_id,
  }));

  const { data: upsertedProspects, error: pErr } = await supabase
    .from("prospects")
    .upsert(prospectPayloads, {
      onConflict: "workspace_id,source_system,external_id",
    })
    .select("id, external_id");

  if (pErr || !upsertedProspects) {
    return NextResponse.json(
      { error: pErr?.message || "Prospect upsert failed" },
      { status: 500 },
    );
  }

  const idByExternal = new Map(
    upsertedProspects.map((p) => [p.external_id, p.id]),
  );

  // 6. Unpivot and upsert stage transitions
  const transitions = [];
  for (const row of validatedRows) {
    const prospectId = idByExternal.get(row.slate_ref_id);
    if (!prospectId) continue;

    for (const stage of STAGE_MAP) {
      const dateVal = row[stage.key];
      if (typeof dateVal === "string" && dateVal.trim().length > 0) {
        transitions.push({
          workspace_id: workspaceId,
          prospect_id: prospectId,
          stage_name: stage.name,
          stage_order: stage.order,
          occurred_at: new Date(dateVal).toISOString(),
        });
      }
    }
  }

  if (transitions.length > 0) {
    const { error: tErr } = await supabase
      .from("stage_transitions")
      .upsert(transitions, { onConflict: "prospect_id,stage_order" });

    if (tErr) {
      return NextResponse.json({ error: tErr.message }, { status: 500 });
    }
  }

  return NextResponse.json({
    prospects: upsertedProspects.length,
    transitions: transitions.length,
  });
}
