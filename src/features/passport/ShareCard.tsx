import { useState, type ReactNode } from 'react';
import { Button, Card, Toolbar } from '../../components/ui';

/** The link that carries a read-only snapshot, with a button to copy it. */
export function ShareCard({ link, openLink }: { link: string; openLink: ReactNode }) {
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied('copied');
    } catch {
      setCopied('failed');
    }
  };

  return (
    <Card title="Share a read-only snapshot">
      <p className="text-sm text-muted">
        The link carries a snapshot of this Passport as it is right now. Anyone with it can view it, and nobody can
        change it.
      </p>
      <label className="mt-3 grid gap-1">
        <span className="text-xs font-medium text-muted">Snapshot link</span>
        <input
          readOnly
          value={link}
          onFocus={(e) => {
            e.target.select();
          }}
          className="w-full rounded-lg border border-line bg-canvas px-2.5 py-1.5 font-mono text-xs"
        />
      </label>
      <Toolbar className="mt-3">
        <Button variant="primary" onClick={() => void copy()}>
          Copy link
        </Button>
        {openLink}
        <span role="status" className="text-sm text-muted">
          {copied === 'copied' && 'Link copied.'}
          {copied === 'failed' && 'Could not copy. Select the link and copy it by hand.'}
        </span>
      </Toolbar>
    </Card>
  );
}
