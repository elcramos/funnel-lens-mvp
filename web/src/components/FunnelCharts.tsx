"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";

export type ConversionRow = {
  source_system: string;
  stage_order: number;
  stage_name: string;
  prospect_count: number;
  pct_of_top_of_funnel: number;
  step_conversion_pct: number | null;
};

export type VelocityRow = {
  source_system: string;
  stage_order: number;
  transition_label: string;
  transition_count: number;
  median_days: number;
};

type FunnelChartsProps = {
  conversion: ConversionRow[];
  velocity: VelocityRow[];
};

const SOURCE_COLORS: Record<string, string> = {
  slate: "#10b981", // emerald-500
  hubspot: "#38bdf8", // sky-400
};

export function FunnelCharts({ conversion, velocity }: FunnelChartsProps) {
  const conversionData = conversion.map((row) => ({
    ...row,
    label: `${row.source_system.toUpperCase()}: ${row.stage_name}`,
  }));

  const velocityData = velocity.map((row) => ({
    ...row,
    label: `${row.source_system.toUpperCase()}: ${row.transition_label}`,
  }));

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Chart 1: Conversion Funnel */}
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-400 mb-4">
          Funnel Volume by Stage
        </h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={conversionData}
              layout="vertical"
              margin={{ top: 5, right: 24, left: 20, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#1e293b"
                horizontal={false}
              />
              <XAxis type="number" stroke="#94a3b8" fontSize={12} />
              <YAxis
                type="category"
                dataKey="label"
                stroke="#cbd5e1"
                fontSize={11}
                width={140}
              />
              <Tooltip
                cursor={{ fill: "#1e293b", opacity: 0.4 }}
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "0.5rem",
                  fontSize: "12px",
                }}
              />
              <Bar
                dataKey="prospect_count"
                name="Prospects"
                radius={[0, 4, 4, 0]}
              >
                {conversionData.map((entry, index) => (
                  <Cell
                    key={`conv-${index}`}
                    fill={SOURCE_COLORS[entry.source_system] ?? "#818cf8"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Median Velocity */}
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-400 mb-4">
          Median Days Between Stages
        </h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={velocityData}
              layout="vertical"
              margin={{ top: 5, right: 24, left: 20, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#1e293b"
                horizontal={false}
              />
              <XAxis type="number" stroke="#94a3b8" fontSize={12} unit="d" />
              <YAxis
                type="category"
                dataKey="label"
                stroke="#cbd5e1"
                fontSize={11}
                width={170}
              />
              <Tooltip
                cursor={{ fill: "#1e293b", opacity: 0.4 }}
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "0.5rem",
                  fontSize: "12px",
                }}
              />
              <Bar
                dataKey="median_days"
                name="Median Days"
                fill="#f59e0b"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
