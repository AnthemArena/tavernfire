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
