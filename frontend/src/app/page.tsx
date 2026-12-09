"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, formatDate, Form } from "@/lib/api";

export default function Dashboard() {
  const [forms, setForms] = useState<Form[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try {
      const list = await api<Form[]>("/api/forms");
      const enriched = await Promise.all(list.map(async (form) => {
        try {
          const responses = await api<unknown[]>(`/api/forms/${form.id}/submissions`);
          return { ...form, responseCount: responses.length };
        } catch { return { ...form, responseCount: 0 }; }
      }));
      setForms(enriched);
      setError("");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load forms"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => { void refresh(); }, 0); return () => window.clearTimeout(timer); }, [refresh]);
  const published = forms.filter((form) => form.published).length;
  const responseCount = forms.reduce((total, form) => total + (form as Form & { responseCount?: number }).responseCount!, 0);

  return <>
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="eyebrow">OVERVIEW</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Good to see you</h1><p className="mt-2 text-sm text-slate-500">Here’s what’s happening with your forms.</p></div>
      <Link href="/forms/new" className="button-primary w-fit"> <span className="text-lg leading-none">+</span> Create a form</Link>
    </div>
    {error && <div className="notice-error mb-5">{error} <button className="ml-2 font-semibold underline" onClick={() => void refresh()}>Retry</button></div>}
    <div className="grid gap-4 sm:grid-cols-3">
      <StatCard label="Total forms" value={loading ? "—" : forms.length} hint="Across your workspace" icon="▤" />
      <StatCard label="Published forms" value={loading ? "—" : published} hint="Live and accepting responses" icon="↗" />
      <StatCard label="Total responses" value={loading ? "—" : responseCount} hint="Collected across all forms" icon="◌" />
    </div>
    <section className="mt-9 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div><h2 className="text-base font-bold">Recent forms</h2><p className="mt-1 text-xs text-slate-500">Your latest form activity</p></div>
        <Link href="/forms" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">View all forms <span aria-hidden="true">→</span></Link>
      </div>
      {loading ? <div className="px-6 py-12 text-center text-sm text-slate-400">Loading your forms…</div> : forms.length === 0 ? <div className="px-6 py-14 text-center"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-indigo-50 text-xl text-indigo-600">▤</span><h3 className="mt-4 font-bold">Your workspace is ready</h3><p className="mt-1 text-sm text-slate-500">Create your first form to start collecting responses.</p><Link href="/forms/new" className="button-primary mt-5">Create your first form</Link></div> :
        <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead><tr className="bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400"><th className="px-6 py-3">Form name</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Responses</th><th className="px-4 py-3">Created</th><th className="px-6 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{forms.slice(0, 6).map((form) => <tr key={form.id} className="hover:bg-slate-50/70"><td className="px-6 py-4"><Link href={`/forms/${form.id}`} className="font-semibold hover:text-indigo-600">{form.title}</Link><p className="mt-1 max-w-xs truncate text-xs text-slate-500">{form.description || "No description"}</p></td><td className="px-4 py-4"><Status published={form.published} /></td><td className="px-4 py-4 text-sm font-medium">{(form as Form & { responseCount?: number }).responseCount}</td><td className="px-4 py-4 text-sm text-slate-500">{formatDate(form.created_at)}</td><td className="px-6 py-4 text-right"><Link href={`/forms/${form.id}`} className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">Open →</Link></td></tr>)}</tbody></table></div>}
    </section>
  </>;
}

export function StatCard({ label, value, hint, icon }: { label: string; value: string | number; hint: string; icon: string }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-500">{label}</p><span className="grid size-9 place-items-center rounded-xl bg-indigo-50 text-lg text-indigo-600">{icon}</span></div><p className="mt-5 text-3xl font-bold tracking-tight">{value}</p><p className="mt-1 text-xs text-slate-400">{hint}</p></div>;
}
export function Status({ published }: { published: boolean }) { return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${published ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}><span className={`size-1.5 rounded-full ${published ? "bg-emerald-500" : "bg-slate-400"}`} />{published ? "Published" : "Draft"}</span>; }
