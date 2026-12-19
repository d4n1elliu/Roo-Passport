import { useEffect, type ReactNode } from 'react';
import { RAISED_SHADOW } from '../../components/motion';
import { ButtonLink, PAGE_TITLE } from '../../components/ui';
import { PageMeta } from '../../shared/PageMeta';
import { LegalLinks } from './LegalLinks';

const LAST_UPDATED = '19 December 2026';

/** The shared layout of the terms, privacy and accessibility pages. Open to visitors who are not signed in. */
export function LegalPage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  // The footer links sit at the bottom of a long page, so the next page would otherwise open at its end.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [title]);

  return (
    <main className="min-h-screen">
      <PageMeta title={title} description={description} />
      <header className="border-b border-line px-4 py-3">
        <ButtonLink to="/" style={{ boxShadow: RAISED_SHADOW }}>
          <span aria-hidden="true" className="mr-2">
            ←
          </span>
          Back to Roo Passport
        </ButtonLink>
      </header>
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className={PAGE_TITLE}>{title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated {LAST_UPDATED}</p>
        <div className="mt-6 grid gap-6">{children}</div>
        <LegalLinks />
      </div>
    </main>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-2 [&_a]:text-accent [&_a]:underline [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-1 [&_ul]:pl-5">
      <h2 className="text-xl leading-tight font-bold tracking-[-0.033em]">{title}</h2>
      {children}
    </section>
  );
}
