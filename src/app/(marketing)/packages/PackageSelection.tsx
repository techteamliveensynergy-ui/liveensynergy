"use client";

import { createContext, useContext, useState, type CSSProperties, type ReactNode } from "react";

/**
 * The package a visitor has picked on /packages. Choosing a card highlights
 * it and carries its name into the "Ready to build…" band further down; the
 * sign-up itself doesn't take a package (it's agreed with the team after).
 */
const SelectionContext = createContext<{ selected: string | null; select: (name: string) => void }>({
  selected: null,
  select: () => {},
});

export function PackageSelectionProvider({ initial, children }: { initial: string | null; children: ReactNode }) {
  const [selected, setSelected] = useState(initial);
  return <SelectionContext.Provider value={{ selected, select: setSelected }}>{children}</SelectionContext.Provider>;
}

export function SelectablePackageCard({
  name,
  delay,
  children,
}: {
  name: string;
  delay: number;
  children: ReactNode;
}) {
  const { selected } = useContext(SelectionContext);
  return (
    <article
      data-pk-reveal
      style={{ "--pk-reveal-delay": `${delay}ms` } as CSSProperties}
      className={`pk-card relative flex flex-col rounded-xl border bg-[var(--color-les-panel)] p-7 lg:px-6 lg:py-5 ${
        selected === name ? "pk-card-selected" : ""
      }`}
    >
      {children}
    </article>
  );
}

export function ChoosePackageButton({ name }: { name: string }) {
  const { selected, select } = useContext(SelectionContext);
  return (
    <a href="#build" onClick={() => select(name)} className="pk-btn pk-btn-primary">
      {selected === name ? `CONTINUE WITH ${name.toUpperCase()}` : `CHOOSE ${name.toUpperCase()}`}
      <span aria-hidden="true">→</span>
    </a>
  );
}

/** The chosen package's name, or `fallback` before anything is chosen. */
export function SelectedPackageName({ upper = false, fallback = "" }: { upper?: boolean; fallback?: string }) {
  const { selected } = useContext(SelectionContext);
  const text = selected ?? fallback;
  return <>{upper ? text.toUpperCase() : text}</>;
}

/** Renders its children only once a package is selected. */
export function IfPackageSelected({ children }: { children: ReactNode }) {
  const { selected } = useContext(SelectionContext);
  return selected ? <>{children}</> : null;
}
