import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

// Displays a titled section of a legal document.
export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-title text-ink">{title}</h2>
      {children}
    </section>
  );
}

// Displays a legal page with its effective date and version.
export default function LegalDocument({ title, summary, children, effectiveDate = "2026-12-12", version = "1.0" }: {
  title: string;
  summary: string;
  children: ReactNode;
  effectiveDate?: string;
  version?: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const dateLabel = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(effectiveDate));

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${title} | TalentFit`;
    heading.current?.focus({ preventScroll: true });
    return () => {
      document.title = previousTitle;
    };
  }, [title]);

  return (
    <main className="grow bg-canvas px-4 py-10 text-ink sm:px-6 sm:py-14">
      <article aria-labelledby="legal-title" className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3 border-b border-line pb-6">
          <h1 ref={heading} id="legal-title" tabIndex={-1} className="text-headline">{title}</h1>
          <p className="text-sm text-muted">Effective <time dateTime={effectiveDate}>{dateLabel}</time> · Version {version}</p>
          <p className="leading-7 text-muted">{summary}</p>
        </header>
        <div className="space-y-7 leading-7 text-muted">{children}</div>
      </article>
    </main>
  );
}
