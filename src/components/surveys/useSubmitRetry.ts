"use client";

import { useEffect, useRef, useState } from "react";

/** Seconds before each automatic try. With the respondent's own press that is
 *  four submissions, inside the account limit (SURVEY_RATE_LIMITS). */
const RETRY_DELAYS_S = [5, 20, 60];

export const CONNECTION_FAILED_MESSAGE =
  "We couldn't reach the server, so your response isn't saved yet. Your answers are still on this page.";

/**
 * Submits a survey again by itself when saving failed for a reason that may
 * pass (0146): no connection, or our server/database not answering. Waits for
 * the connection to return and for a fresh bot-check token, since the last one
 * may have been used. A second copy can't be saved — the database allows one
 * response per person.
 */
export function useSubmitRetry({
  state,
  isPending,
  botToken,
  submit,
}: {
  /** The action's latest result; a new object after every submission. */
  state: { retryable?: boolean };
  isPending: boolean;
  botToken: string | null;
  submit: () => void;
}): { notice: string | null } {
  const tries = useRef(0);
  const [phase, setPhase] = useState<"idle" | "waiting" | "due">("idle");
  const [online, setOnline] = useState(true);
  const tokenReady = !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || Boolean(botToken);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (!state.retryable || tries.current >= RETRY_DELAYS_S.length) {
      if (!state.retryable) tries.current = 0;
      setPhase("idle");
      return;
    }
    setPhase("waiting");
    const timer = setTimeout(() => setPhase("due"), RETRY_DELAYS_S[tries.current] * 1000);
    return () => clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    if (phase !== "due" || !online || !tokenReady || isPending) return;
    tries.current += 1;
    setPhase("idle");
    submit();
    // submit is a fresh closure every render; only readiness should fire it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, online, tokenReady, isPending]);

  const notice =
    phase === "idle" || isPending
      ? null
      : online
        ? "Trying again automatically — please keep this page open."
        : "You're offline. We'll submit it as soon as you're connected — please keep this page open.";
  return { notice };
}
