"use client";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-8">
      <div className="max-w-md w-full rounded-xl border border-red-900/60 bg-slate-900 p-6 space-y-4">
        <h2 className="text-lg font-bold text-red-400">Something went wrong</h2>
        <p className="text-sm text-slate-300 font-mono break-words">
          {error.message || "Unable to load funnel metrics."}
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="rounded bg-slate-800 hover:bg-slate-700 px-4 py-2 text-xs font-semibold text-white"
        >
          Try Again
        </button>
      </div>
    </main>
  );
}
