"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { markTourSeen } from "@/app/dashboard/guide-actions";
import { GuideDialog } from "./GuideDialog";

/**
 * Opens the welcome cards once, on the Overview only: someone following a
 * notification to approve an order form isn't interrupted.
 */
export function WelcomeTour() {
  const pathname = usePathname();
  const [closed, setClosed] = useState(false);
  if (closed || pathname !== "/dashboard") return null;
  return (
    <GuideDialog
      onClose={() => {
        setClosed(true);
        void markTourSeen();
      }}
    />
  );
}

/** "Take the tour" — the same cards again, whenever wanted. */
export function ReplayTourButton({ className = "btn btn-ghost text-sm" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        Take the tour
      </button>
      {open && <GuideDialog onClose={() => setOpen(false)} />}
    </>
  );
}
