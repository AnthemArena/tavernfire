"use client";

import { useEffect, useRef, useState } from "react";
import { answerUrl, shareText } from "@/lib/share";

type Props = {
  entryId: string;
  requestId: string;
  name: string;
  concept: string;
  authorName: string | null;
};

/**
 * Share an answer. On a phone this opens the phone's share sheet; elsewhere it copies the
 * name, the idea, the author's credit and a link, and says so for a moment.
 */
export default function ShareAnswer({ entryId, requestId, name, concept, authorName }: Props) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function flash(next: "copied" | "failed") {
    setState(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2500);
  }

  async function share() {
    const url = answerUrl(window.location.origin, requestId, entryId);
    const text = shareText({ name, concept, authorName }, url);
    const phone = typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches;
    if (phone) {
      try {
        await navigator.share({ title: name, text });
        return;
      } catch (err) {
        // Closing the share sheet is not a failure.
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      flash("copied");
    } catch {
      flash("failed");
    }
  }

  return (
    <button type="button" className="share-btn" onClick={() => void share()}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" />
        <path d="M16 6l-4-4-4 4" />
        <path d="M12 2v13" />
      </svg>
      <span>{state === "copied" ? "Link copied" : state === "failed" ? "Couldn’t copy" : "Share"}</span>
      <span className="visually-hidden" role="status">
        {state === "copied" ? "Copied to the clipboard" : state === "failed" ? "Copying failed" : ""}
      </span>
    </button>
  );
}
