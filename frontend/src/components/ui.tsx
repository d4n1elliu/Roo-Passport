import { animate, motion, useMotionValue, useReducedMotion, useTransform, type HTMLMotionProps } from 'motion/react';
import { useEffect, useId, useRef, useSyncExternalStore, type ComponentProps, type ReactNode } from 'react';
import { Link } from 'react-router';
import { DROP_IN, FILL, FLAT_SHADOW, PRESS, SPRITE, STACK, TICK_FILL } from './motion';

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
    // min-w-0 lets a wide table inside scroll within the card, not stretch the page past a narrow screen.
    <motion.section variants={DROP_IN} className={`min-w-0 border-2 border-ink bg-white p-5 shadow-block ${className}`}>
      {(title ?? aside) && (
        <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-xl leading-tight font-bold tracking-[-0.033em]">{title}</h2>}
          {aside}
        </header>
      )}
      {children}
    </motion.section>
  );
}

/** A page's column of cards. The cards drop in one after another when the page opens. */
export function Stack({ children }: { children: ReactNode }) {
  return (
    <motion.div className="grid gap-4" variants={STACK} initial="hidden" animate="shown">
      {children}
    </motion.div>
  );
}

// Tags are plain capitals behind a small square, so a status reads as a label and not as a button.
const TAG: Record<Tone, string> = {
  neutral: 'text-muted',
  success: 'text-success',
  pending: 'text-pending',
  accent: 'text-ink before:bg-mint-strong',
  danger: 'text-danger',
};

export function Tag({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider whitespace-nowrap uppercase before:size-1.5 before:shrink-0 before:bg-current ${TAG[tone]}`}
    >
      {children}
    </span>
  );
}

const BUTTON_BASE =
  'inline-flex min-h-9 cursor-pointer items-center justify-center rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:border-line disabled:bg-canvas disabled:text-muted';

const BUTTON = {
  primary: 'bg-mint text-ink border-ink hover:bg-mint-strong',
  secondary: 'bg-white text-ink border-ink hover:bg-canvas',
  danger: 'bg-white text-danger border-ink hover:bg-danger-soft',
} as const;

export function Button({
  variant = 'secondary',
  className = '',
  type = 'button',
  disabled,
  ...props
}: HTMLMotionProps<'button'> & { variant?: keyof typeof BUTTON }) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      className={`${BUTTON_BASE} ${BUTTON[variant]} ${className}`}
      style={{ boxShadow: FLAT_SHADOW }}
      // A disabled button must not look as though it can be pressed.
      {...(disabled ? {} : PRESS)}
      {...props}
    />
  );
}

const MotionLink = motion.create(Link);

/** A link to another page that looks like a button. Navigation stays a link so it can be opened in a new tab. */
export function ButtonLink({
  variant = 'secondary',
  className = '',
  ...props
}: ComponentProps<typeof MotionLink> & { variant?: keyof typeof BUTTON }) {
  return (
    <MotionLink
      className={`${BUTTON_BASE} ${BUTTON[variant]} ${className}`}
      style={{ boxShadow: FLAT_SHADOW }}
      {...PRESS}
      {...props}
    />
  );
}

export function Toolbar({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-wrap items-center gap-2 ${className}`}>{children}</div>;
}

export function Columns({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 lg:grid-cols-2">{children}</div>;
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

/** A tick or untick anywhere on the page, which is also how a radio learns that another in its group was chosen. */
const onAnyChange = (notify: () => void) => {
  document.addEventListener('change', notify);
  return () => {
    document.removeEventListener('change', notify);
  };
};

const TICK_POP = [1, 1.3, 1];

/** A checkbox or radio with its label (and optional hint) as one large click target. */
export function Option({
  label,
  hint,
  type = 'checkbox',
  disabled,
  ...props
}: Omit<ComponentProps<'input'>, 'type'> & {
  label: ReactNode;
  hint?: ReactNode;
  type?: 'checkbox' | 'radio';
}) {
  const labelRef = useRef<HTMLLabelElement>(null);
  // Forms own the input's state, so the drawn box reads it back from the input itself.
  const ticked = useSyncExternalStore(onAnyChange, () => {
    const input = labelRef.current?.control;
    return input instanceof HTMLInputElement && input.checked;
  });

  return (
    <motion.label
      ref={labelRef}
      className="relative flex cursor-pointer items-start gap-2.5 border border-line bg-white px-3 py-2 hover:bg-canvas has-checked:border-ink has-checked:bg-accent-soft has-disabled:cursor-not-allowed has-disabled:opacity-60"
      style={{ boxShadow: FLAT_SHADOW }}
      {...(disabled ? {} : PRESS)}
    >
      {/* The real input stays in place for keyboards and screen readers; the box beside it is what is seen. */}
      <input type={type} disabled={disabled} className="peer absolute size-5 opacity-0" {...props} />
      <motion.span
        aria-hidden="true"
        className="grid size-5 shrink-0 place-items-center border-2 border-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
        initial={false}
        animate={{ backgroundColor: ticked ? TICK_FILL.on : TICK_FILL.off, scale: ticked ? TICK_POP : 1 }}
        transition={SPRITE}
      >
        <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
          <motion.path
            d="M3 8.5l3.2 3.2L13 4.8"
            initial={false}
            animate={{ pathLength: ticked ? 1 : 0, opacity: ticked ? 1 : 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          />
        </svg>
      </motion.span>
      <span className="min-w-0">
        <span className="block">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </motion.label>
  );
}

const FIELD_CLASS =
  'min-h-9 w-full rounded-lg border border-ink bg-white px-2.5 py-1.5 text-sm text-ink aria-invalid:border-danger';

interface FieldProps {
  label: string;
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
      <div className="text-xl font-semibold tabular-nums">
        {typeof value === 'number' && Number.isInteger(value) ? <CountUp to={value} /> : value}
      </div>
      {hint && <div className="text-xs text-muted">{hint}</div>}
    </div>
  );
}

/** Counts up to a whole number like a scoreboard. People who ask for less motion see the number at once. */
function CountUp({ to }: { to: number }) {
  const still = useReducedMotion();
  const count = useMotionValue(still ? to : 0);
  const shown = useTransform(count, (current) => Math.round(current));

  useEffect(() => {
    if (still) {
      count.set(to);
      return;
    }
    const counting = animate(count, to, FILL);
    return () => {
      counting.stop();
    };
  }, [count, to, still]);

  return <motion.span>{shown}</motion.span>;
}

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
  'min-h-9 w-full min-w-0 rounded-lg border border-ink bg-white py-1.5 pr-9 pl-2.5 text-sm text-ink';
