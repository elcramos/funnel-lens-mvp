"use client";

import { useState, useTransition } from "react";
import { syncHubSpotAction } from "@/app/actions/sync-hubspot";

type Props = {
  lastSyncedAt: string | null;
};

export function HubSpotSyncButton({ lastSyncedAt }: Props) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function handleSync() {
    setMessage(null);
    startTransition(async () => {
      const result = await syncHubSpotAction();
      setMessage(result.message);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
      <span className="text-xs font-semibold uppercase tracking-wider text-sky-400">
        HubSpot API:
      </span>
      <button
        type="button"
        onClick={handleSync}
        disabled={isPending}
        className="rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white"
      >
        {isPending ? "Syncing..." : "Sync HubSpot"}
      </button>
      <span className="text-xs text-slate-400">
        Last sync:{" "}
        {lastSyncedAt ? new Date(lastSyncedAt).toLocaleString() : "Never"}
      </span>
      {message && (
        <span className="text-xs font-mono text-slate-200">{message}</span>
      )}
    </div>
  );
}
