import { Suspense } from "react";
import { connection } from "next/server";
import { PublicForm } from "@/components/public-form";

export default function PublicFormPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<div className="public-page"><p>Loading form…</p></div>}><PublicFormContent params={params} /></Suspense>;
}

async function PublicFormContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  return <PublicForm id={id} />;
}
