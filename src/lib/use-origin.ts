"use client";

import { useSyncExternalStore } from "react";

const SERVER_ORIGIN = "https://tavernfire.com";
const subscribe = () => () => {};

/** The site's address: the live one in the browser, tavernfire.com while rendering on the server (no mismatch on load). */
export function useOrigin(): string {
  return useSyncExternalStore(subscribe, () => window.location.origin, () => SERVER_ORIGIN);
}
