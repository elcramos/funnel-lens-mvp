import { redirect } from 'next/navigation';
import { getSupabaseServerClient } from '@/lib/supabase-server';

export default function LoginPage() {
  async function signIn(formData: FormData) {
    'use server';
    const email = String(formData.get('email'));
    const password = String(formData.get('password'));

    const supabase = await getSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      redirect(`/login?error=${encodeURIComponent(error.message)}`);
    }
    redirect('/');
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <form action={signIn} className="w-full max-w-sm space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="text-xl font-bold">Sign in to FunnelLens</h1>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Email</label>
          <input name="email" type="email" required className="w-full rounded bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Password</label>
          <input name="password" type="password" required className="w-full rounded bg-slate-950 border border-slate-700 px-3 py-2 text-sm" />
        </div>
        <button type="submit" className="w-full rounded bg-emerald-600 hover:bg-emerald-500 py-2 text-sm font-semibold">
          Sign In
        </button>
      </form>
    </main>
  );
}