"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { api, FieldType, Form, FormField } from "@/lib/api";
import { Status } from "@/app/page";

type DraftField = { key: string; id?: number; label: string; type: FieldType; required: boolean };
const types: { type: FieldType; label: string; hint: string }[] = [
  { type: "text", label: "Short text", hint: "A single line of text" },
  { type: "email", label: "Email", hint: "An email address" },
  { type: "number", label: "Number", hint: "A numeric value" },
];

export function FormEditor({ formId }: { formId?: string }) {
  const id = formId;
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fields, setFields] = useState<DraftField[]>([]);
  const [savedForm, setSavedForm] = useState<Form | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!id) return;
    api<Form>(`/api/forms/${id}`).then((form) => {
      setSavedForm(form); setTitle(form.title); setDescription(form.description || "");
      setFields((form.fields || []).map((field) => ({ key: `field-${field.id}`, id: field.id, label: field.label, type: field.type, required: field.required })));
    }).catch((e) => setError(e instanceof Error ? e.message : "Could not load form")).finally(() => setLoading(false));
  }, [id]);

  function addField(type: FieldType) {
    if (savedForm?.published) return;
    setFields((current) => [...current, { key: `new-${Date.now()}-${Math.random()}`, label: "", type, required: false }]);
  }
  function updateField(key: string, patch: Partial<DraftField>) { setFields((current) => current.map((field) => field.key === key ? { ...field, ...patch } : field)); }

  async function save(event?: FormEvent) {
    event?.preventDefault();
    setError(""); setNotice("");
    if (!title.trim()) { setError("Add a title before saving."); return; }
    if (!fields.length) { setError("Add at least one field before saving."); return; }
    if (fields.some((field) => !field.label.trim())) { setError("Every field needs a label."); return; }
    setSaving(true);
    try {
      let formId = id;
      let currentFields = fields;
      if (!formId) {
        const created = await api<Form>("/api/forms", { method: "POST", body: JSON.stringify({ title: title.trim(), description }) });
        formId = String(created.id);
        for (let i = 0; i < currentFields.length; i++) {
          const draft = currentFields[i];
          const saved = await api<FormField>(`/api/forms/${formId}/fields`, { method: "POST", body: JSON.stringify({ label: draft.label.trim(), type: draft.type, required: draft.required, position: i }) });
          currentFields = currentFields.map((field) => field.key === draft.key ? { ...field, id: saved.id } : field);
        }
        setFields(currentFields);
        router.replace(`/forms/${formId}`);
      } else {
        const original = savedForm?.fields || [];
        for (const field of original) if (!currentFields.some((draft) => draft.id === field.id)) {
          await api(`/api/forms/${formId}/fields/${field.id}`, { method: "DELETE" });
        }
        for (let i = 0; i < currentFields.length; i++) {
          const draft = currentFields[i];
          if (!draft.id) {
            const added = await api<FormField>(`/api/forms/${formId}/fields`, { method: "POST", body: JSON.stringify({ label: draft.label.trim(), type: draft.type, required: draft.required, position: i }) });
            currentFields = currentFields.map((field) => field.key === draft.key ? { ...field, id: added.id } : field);
          } else if (draft.label.trim() !== original.find((field) => field.id === draft.id)?.label || draft.required !== original.find((field) => field.id === draft.id)?.required) {
            await api(`/api/forms/${formId}/fields/${draft.id}`, { method: "DELETE" });
            const added = await api<FormField>(`/api/forms/${formId}/fields`, { method: "POST", body: JSON.stringify({ label: draft.label.trim(), type: draft.type, required: draft.required, position: i }) });
            currentFields = currentFields.map((field) => field.key === draft.key ? { ...field, id: added.id } : field);
          }
        }
        setFields(currentFields);
      }
      const latest = await api<Form>(`/api/forms/${formId}`);
      setSavedForm(latest);
      setNotice("Your form has been saved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save form"); }
    finally { setSaving(false); }
  }

  async function publish() {
    if (!id) return;
    try { setSaving(true); setError(""); const published = await api<Form>(`/api/forms/${id}/publish`, { method: "POST", body: "{}" }); setSavedForm(published); setNotice("Your form is live and ready to share."); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not publish form"); }
    finally { setSaving(false); }
  }

  if (loading) return <p className="py-16 text-center text-sm text-slate-400">Loading form…</p>;
  return <>
    <div className="mb-7"><Link href="/forms" className="text-sm font-medium text-slate-500 hover:text-indigo-600">← All forms</Link><div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="eyebrow">FORM BUILDER</p><h1 className="mt-2 text-3xl font-bold tracking-tight">{id ? "Edit your form" : "Create a form"}</h1><p className="mt-2 text-sm text-slate-500">Set up your questions and collect the answers you need.</p></div>{savedForm && <Status published={savedForm.published} />}</div></div>
    {error && <div className="notice-error mb-5">{error}</div>}{notice && <div className="notice-success mb-5">{notice}</div>}
    <form onSubmit={save} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_290px]">
      <div className="space-y-5">
        <section className="panel p-5 sm:p-7"><div className="mb-6"><p className="eyebrow">FORM DETAILS</p><h2 className="mt-1 text-lg font-bold">Give your form a name</h2>{id && !savedForm?.published && <p className="mt-2 text-xs text-slate-500">Title and description are read-only after creation; the current backend API does not yet support changing them.</p>}</div><label className="field-label" htmlFor="form-title">Form title</label><input id="form-title" className="field-input" placeholder="e.g. Customer feedback" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} disabled={Boolean(id) || savedForm?.published} /><label className="field-label mt-5" htmlFor="form-description">Description <span className="font-normal text-slate-400">(optional)</span></label><textarea id="form-description" className="field-input min-h-24 resize-y" placeholder="Tell people what this form is for…" value={description} onChange={(e) => setDescription(e.target.value)} disabled={Boolean(id) || savedForm?.published} /></section>
        <section className="panel p-5 sm:p-7"><div className="mb-5 flex items-center justify-between"><div><p className="eyebrow">QUESTIONS</p><h2 className="mt-1 text-lg font-bold">Form fields <span className="font-medium text-slate-400">({fields.length})</span></h2></div></div>
          {fields.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-5 py-10 text-center"><span className="text-xl text-slate-400">＋</span><p className="mt-2 text-sm font-semibold">No fields added</p><p className="mt-1 text-xs text-slate-500">Choose a field type from the right to get started.</p></div> : <div className="space-y-3">{fields.map((field, index) => <div key={field.key} className="rounded-xl border border-slate-200 p-4"><div className="mb-3 flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">FIELD {String(index + 1).padStart(2, "0")} · {types.find((t) => t.type === field.type)?.label}</span>{!savedForm?.published && <button type="button" onClick={() => setFields((items) => items.filter((item) => item.key !== field.key))} className="text-xs font-semibold text-rose-500 hover:text-rose-700">Remove</button>}</div><label className="sr-only" htmlFor={`label-${field.key}`}>Field label</label><input id={`label-${field.key}`} className="field-input" placeholder="Type your question here" value={field.label} onChange={(e) => updateField(field.key, { label: e.target.value })} disabled={savedForm?.published} /><div className="mt-3 flex items-center justify-between"><span className="text-xs text-slate-400">{field.type === "number" ? "123" : field.type === "email" ? "name@example.com" : "Short answer"}</span><label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600"><input type="checkbox" checked={field.required} onChange={(e) => updateField(field.key, { required: e.target.checked })} disabled={savedForm?.published} className="size-4 rounded border-slate-300 accent-indigo-600" />Required</label></div></div>)}</div>}
        </section>
      </div>
      <aside className="space-y-5 lg:sticky lg:top-6"><section className="panel p-5"><p className="eyebrow">ADD A QUESTION</p><h2 className="mt-1 text-base font-bold">Choose field type</h2><div className="mt-4 space-y-2">{types.map(({ type, label, hint }) => <button key={type} type="button" disabled={savedForm?.published} onClick={() => addField(type)} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-indigo-200 hover:bg-indigo-50/50 disabled:cursor-not-allowed disabled:opacity-50"><span className="grid size-9 place-items-center rounded-lg bg-slate-100 text-sm font-bold text-slate-600">{type === "number" ? "123" : type === "email" ? "@" : "T"}</span><span><span className="block text-sm font-semibold">{label}</span><span className="mt-0.5 block text-xs text-slate-400">{hint}</span></span><span className="ml-auto text-lg text-slate-400">+</span></button>)}</div></section>
        <section className="panel p-5"><p className="text-sm font-bold">Ready to go?</p><p className="mt-1 text-xs leading-5 text-slate-500">Save your changes, then publish to make the form available to visitors.</p><button className="button-primary mt-4 w-full" type="submit" disabled={saving || savedForm?.published}>{saving ? "Saving…" : "Save form"}</button>{id && !savedForm?.published && <button className="button-secondary mt-2 w-full" type="button" onClick={publish} disabled={saving}>Publish form</button>}{savedForm?.published && <Link className="button-secondary mt-2 w-full" href={`/f/${id}`}>Open public form</Link>}{savedForm && <Link className="mt-3 block text-center text-xs font-semibold text-indigo-600 hover:underline" href={`/forms/${id}/responses`}>View responses →</Link>}</section>
      </aside>
    </form>
  </>;
}
