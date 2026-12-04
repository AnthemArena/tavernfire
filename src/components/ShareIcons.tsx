"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BRAND_PATHS } from "@/lib/brand-icons";
import { SHARE_PLACE_LABELS, shareIntentUrl, type SharePlace } from "@/lib/share";

type Props = {
  /** What this shares, for screen readers: "this answer", "this fire". */
  what: string;
  /** The short post (no link): used for the pre-filled posts and the phone's share sheet. */
  post: string;
  url: string;
  /** Everything Copy puts on the clipboard. */
  copyText: string;
};

const PLACES: SharePlace[] = ["bluesky", "x", "reddit"];

/**
 * Small share icons: a pre-filled post on Bluesky, X or Reddit (each opens in a new tab and
 * the person presses Post), and Copy. On a phone a Share icon opens the phone's own sheet too.
 */
export default function ShareIcons({ what, post, url, copyText }: Props) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  // Only phones: on a desktop the share sheet adds little to the icons beside it.
  const canShare = useSyncExternalStore(
    () => () => {},
    () => typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches,
    () => false,
  );
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function flash(next: "copied" | "failed") {
    setState(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2500);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(copyText);
      flash("copied");
    } catch {
      flash("failed");
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: post, text: copyText });
    } catch {
      // Closing the sheet is not an error.
    }
  }

  return (
    <div className="share-icons" role="group" aria-label={`Share ${what}`}>
      {canShare && (
        <button type="button" className="share-icon" title="Share" aria-label={`Share ${what}`} onClick={() => void nativeShare()}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" />
            <path d="M16 6l-4-4-4 4" />
            <path d="M12 2v13" />
          </svg>
        </button>
      )}
      {PLACES.map((place) => (
        <a
          key={place}
          className="share-icon"
          href={shareIntentUrl(place, post, url)}
          target="_blank"
          rel="noopener noreferrer"
          title={`Share on ${SHARE_PLACE_LABELS[place]}`}
          aria-label={`Share ${what} on ${SHARE_PLACE_LABELS[place]} (opens in a new tab)`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d={BRAND_PATHS[place]} />
          </svg>
        </a>
      ))}
      <button type="button" className="share-icon" title="Copy link" aria-label={`Copy ${what} with credit and link`} onClick={() => void copy()}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15V6a2 2 0 0 1 2-2h9" />
        </svg>
      </button>
      <span className="share-status" role="status">
        {state === "copied" ? "Copied" : state === "failed" ? "Couldn’t copy" : ""}
      </span>
    </div>
  );
}
