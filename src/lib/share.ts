// What "Share" sends for an answer: its name, its idea, who made it, and a link back.

export function shareText(a: { name: string; concept: string; authorName: string | null }, url: string): string {
  const by = a.authorName ?? "someone";
  return `${a.name}\n${a.concept}\n\nby ${by} on Tavernfire\n${url}`;
}

export function answerUrl(origin: string, requestId: string, entryId: string): string {
  return `${origin}/fires/${requestId}#entry-${entryId}`;
}

/** "NPC", "location", ... for the question a shared fire asks. */
export function kindNoun(kind: string): string | null {
  switch (kind) {
    case "npc":
      return "NPC";
    case "location":
      return "location";
    case "item":
      return "item";
    case "creature":
      return "creature";
    default:
      return null;
  }
}

export function fireUrl(origin: string, requestId: string): string {
  return `${origin}/fires/${requestId}`;
}

/** The places a link can be shared to, each opening a pre-filled post in a new tab. */
export type SharePlace = "bluesky" | "x" | "reddit";

export const SHARE_PLACE_LABELS: Record<SharePlace, string> = {
  bluesky: "Bluesky",
  x: "X",
  reddit: "Reddit",
};

/** The address that opens a pre-filled post (the person still has to press Post). `post` is the short text, without the link. */
export function shareIntentUrl(place: SharePlace, post: string, url: string): string {
  const enc = encodeURIComponent;
  switch (place) {
    case "bluesky":
      return `https://bsky.app/intent/compose?text=${enc(`${post}\n${url}`)}`;
    case "x":
      return `https://x.com/intent/post?text=${enc(post)}&url=${enc(url)}`;
    case "reddit":
      return `https://www.reddit.com/submit?url=${enc(url)}&title=${enc(post)}`;
  }
}

/** The start of an idea for a post: the whole thing if short, else cut at a word with an ellipsis. */
export function teaser(text: string, max = 120): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  const at = cut.lastIndexOf(" ");
  const head = (at > max / 2 ? cut.slice(0, at) : cut).replace(/[\s,;:.\-\u2013\u2014]+$/, "");
  return `${head}\u2026`;
}

/** The short post for an answer: its name, the start of the idea, and who made it. One line. */
export function answerPost(name: string, concept: string, authorName: string | null): string {
  return `${name}: ${teaser(concept)} (by ${authorName ?? "someone"} on Tavernfire)`;
}

/** The short post for a fire: the three sparks as a question, and who lit it. One line. */
export function firePost(sparks: string[], kind: string, lighterName: string): string {
  const noun = kindNoun(kind);
  const question = noun ? `What ${noun} fits all three?` : "What fits all three?";
  return `${sparks.join(", ")}. ${question} Lit by ${lighterName} on Tavernfire`;
}
