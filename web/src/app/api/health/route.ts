import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json(
      {
        status: "error",
        timestamp: new Date().toISOString(),
        checks: { supabase: "misconfigured" },
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/health`, {
      headers: { apikey: supabaseAnonKey },
      cache: "no-store",
    });

    const latencyMs = Date.now() - startedAt;

    if (!res.ok) {
      return NextResponse.json(
        {
          status: "degraded",
          timestamp: new Date().toISOString(),
          latency_ms: latencyMs,
          checks: { supabase: "unreachable" },
        },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      {
        status: "ok",
        timestamp: new Date().toISOString(),
        latency_ms: latencyMs,
        checks: { supabase: "ok" },
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        status: "error",
        timestamp: new Date().toISOString(),
        latency_ms: Date.now() - startedAt,
        checks: { supabase: "error" },
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
