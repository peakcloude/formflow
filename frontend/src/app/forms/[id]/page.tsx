import { Suspense } from "react";
import { connection } from "next/server";
import { FormEditor } from "@/components/form-editor";
export default function EditFormPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p className="py-12 text-center text-slate-400">Loading form…</p>}><EditFormContent params={params} /></Suspense>;
}

async function EditFormContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  return <FormEditor formId={id} />;
}
