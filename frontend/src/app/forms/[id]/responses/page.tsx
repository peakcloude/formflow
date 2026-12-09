import { Suspense } from "react";
import { connection } from "next/server";
import { ResponseList } from "@/components/response-list";

export default function ResponsesPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p className="py-12 text-center text-slate-400">Loading responses…</p>}><ResponsesContent params={params} /></Suspense>;
}

async function ResponsesContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  return <ResponseList id={id} />;
}
