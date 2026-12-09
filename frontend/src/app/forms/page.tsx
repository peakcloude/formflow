"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, formatDate, Form } from "@/lib/api";
import { Status } from "@/app/page";

export default function FormsPage() {
  const [forms, setForms] = useState<Form[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try {
      const list = await api<Form[]>("/api/forms");
      const detailed = await Promise.all(list.map(async (form) => {
        try { return await api<Form>(`/api/forms/${form.id}`); }
        catch { return form; }
      }));
      setForms(detailed); setError("");
    }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load forms"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => { void refresh(); }, 0); return () => window.clearTimeout(timer); }, [refresh]);
  return <>
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="eyebrow">WORKSPACE</p><h1 className="mt-2 text-3xl font-bold tracking-tight">All forms</h1><p className="mt-2 text-sm text-slate-500">Create, manage, and review your forms.</p></div><Link href="/forms/new" className="button-primary w-fit"><span className="text-lg leading-none">+</span> New form</Link></div>
    {error && <div className="notice-error mb-5">{error} <button className="ml-2 underline" onClick={() => void refresh()}>Retry</button></div>}
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {loading ? <p className="p-10 text-center text-sm text-slate-400">Loading forms…</p> : forms.length === 0 ? <div className="p-12 text-center"><h2 className="font-bold">No forms yet</h2><p className="mt-2 text-sm text-slate-500">Start by creating your first form.</p><Link href="/forms/new" className="button-primary mt-5">Create form</Link></div> :
        <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left"><thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-400"><tr><th className="px-6 py-4">Form</th><th className="px-4 py-4">Status</th><th className="px-4 py-4">Created</th><th className="px-4 py-4">Fields</th><th className="px-6 py-4 text-right">Manage</th></tr></thead><tbody className="divide-y divide-slate-100">{forms.map((form) => <tr key={form.id}><td className="px-6 py-4"><p className="font-semibold">{form.title}</p><p className="mt-1 max-w-sm truncate text-xs text-slate-500">{form.description || "No description"}</p></td><td className="px-4 py-4"><Status published={form.published} /></td><td className="px-4 py-4 text-sm text-slate-500">{formatDate(form.created_at)}</td><td className="px-4 py-4 text-sm text-slate-600">{form.fields?.length ?? 0}</td><td className="px-6 py-4 text-right"><Link className="font-semibold text-indigo-600 hover:text-indigo-700" href={`/forms/${form.id}`}>Open →</Link></td></tr>)}</tbody></table></div>}
    </div>
  </>;
}
