"use client";

import ShareIcons from "@/components/ShareIcons";
import { useOrigin } from "@/lib/use-origin";
import { answerPost, answerUrl, shareText } from "@/lib/share";

type Props = {
  entryId: string;
  requestId: string;
  name: string;
  concept: string;
  authorName: string | null;
};

/** Share icons for an answer: a short post with the author's credit, and Copy with the whole idea. */
export default function ShareAnswer({ entryId, requestId, name, concept, authorName }: Props) {
  const url = answerUrl(useOrigin(), requestId, entryId);
  return (
    <ShareIcons
      what="this answer"
      post={answerPost(name, concept, authorName)}
      url={url}
      copyText={shareText({ name, concept, authorName }, url)}
    />
  );
}
