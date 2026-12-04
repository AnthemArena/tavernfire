"use client";

import ShareButton from "@/components/ShareButton";
import { answerUrl, shareText } from "@/lib/share";

type Props = {
  entryId: string;
  requestId: string;
  name: string;
  concept: string;
  authorName: string | null;
};

/** Share an answer: its name, its idea, the author's credit and a link. */
export default function ShareAnswer({ entryId, requestId, name, concept, authorName }: Props) {
  // Built on click would need the browser's address; the page is a client page, so read it when rendering in the browser.
  const origin = typeof window === "undefined" ? "https://tavernfire.com" : window.location.origin;
  return <ShareButton title={name} text={shareText({ name, concept, authorName }, answerUrl(origin, requestId, entryId))} />;
}
