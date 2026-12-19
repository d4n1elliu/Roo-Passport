import { RAISED_SHADOW } from '../../components/motion';
import { ButtonLink } from '../../components/ui';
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
        <ul className="flex flex-wrap gap-3">
          {LINKS.map(({ to, label }) => (
            <li key={to}>
              <ButtonLink to={to} style={{ boxShadow: RAISED_SHADOW }}>
                {label}
              </ButtonLink>
            </li>
          ))}
        </ul>
      </nav>
      <p className="mt-3">A hackathon demo. The people in it are fictional.</p>
    </footer>
  );
}
