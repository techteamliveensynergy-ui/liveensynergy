"use client";

import { useState } from "react";
import { surveyPreviewLink } from "@/app/dashboard/admin/surveys/actions";

/**
 * Copy a survey's link from anywhere in the admin. A published public survey
 * copies its real link (`liveUrl`); anything else copies the shareable preview
 * link, made on click (works before publishing, no sign-in, nothing saved).
 */
export function CopySurveyLinkButton({
  templateId,
  liveUrl,
  className = "btn btn-ghost text-sm",
}: {
  templateId: string;
  liveUrl?: string | null;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "busy" | "copied" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function copy() {
    setState("busy");
    setMessage(null);
    let url = liveUrl ?? null;
    if (!url) {
      const res = await surveyPreviewLink(templateId);
      if (res.error || !res.url) {
        setState("error");
        setMessage(res.error ?? "Couldn't make the link.");
        return;
      }
      url = res.url;
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copy this link:", url);
    }
    setState("copied");
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <span className="inline-flex flex-col">
      <button type="button" className={className} onClick={copy} disabled={state === "busy"}>
        {state === "copied" ? "Copied!" : liveUrl ? "Copy live link" : "Copy preview link"}
      </button>
      {message && <span className="mt-1 text-xs text-red-500">{message}</span>}
    </span>
  );
}
