import { getSupabaseServerClient } from "@/lib/supabase-server";

export default async function DashboardPage() {
  const supabase = getSupabaseServerClient();

  const [
    { data: conversion, error: cErr },
    { data: velocity, error: vErr },
    { data: campaigns, error: cmpErr },
  ] = await Promise.all([
    supabase.from("v_funnel_conversion").select("*"),
    supabase.from("v_funnel_velocity").select("*"),
    supabase.from("v_campaign_assisted_movement").select("*").limit(10),
  ]);

  if (cErr || vErr || cmpErr) {
    return (
      <main className="p-8 font-mono text-red-600">
        Error loading metrics:{" "}
        {cErr?.message || vErr?.message || cmpErr?.message}
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <div className="max-w-5xl mx-auto space-y-10">
        <header className="border-b border-slate-800 pb-4">
          <h1 className="text-3xl font-bold tracking-tight">FunnelLens MVP</h1>
          <p className="text-slate-400 mt-1">
            CRM-Agnostic Funnel Conversion, Velocity &amp; 14-Day Assisted
            Attribution
          </p>
        </header>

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
        </section>

        {/* Metric 2: Median Velocity */}
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-amber-400">
            2. Median Funnel Velocity (Days)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {velocity?.map((row) => (
              <div
                key={`${row.source_system}-${row.stage_order}`}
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
        </section>
      </div>
    </main>
  );
}
