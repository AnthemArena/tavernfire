// What "Share" sends for an answer: its name, its idea, who made it, and a link back.

export function shareText(a: { name: string; concept: string; authorName: string | null }, url: string): string {
  const by = a.authorName ?? "someone";
  return `${a.name}\n${a.concept}\n\nby ${by} on Tavernfire\n${url}`;
}

export function answerUrl(origin: string, requestId: string, entryId: string): string {
  return `${origin}/fires/${requestId}#entry-${entryId}`;
}
