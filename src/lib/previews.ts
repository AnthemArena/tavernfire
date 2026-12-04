// What a pasted link shows in a chat or a post: a title, a line of description, and a picture.
// Pure functions over the stored fields, so they can be tested without the network.
import { kindNoun } from "./share.ts";
import { getCategory, isCategoryId } from "./categories.ts";
import { rankFor } from "./xp.ts";

export const SITE_NAME = "Tavernfire";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://tavernfire.com";

export const DEFAULT_DESCRIPTION =
  "Light a fire with three sparks and get something for your table. A library of NPCs, locations, items and creatures written by people.";

export type Preview = { title: string; description: string; image: string | null };

/** "What creature fits all three?" */
export function fireQuestion(kind: string): string {
  const noun = kindNoun(kind);
  return noun ? `What ${noun} fits all three?` : "What fits all three?";
}

const text = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v.trim() : null);

/** The three sparks of a stored fire, or null if it is not a readable fire. */
export function sparksOf(fields: Record<string, unknown>): string[] | null {
  const s = fields.sparks;
  if (!Array.isArray(s) || s.length !== 3 || !s.every((x) => typeof x === "string" && x.trim() !== "")) return null;
  return s as string[];
}

/** The preview for a fire: its sparks as the title, the question and the top answer as the description. */
export function firePreview(id: string, fields: Record<string, unknown> | null): Preview | null {
  if (!fields || fields.moderation !== "ok") return null;
  const sparks = sparksOf(fields);
  if (!sparks) return null;
  const kind = isCategoryId(fields.kind) ? fields.kind : "";
  const lighter = text(fields.requesterName) ?? "someone";
  const question = fireQuestion(kind);
  const top = fields.topAnswer && typeof fields.topAnswer === "object" ? (fields.topAnswer as Record<string, unknown>) : null;
  const topName = text(top?.name);
  const count = typeof fields.answerCount === "number" ? fields.answerCount : 0;
  const parts = [`${question} Lit by ${lighter}.`];
  if (topName) parts.push(`Top answer: ${topName}.`);
  else if (count === 0) parts.push("No answers yet. Be the first.");
  return {
    title: `${sparks.join(", ")}${kind ? ` (${getCategory(kind).label})` : ""}`,
    description: parts.join(" "),
    image: `/og/fire/${encodeURIComponent(id)}`,
  };
}

/** The preview for a profile: the name and rank, and the start of the bio. */
export function profilePreview(fields: Record<string, unknown> | null): Preview | null {
  const name = text(fields?.displayName);
  if (!fields || !name) return null;
  const xp = typeof fields.xp === "number" && fields.xp > 0 ? fields.xp : 0;
  const bio = text(fields.bio);
  return {
    title: name,
    description: bio ? `${rankFor(xp).name} on Tavernfire. ${bio}` : `${rankFor(xp).name} on Tavernfire.`,
    image: null,
  };
}

/** Sparks and a line for the picture, kept short enough to fit. */
export function fireImageText(fields: Record<string, unknown> | null): { sparks: string[]; line: string; footer: string } | null {
  if (!fields || fields.moderation !== "ok") return null;
  const sparks = sparksOf(fields);
  if (!sparks) return null;
  const kind = isCategoryId(fields.kind) ? fields.kind : "";
  const lighter = text(fields.requesterName) ?? "someone";
  return {
    sparks: sparks.map((x) => (x.length > 22 ? `${x.slice(0, 21)}\u2026` : x)),
    line: fireQuestion(kind),
    footer: `Lit by ${lighter.length > 30 ? `${lighter.slice(0, 29)}\u2026` : lighter}`,
  };
}
