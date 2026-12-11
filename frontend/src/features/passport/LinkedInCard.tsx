import { useState } from 'react';
import { Button, Card } from '../../components/ui';
import { LINKEDIN_ADD_TO_PROFILE_URL } from '../../config';

type Copied = { label: string; ok: boolean } | null;

/**
 * The details a volunteer needs to list a certificate on LinkedIn. LinkedIn no longer fills these in from a link,
 * so they are shown to copy across. The Add to Profile button appears once the issuing organisation has made one.
 */
export function LinkedInCard({ details }: { details: [label: string, value: string][] }) {
  const [copied, setCopied] = useState<Copied>(null);

  const copy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied({ label, ok: true });
    } catch {
      setCopied({ label, ok: false });
    }
  };

  return (
    <Card title="Add to LinkedIn">
      <p className="text-sm text-muted">
        Add a licence or certification to your LinkedIn profile and copy these details into it.
      </p>
      <dl className="mt-3 grid gap-2">
        {details.map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
            <div className="min-w-0">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="font-medium wrap-anywhere">{value}</dd>
            </div>
            <Button aria-label={`Copy ${label.toLowerCase()}`} onClick={() => void copy(label, value)}>
              Copy
            </Button>
          </div>
        ))}
      </dl>
      <p role="status" className="mt-2 min-h-5 text-sm text-muted">
        {copied && (copied.ok ? `${copied.label} copied.` : 'Could not copy. Select the text and copy it by hand.')}
      </p>
      {LINKEDIN_ADD_TO_PROFILE_URL && (
        <a
          href={LINKEDIN_ADD_TO_PROFILE_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex min-h-9 items-center rounded-lg border border-ink bg-mint px-3 text-sm font-medium text-ink"
        >
          Add to profile on LinkedIn<span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </Card>
  );
}
