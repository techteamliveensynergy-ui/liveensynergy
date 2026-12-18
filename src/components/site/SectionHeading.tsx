/** Eyebrow + poster heading (+ optional intro) used across the public pages. */
export function SectionHeading({
  eyebrow,
  children,
  intro,
  eyebrowColor,
  size = "clamp(40px, 6vw, 80px)",
  tone = "light",
}: {
  eyebrow: string;
  children: React.ReactNode;
  intro?: React.ReactNode;
  eyebrowColor?: string;
  size?: string;
  /** "dark" = ink text, for sections on a lime background. */
  tone?: "light" | "dark";
}) {
  const ink = tone === "dark";
  return (
    <div className="mb-14">
      <p
        className={ink ? "mb-4 text-[11px] uppercase tracking-[0.18em] text-[var(--color-les-ink)]" : "les-eyebrow mb-4"}
        style={eyebrowColor ? { color: eyebrowColor } : undefined}
      >
        {eyebrow}
      </p>
      <h2
        className={`les-poster ${ink ? "text-[var(--color-les-ink)]" : "text-[var(--color-les-cream)]"}`}
        style={{ fontSize: size }}
      >
        {children}
      </h2>
      {intro && (
        <p
          className={`mt-6 max-w-[640px] text-[17px] leading-relaxed ${
            ink ? "text-[var(--color-les-ink)]/75" : "text-[var(--color-les-muted)]"
          }`}
        >
          {intro}
        </p>
      )}
    </div>
  );
}
