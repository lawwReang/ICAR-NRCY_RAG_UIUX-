// ─── Shared Types ───────────────────────────────────────────────────────────
// Wire these up to whatever shapes your real backend returns.

export interface DocType {
  id: string;
  title: string;
  authors: string;
  publication: string;
  year: number;
  category: string;
  abstract: string;
  chunks?: string[]; // optional — only populated when expanded
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Omit<DocType, "chunks">[];
}

export interface Note {
  id: string;
  title: string;
  content: string;
  date: string;
}

// ─── API helpers ─────────────────────────────────────────────────────────────
// Replace the BASE_URL with your backend origin, or set NEXT_PUBLIC_API_URL
// in your .env.local file.

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

/**
 * POST /api/chat
 * Body:   { message: string; history: Message[] }
 * Returns { content: string; sources: Omit<DocType,"chunks">[] }
 */
export async function sendChatMessage(
  message: string,
  history: Message[]
): Promise<{ content: string; sources: Omit<DocType, "chunks">[] }> {
  const res = await fetch(`${BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history }),
  });
  if (!res.ok) throw new Error(`Chat API error: ${res.status}`);
  return res.json();
}

/**
 * GET /api/documents?search=&category=
 * Returns DocType[]
 */
export async function fetchDocuments(
  search = "",
  category = ""
): Promise<DocType[]> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (category && category !== "All Categories") params.set("category", category);
  const res = await fetch(`${BASE_URL}/api/documents?${params}`);
  if (!res.ok) throw new Error(`Documents API error: ${res.status}`);
  return res.json();
}

/**
 * POST /api/documents
 * Body: FormData  (file + metadata fields)
 * Returns { success: boolean; document: DocType }
 */
export async function uploadDocument(
  formData: FormData
): Promise<{ success: boolean; document: DocType }> {
  const res = await fetch(`${BASE_URL}/api/documents`, {
    method: "POST",
    body: formData, // let the browser set multipart/form-data boundary
  });
  if (!res.ok) throw new Error(`Upload API error: ${res.status}`);
  return res.json();
}
