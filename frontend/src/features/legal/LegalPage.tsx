import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { PAGE_TITLE } from '../../components/ui';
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
  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 py-8">
      <PageMeta title={title} description={description} />
      <p className="text-sm">
        <Link className="font-medium text-accent underline" to="/">
          Back to Roo Passport
        </Link>
      </p>
      <h1 className={`mt-4 ${PAGE_TITLE}`}>{title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {LAST_UPDATED}</p>
      <div className="mt-6 grid gap-6">{children}</div>
      <LegalLinks />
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
