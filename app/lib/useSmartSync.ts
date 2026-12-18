"use client";

import { useEffect, useRef } from "react";

export interface EtagFetcherState {
  etag: string | null;
  inFlight: boolean;
}

export async function fetchJsonWithEtag<T>(
  url: string,
  state: EtagFetcherState
): Promise<T | null> {
  if (state.inFlight) return null;
  state.inFlight = true;
  try {
    const headers: Record<string, string> = {};
    if (state.etag) {
      headers["If-None-Match"] = state.etag;
    }
    const res = await fetch(url, {
      cache: "no-store",
      headers,
    });
    if (res.status === 304 || !res.ok) {
      return null;
    }
    const nextEtag = res.headers.get("etag");
    if (nextEtag) {
      state.etag = nextEtag;
    }
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    state.inFlight = false;
  }
}

export function useSmartSync(options: {
  enabled: boolean;
  intervalMs: number;
  syncFn: () => void | Promise<void>;
  runImmediately?: boolean;
}) {
  const { enabled, intervalMs, syncFn, runImmediately = true } = options;
  const syncRef = useRef(syncFn);
  const lastTriggerRef = useRef(0);

  useEffect(() => {
    syncRef.current = syncFn;
  }, [syncFn]);

  useEffect(() => {
    if (!enabled) return;

    const triggerSync = (force = false) => {
      if (typeof document !== "undefined" && document.hidden) return;
      const now = Date.now();
      if (!force && now - lastTriggerRef.current < 1500) return;
      lastTriggerRef.current = now;
      void syncRef.current();
    };

    if (runImmediately) {
      triggerSync(true);
    }

    const timer = setInterval(() => {
      triggerSync(false);
    }, intervalMs);

    const onVisibilityChange = () => {
      if (!document.hidden) {
        triggerSync(false);
      }
    };

    const onFocus = () => {
      triggerSync(false);
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
    };
  }, [enabled, intervalMs, runImmediately]);
}
