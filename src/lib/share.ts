// What "Share" sends for an answer: its name, its idea, who made it, and a link back.

export function shareText(a: { name: string; concept: string; authorName: string | null }, url: string): string {
  const by = a.authorName ?? "someone";
  return `${a.name}\n${a.concept}\n\nby ${by} on Tavernfire\n${url}`;
}

export function answerUrl(origin: string, requestId: string, entryId: string): string {
  return `${origin}/fires/${requestId}#entry-${entryId}`;
}

/** "an NPC", "a location", ... for the sentence a shared fire asks. */
export function kindPhrase(kind: string): string {
  switch (kind) {
    case "npc":
      return "an NPC";
    case "location":
      return "a location";
    case "item":
      return "an item";
    case "creature":
      return "a creature";
    default:
      return "something";
  }
}

/** What Share sends for a fire: the three sparks as a question, and a link to it. */
export function shareFireText(sparks: string[], kind: string, url: string): string {
  return `Three sparks: ${sparks.join(", ")}. Can you make ${kind} from all three? Answer on Tavernfire\n${url}`;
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

/** The short post for an answer: its name and who made it. */
export function answerPost(name: string, authorName: string | null): string {
  return `${name} by ${authorName ?? "someone"} on Tavernfire`;
}

/** The short post for a fire: the three sparks as a question. */
export function firePost(sparks: string[], kind: string): string {
  return `Three sparks: ${sparks.join(", ")}. Can you make ${kind} from all three?`;
}
