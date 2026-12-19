import { Link } from 'react-router';
import { LEGAL_PATHS } from './legalPaths';

const LINKS = [
  { to: LEGAL_PATHS.terms, label: 'Terms' },
  { to: LEGAL_PATHS.privacy, label: 'Privacy' },
  { to: LEGAL_PATHS.accessibility, label: 'Accessibility' },
];

/** The footer every page ends with, so the terms are one click away wherever a visitor is. */
export function LegalLinks() {
  return (
    <footer className="mt-8 border-t border-line pt-4 text-sm text-muted">
      <nav aria-label="Legal">
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          {LINKS.map(({ to, label }) => (
            <li key={to}>
              <Link className="underline hover:text-ink" to={to}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className="mt-2">A hackathon demo. The people in it are fictional.</p>
    </footer>
  );
}
