export default function DashboardLoading() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <div className="max-w-5xl mx-auto space-y-8 animate-pulse">
        <div className="h-10 w-64 rounded bg-slate-800" />
        <div className="flex gap-3">
          <div className="h-9 w-20 rounded bg-slate-800" />
          <div className="h-9 w-20 rounded bg-slate-800" />
          <div className="h-9 w-24 rounded bg-slate-800" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 rounded-lg bg-slate-900 border border-slate-800" />
          <div className="h-72 rounded-lg bg-slate-900 border border-slate-800" />
        </div>
        <div className="h-48 rounded-lg bg-slate-900 border border-slate-800" />
      </div>
    </main>
  );
}
