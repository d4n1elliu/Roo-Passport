// Small Tailwind primitives shared by every page.

import { useId, type ButtonHTMLAttributes, type ComponentProps, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';

export type Tone = 'neutral' | 'success' | 'pending' | 'accent' | 'danger';

/** The prototype's page title: Oswald capitals. Shared with the pages that sit outside the app layout. */
export const PAGE_TITLE =
  'font-display text-[clamp(1.95rem,4.6vw,2.75rem)] leading-[1.08] font-bold tracking-[-0.025em] uppercase';

export function PageHeader({ title, lead, aside }: { title: string; lead?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className={PAGE_TITLE}>{title}</h1>
        {lead && <p className="mt-2 max-w-2xl text-base text-muted">{lead}</p>}
      </div>
      {aside}
    </header>
  );
}

export function Card({
  title,
  aside,
  children,
  className = '',
}: {
  title?: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-card border border-line bg-white p-5 ${className}`}>
      {(title ?? aside) && (
        <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-xl leading-tight font-bold tracking-[-0.033em]">{title}</h2>}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}

const PILL: Record<Tone, string> = {
  neutral: 'bg-canvas text-muted border-line',
  success: 'bg-success-soft text-success border-transparent',
  pending: 'bg-pending-soft text-pending border-transparent',
  accent: 'bg-mint text-ink border-transparent',
  danger: 'bg-danger-soft text-danger border-transparent',
};

export function Pill({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${PILL[tone]}`}
    >
      {children}
    </span>
  );
}

const BUTTON_BASE =
  'inline-flex min-h-9 cursor-pointer items-center justify-center rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:border-line disabled:bg-canvas disabled:text-muted';

const BUTTON = {
  primary: 'bg-mint text-ink border-ink hover:bg-mint-strong',
  secondary: 'bg-white text-ink border-line hover:bg-canvas',
  danger: 'bg-white text-danger border-line hover:bg-danger-soft',
} as const;

export function Button({
  variant = 'secondary',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON }) {
  return <button type={type} className={`${BUTTON_BASE} ${BUTTON[variant]} ${className}`} {...props} />;
}

/** A link to another page that looks like a button. Navigation stays a link so it can be opened in a new tab. */
export function ButtonLink({
  variant = 'secondary',
  className = '',
  ...props
}: LinkProps & { variant?: keyof typeof BUTTON }) {
  return <Link className={`${BUTTON_BASE} ${BUTTON[variant]} ${className}`} {...props} />;
}

export function Toolbar({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-wrap items-center gap-2 ${className}`}>{children}</div>;
}

export function Columns({ children }: { children: ReactNode }) {
  return <div className="grid items-start gap-4 lg:grid-cols-2">{children}</div>;
}

/** The validation message for one field. Its id lets the field point at it with aria-describedby. */
export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="text-sm text-danger">
      {children}
    </p>
  );
}

export function Fieldset({
  legend,
  hint,
  error,
  children,
}: {
  legend: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  const errorId = useId();

  return (
    <fieldset className="min-w-0" aria-describedby={error ? errorId : undefined}>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      {hint && <p className="-mt-1 mb-2 text-xs text-muted">{hint}</p>}
      <div className="grid gap-2">{children}</div>
      {error && (
        <div className="mt-2">
          <FieldError id={errorId}>{error}</FieldError>
        </div>
      )}
    </fieldset>
  );
}

/** A checkbox or radio with its label (and optional hint) as one large click target. */
export function Option({
  label,
  hint,
  type = 'checkbox',
  ...props
}: Omit<ComponentProps<'input'>, 'type'> & {
  label: ReactNode;
  hint?: ReactNode;
  type?: 'checkbox' | 'radio';
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-white px-3 py-2 hover:bg-canvas has-checked:border-accent has-checked:bg-accent-soft has-disabled:cursor-not-allowed has-disabled:opacity-60">
      <input type={type} className="mt-0.5 size-4 shrink-0" {...props} />
      <span className="min-w-0">
        <span className="block">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

const FIELD_CLASS =
  'min-h-9 w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm text-ink aria-invalid:border-danger';

interface FieldProps {
  label: string;
  /** Extra guidance shown under the label. */
  hint?: string;
  error?: string;
}

/** The ids and ARIA attributes that tie a control to its label, hint and validation message. */
function useFieldIds({ hint, error }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

  return {
    hintId,
    errorId,
    control: { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy || undefined } as const,
  };
}

function FieldLayout({
  label,
  hint,
  error,
  ids,
  children,
}: FieldProps & { ids: ReturnType<typeof useFieldIds>; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1">
      <label htmlFor={ids.control.id} className="text-sm font-medium">
        {label}
      </label>
      {hint && (
        <p id={ids.hintId} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {children}
      {error && <FieldError id={ids.errorId}>{error}</FieldError>}
    </div>
  );
}

/** A labelled input with its hint and validation message shown with it and announced with the field. */
export function TextField({ label, hint, error, ...props }: ComponentProps<'input'> & FieldProps) {
  const ids = useFieldIds({ label, hint, error });
  return (
    <FieldLayout label={label} hint={hint} error={error} ids={ids}>
      <input className={FIELD_CLASS} {...ids.control} {...props} />
    </FieldLayout>
  );
}

export function TextAreaField({ label, hint, error, ...props }: ComponentProps<'textarea'> & FieldProps) {
  const ids = useFieldIds({ label, hint, error });
  return (
    <FieldLayout label={label} hint={hint} error={error} ids={ids}>
      <textarea className={FIELD_CLASS} {...ids.control} {...props} />
    </FieldLayout>
  );
}

export function SelectField({ label, hint, error, ...props }: ComponentProps<'select'> & FieldProps) {
  const ids = useFieldIds({ label, hint, error });
  return (
    <FieldLayout label={label} hint={hint} error={error} ids={ids}>
      <select className={selectClass} {...ids.control} {...props} />
    </FieldLayout>
  );
}

export function LoadingMessage({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="text-muted">
      {children}
    </p>
  );
}

/** What went wrong, with a button to make the same request again. */
export function ErrorMessage({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
      <p>{message}</p>
      <Button className="mt-2" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

export function Metric({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-lg border border-line bg-canvas px-3 py-2.5">
      <div className="text-xs text-muted">{label}</div>
      <div className="text-xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="text-xs text-muted">{hint}</div>}
    </div>
  );
}

/** Label + value pairs, used for task and shift details. */
export function Facts({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
      {items.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted">{label}</dt>
          <dd className="min-w-0">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export const selectClass =
  'min-h-9 w-full min-w-0 rounded-lg border border-line bg-white py-1.5 pr-9 pl-2.5 text-sm text-ink';
