"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SlateUploadForm() {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    setLoading(true);
    setStatus(null);

    try {
      const res = await fetch("/api/upload-slate", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setStatus(`Error: ${data.error}`);
      } else {
        setStatus(
          `Synced ${data.prospects} prospects & ${data.transitions} stage transitions.`,
        );
        form.reset();
        router.refresh(); // Re-runs Server Component queries without a full page reload
      }
    } catch {
      setStatus("Upload failed. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4"
    >
      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        Import Slate CSV:
      </span>
      <input
        type="file"
        name="file"
        accept=".csv"
        required
        className="text-xs text-slate-300 file:mr-3 file:rounded file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-200 hover:file:bg-slate-700"
      />
      <button
        type="submit"
        disabled={loading}
        className="rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white"
      >
        {loading ? "Uploading..." : "Upload & Sync"}
      </button>
      {status && (
        <span className="text-xs font-mono text-slate-300">{status}</span>
      )}
    </form>
  );
}
