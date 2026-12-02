"use client";

import { useEffect, useState } from "react";

// Keep the last successful response visible while a new URL loads.
export function useApi<T>(url: string, initial?: { url: string; data: T }) {
  const [result, setResult] = useState(initial);
  const [failure, setFailure] = useState<{ url: string; message: string }>();
  const [attempt, setAttempt] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Retry repeats a failed request for the same URL.
  useEffect(() => {
    if (url === result?.url) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url, {
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(15000),
          ]),
        });
        if (!response.ok) {
          if (response.status === 400 || response.status === 404) {
            throw new Error((await response.json()).error);
          }
          throw new Error("The server could not complete the request");
        }
        const data = await response.json();
        if (!controller.signal.aborted) {
          setResult({ url, data });
          setFailure(undefined);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setFailure({
            url,
            message: error instanceof Error ? error.message : "Request failed",
          });
        }
      }
    }
    setFailure(undefined);
    void load();
    return () => controller.abort();
  }, [url, result?.url, attempt]);

  const error = failure?.url === url ? failure.message : null;
  return {
    data: result?.data,
    pending: result?.url !== url && !error,
    error,
    retry: () => setAttempt((n) => n + 1),
  };
}

export function updateQuery(changes: Record<string, string>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (url.href !== window.location.href)
    window.history.pushState(null, "", url);
}

export function reviewUrl(
  service: string,
  from: string | null,
  to: string | null,
) {
  const params = new URLSearchParams();
  if (service) params.set("service", service);
  if (from !== null) params.set("from", from);
  if (to !== null) params.set("to", to);
  return params.size ? `/api/review?${params}` : "/api/review";
}
