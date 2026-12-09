export type FieldType = "text" | "email" | "number";
export type FormField = { id: number; form_id: number; label: string; type: FieldType; required: boolean; options?: string[]; position: number };
export type Form = { id: number; title: string; description: string; published: boolean; created_at: string; published_at?: string | null; fields?: FormField[] };
export type Submission = { id: number; form_id: number; answers: Record<string, string | number | boolean | null>; submitted_at: string };

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000").replace(/\/$/, "");

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers },
      cache: "no-store",
    });
  } catch {
    throw new Error(`Could not reach FormFlow API at ${API_BASE}. Check that the backend is running.`);
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || `Request failed (${response.status})`);
  return data as T;
}

export const formatDate = (value?: string | null) => value
  ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value))
  : "—";
