"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { api, Form, FormField } from "@/lib/api";

export function PublicForm({ id }: { id: string }) {
  const [form, setForm] = useState<Form | null>(null);
  const [values, setValues] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  useEffect(() => { api<Form>(`/api/forms/${id}/published`).then(setForm).catch((e) => setError(e instanceof Error ? e.message : "Could not load this form")).finally(() => setLoading(false)); }, [id]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    const formFields = form?.fields || [];
    for (const field of formFields) {
      const value = values[field.id] ?? "";
      if (field.required && !value.trim()) { setError(`${field.label} is required.`); return; }
      if (field.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { setError(`Enter a valid email for ${field.label}.`); return; }
      if (field.type === "number" && value && !Number.isFinite(Number(value))) { setError(`Enter a valid number for ${field.label}.`); return; }
    }
    const answers: Record<string, string | number> = {};
    for (const field of formFields) {
      const value = values[field.id];
      if (value !== undefined && value !== "") answers[field.id] = field.type === "number" ? Number(value) : value;
    }
    try { setSending(true); await api(`/api/forms/${id}/submissions`, { method: "POST", body: JSON.stringify({ answers }) }); setSubmitted(true); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not submit your response"); }
    finally { setSending(false); }
  }

  if (loading) return <div className="public-page"><p className="text-sm text-slate-400">Loading form…</p></div>;
  if (error && !form) return <div className="public-page"><div className="panel w-full max-w-xl p-8 text-center"><h1 className="text-xl font-bold">Form unavailable</h1><p className="mt-2 text-sm text-slate-500">{error}</p><Link href="/" className="mt-5 inline-block text-sm font-semibold text-indigo-600">Go to FormFlow</Link></div></div>;
  if (submitted) return <div className="public-page"><div className="panel w-full max-w-xl p-10 text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 text-2xl text-emerald-600">✓</span><h1 className="mt-5 text-2xl font-bold">Response submitted</h1><p className="mt-2 text-sm text-slate-500">Thanks for filling out {form?.title}. Your response has been recorded.</p></div></div>;
  return <div className="public-page"><main className="w-full max-w-2xl"><div className="mb-5 flex items-center gap-2 text-sm font-bold"><span className="grid size-8 place-items-center rounded-lg bg-indigo-600 text-white">F</span>Form<span className="text-indigo-600">Flow</span></div><section className="panel overflow-hidden"><div className="h-2 bg-indigo-600"/><div className="p-6 sm:p-9"><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{form?.title}</h1>{form?.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-500">{form.description}</p>}<div className="my-6 border-t border-slate-100"/>
    <form onSubmit={submit} className="space-y-6">{(form?.fields || []).map((field: FormField) => <div key={field.id}><label htmlFor={`answer-${field.id}`} className="field-label !mt-0">{field.label}{field.required && <span className="ml-1 text-rose-500">*</span>}</label><input id={`answer-${field.id}`} type={field.type === "number" ? "number" : field.type} required={field.required} value={values[field.id] ?? ""} onChange={(e) => setValues((current) => ({ ...current, [field.id]: e.target.value }))} className="field-input" placeholder={field.type === "email" ? "name@example.com" : "Your answer"}/></div>)}{error && <div className="notice-error">{error}</div>}<button className="button-primary" disabled={sending}>{sending ? "Submitting…" : "Submit response"}</button></form></div></section><p className="mt-5 text-center text-xs text-slate-400">Powered by FormFlow</p></main></div>;
}
