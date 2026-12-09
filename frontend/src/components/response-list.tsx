"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, formatDate, Form, FormField, Submission } from "@/lib/api";

export function ResponseList({ id }: { id: string }) {
  const [form, setForm] = useState<Form | null>(null);
  const [fields, setFields] = useState<FormField[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([api<Form>(`/api/forms/${id}`), api<Submission[]>(`/api/forms/${id}/submissions`)]).then(([formData, entries]) => { setForm(formData); setFields(formData.fields || []); setSubmissions(entries); }).catch((e) => setError(e instanceof Error ? e.message : "Could not load responses")).finally(() => setLoading(false));
  }, [id]);
  return <>
    <Link href={`/forms/${id}`} className="text-sm font-medium text-slate-500 hover:text-indigo-600">← Back to form</Link>
    <div className="mb-7 mt-5"><p className="eyebrow">RESPONSES</p><h1 className="mt-2 text-3xl font-bold tracking-tight">{form?.title || "Form responses"}</h1><p className="mt-2 text-sm text-slate-500">{submissions.length} {submissions.length === 1 ? "response" : "responses"} received</p></div>
    {error && <div className="notice-error mb-5">{error}</div>}
    {loading ? <div className="panel p-10 text-center text-sm text-slate-400">Loading responses…</div> : submissions.length === 0 ? <div className="panel p-12 text-center"><span className="mx-auto grid size-12 place-items-center rounded-xl bg-indigo-50 text-xl text-indigo-600">◌</span><h2 className="mt-4 font-bold">No responses yet</h2><p className="mt-1 text-sm text-slate-500">Responses will appear here when someone submits your form.</p></div> : <div className="space-y-4">{submissions.map((submission, index) => <article key={submission.id} className="panel p-5 sm:p-6"><div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4"><div><p className="text-sm font-bold">Response {submissions.length - index}</p><p className="mt-1 text-xs text-slate-400">Submitted {formatDate(submission.submitted_at)}</p></div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Complete</span></div><dl className="grid gap-4 sm:grid-cols-2">{fields.map((field) => <div key={field.id}><dt className="text-xs font-semibold text-slate-400">{field.label}</dt><dd className="mt-1 break-words text-sm font-medium">{submission.answers[field.id] === undefined || submission.answers[field.id] === null || submission.answers[field.id] === "" ? <span className="font-normal text-slate-400">No answer</span> : String(submission.answers[field.id])}</dd></div>)}</dl></article>)}</div>}
  </>;
}
