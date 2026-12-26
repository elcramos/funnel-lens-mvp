import Link from "next/link";
import { redirect } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { FunnelCharts } from "@/components/FunnelCharts";
import { SlateUploadForm } from "@/components/SlateUploadForm";
import { HubSpotSyncButton } from "@/components/HubSpotSyncButton";
import { ExportCsvButton } from "@/components/ExportCsvButton";

type DashboardProps = {
  searchParams: Promise<{ source?: string }>;
};

const VALID_SOURCES = ["slate", "hubspot"] as const;

export default async function DashboardPage({ searchParams }: DashboardProps) {
  const supabase = await getSupabaseServerClient();

  // 1. Auth Guard: verify the user's JWT on the server
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 2. Sign-Out Server Action
  async function signOut() {
    "use server";
    const supabaseServer = await getSupabaseServerClient();
    await supabaseServer.auth.signOut();
    redirect("/login");
  }

  // 3. Read & validate the ?source= query param (Next.js 16 async searchParams)
  const { source } = await searchParams;
  const activeSource = VALID_SOURCES.includes(
    source as (typeof VALID_SOURCES)[number],
  )
    ? source
    : null;

  // 4. Build the 4 queries and conditionally chain .eq() if a source is selected
  let conversionQuery = supabase.from("v_funnel_conversion").select("*");
  let velocityQuery = supabase.from("v_funnel_velocity").select("*");
  let campaignsQuery = supabase
    .from("v_campaign_assisted_movement")
    .select("*")
    .limit(10);
  const lastSyncQuery = supabase
    .from("sync_logs")
    .select("synced_at")
    .eq("source_system", "hubspot")
    .eq("status", "success")
    .order("synced_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (activeSource) {
    conversionQuery = conversionQuery.eq("source_system", activeSource);
    velocityQuery = velocityQuery.eq("source_system", activeSource);
    campaignsQuery = campaignsQuery.eq("source_system", activeSource);
  }

  const [
    { data: conversion, error: cErr },
    { data: velocity, error: vErr },
    { data: campaigns, error: cmpErr },
    { data: lastSync, error: syncErr },
  ] = await Promise.all([
    conversionQuery,
    velocityQuery,
    campaignsQuery,
    lastSyncQuery,
  ]);

  if (cErr || vErr || cmpErr) {
    return (
      <main className="p-8 font-mono text-red-500">
        Error loading metrics:{" "}
        {cErr?.message || vErr?.message || cmpErr?.message}
      </main>
    );
  }

  if (syncErr) {
    console.error("Failed to load HubSpot sync status:", syncErr.message);
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <div className="max-w-5xl mx-auto space-y-10">
        <header className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              FunnelLens MVP
            </h1>
            <p className="text-slate-400 mt-1">
              CRM-Agnostic Funnel Conversion, Velocity &amp; 14-Day Assisted
              Attribution
            </p>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs text-slate-400 font-mono">
              {user.email}
            </span>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200"
              >
                Sign Out
              </button>
            </form>
          </div>
        </header>

        {/* Source Filter Navigation */}
        <nav className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider text-slate-500 mr-2">
            CRM Source:
          </span>
          {[
            { label: "All", value: null, href: "/" },
            { label: "Slate", value: "slate", href: "/?source=slate" },
            { label: "HubSpot", value: "hubspot", href: "/?source=hubspot" },
          ].map((tab) => {
            const isActive = activeSource === tab.value;
            return (
              <Link
                key={tab.label}
                href={tab.href}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-900 text-slate-400 hover:text-slate-100 border border-slate-800"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        <SlateUploadForm />
        <HubSpotSyncButton lastSyncedAt={lastSync?.synced_at ?? null} />

        <FunnelCharts conversion={conversion ?? []} velocity={velocity ?? []} />

        {/* Metric 1: Stage-to-Stage Conversion */}
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-emerald-400">
            1. Stage-to-Stage Conversion
          </h2>
          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-slate-400 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3 text-right">Prospects</th>
                  <th className="px-4 py-3 text-right">% of Top</th>
                  <th className="px-4 py-3 text-right">Step Conv.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {conversion?.map((row) => (
                  <tr
                    key={`${row.source_system}-${row.stage_order}`}
                    className="hover:bg-slate-900/50"
                  >
                    <td className="px-4 py-3 font-mono uppercase text-xs text-sky-400">
                      {row.source_system}
                    </td>
                    <td className="px-4 py-3 font-medium">{row.stage_name}</td>
                    <td className="px-4 py-3 text-right">
                      {row.prospect_count}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {row.pct_of_top_of_funnel}%
                    </td>
                    <td className="px-4 py-3 text-right">
                      {row.step_conversion_pct
                        ? `${row.step_conversion_pct}%`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Funnel Conversion</h2>
            <ExportCsvButton
              data={conversion ?? []}
              filename={`funnellens-conversion-${source ?? "all"}.csv`}
            />
          </div>
        </section>

        {/* Metric 2: Median Velocity */}
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-amber-400">
            2. Median Funnel Velocity (Days)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {velocity?.map((row) => (
              <div
                key={`${row.source_system}-${row.stage_order}-${row.transition_label}`}
                className="rounded-lg border border-slate-800 bg-slate-900/60 p-4"
              >
                <div className="text-xs font-mono uppercase text-sky-400">
                  {row.source_system}
                </div>
                <div className="text-sm text-slate-300 mt-1">
                  {row.transition_label}
                </div>
                <div className="text-2xl font-bold mt-2">
                  {row.median_days} days
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {row.transition_count} transitions
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Metric 3: 14-Day Assisted Movement */}
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-purple-400">
            3. 14-Day Campaign-Assisted Movement
          </h2>
          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-slate-400 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3">Campaign</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3 text-right">Touched</th>
                  <th className="px-4 py-3 text-right">14-Day Assisted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {campaigns?.map((row) => (
                  <tr
                    key={`${row.source_system}-${row.campaign_name}`}
                    className="hover:bg-slate-900/50"
                  >
                    <td className="px-4 py-3 font-medium">
                      {row.campaign_name}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-400">
                      {row.channel}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {row.touched_prospects}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-purple-300">
                      {row.assisted_advancements}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Campaign Conversion</h2>
            <ExportCsvButton
              data={campaigns ?? []}
              filename={`funnellens-campaigns-${source ?? "all"}.csv`}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
