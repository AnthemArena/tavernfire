// Reads one public document for link previews, on the server, through Firestore's web address
// (no sign-in, so the security rules apply exactly as they do to a stranger: hidden things are refused).

type Wire = Record<string, unknown>;

/** Turn Firestore's typed values ({ stringValue: "x" }) into plain ones. */
export function decodeValue(v: unknown): unknown {
  if (typeof v !== "object" || v === null) return null;
  const w = v as Wire;
  if ("stringValue" in w) return w.stringValue;
  if ("integerValue" in w) return Number(w.integerValue);
  if ("doubleValue" in w) return Number(w.doubleValue);
  if ("booleanValue" in w) return w.booleanValue;
  if ("timestampValue" in w) return w.timestampValue;
  if ("nullValue" in w) return null;
  if ("arrayValue" in w) {
    const values = (w.arrayValue as { values?: unknown[] }).values ?? [];
    return values.map(decodeValue);
  }
  if ("mapValue" in w) return decodeFields((w.mapValue as { fields?: Wire }).fields);
  return null;
}

export function decodeFields(fields: Wire | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields ?? {})) out[k] = decodeValue(v);
  return out;
}

/** The document's fields, or null if it is missing, hidden from strangers, or the read fails. */
export async function readPublicDoc(path: string): Promise<Record<string, unknown> | null> {
  const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!project) return null;
  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/${path}`,
      { signal: AbortSignal.timeout(4000) },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { fields?: Wire };
    return decodeFields(json.fields);
  } catch {
    return null;
  }
}
