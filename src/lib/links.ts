// Optional social links on a profile. Web addresses only, https only, a few known places.
// Keep the keys and the length in step with validLinks in firestore.rules.

export type Links = { kofi?: string; twitter?: string; bluesky?: string; website?: string };

export const LINK_KEYS = ["kofi", "twitter", "bluesky", "website"] as const;
export type LinkKey = (typeof LINK_KEYS)[number];

export const LINK_LABELS: Record<LinkKey, string> = {
  kofi: "Ko-fi",
  twitter: "X",
  bluesky: "Bluesky",
  website: "Website",
};

export const LINK_MAX = 200;

export class LinkError extends Error {}

/**
 * One address cleaned up for saving: spaces trimmed, "https://" added when missing, and a
 * real https address with a dot in the host and no login in it. Empty means "no link".
 */
export function cleanLink(raw: string, label: string): string | null {
  const text = raw.trim();
  if (text === "") return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new LinkError(`${label}: that doesn't look like a web address.`);
  }
  if (url.protocol !== "https:") throw new LinkError(`${label}: the address must start with https://`);
  if (!url.hostname.includes(".") || url.username || url.password) {
    throw new LinkError(`${label}: that doesn't look like a web address.`);
  }
  const out = url.toString();
  if (out.length > LINK_MAX) throw new LinkError(`${label}: that address is too long.`);
  return out;
}

/** All four fields cleaned; blank ones are left out. */
export function cleanLinks(raw: Partial<Record<LinkKey, string>>): Links {
  const out: Links = {};
  for (const key of LINK_KEYS) {
    const clean = cleanLink(raw[key] ?? "", LINK_LABELS[key]);
    if (clean) out[key] = clean;
  }
  return out;
}

/** The links read from a profile document, keeping only well-formed https ones. */
export function readLinks(value: unknown): Links {
  const out: Links = {};
  if (typeof value !== "object" || value === null) return out;
  for (const key of LINK_KEYS) {
    const v = (value as Record<string, unknown>)[key];
    if (typeof v === "string" && v.startsWith("https://") && v.length <= LINK_MAX) out[key] = v;
  }
  return out;
}
