"use client";

import { useEffect, useRef } from "react";

/** The animated logo in the footer (FB-56). Loads and plays only once it's on
 *  screen, and stays still for anyone who asked for reduced motion. */
export function LogoLoop() {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    observer.observe(video);
    return () => observer.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      src="/logo-loop.mp4"
      poster="/logo-mark.webp"
      muted
      loop
      playsInline
      preload="none"
      aria-hidden
      tabIndex={-1}
      className="mt-5 w-40 mix-blend-lighten"
    />
  );
}
