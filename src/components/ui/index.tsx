import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

/** Tiny class joiner — keeps conditional class lists readable. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/* ─────────────────────────────────────────────────────────── Button ───── */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle';
type ButtonSize = 'sm' | 'md' | 'lg';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-lavender-600 text-white hover:bg-lavender-700 active:bg-lavender-800',
  secondary:
    'bg-white text-lavender-700 border border-lavender-200 hover:bg-lavender-50 dark:bg-ink-900 dark:text-lavender-200 dark:border-ink-700 dark:hover:bg-ink-700',
  ghost:
    'bg-transparent text-ink-700 hover:bg-lavender-50 dark:text-ink-50 dark:hover:bg-ink-700',
  danger: 'bg-peach-500 text-white hover:bg-peach-600 active:bg-peach-700',
  subtle:
    'bg-lavender-100 text-lavender-800 hover:bg-lavender-200 dark:bg-ink-700 dark:text-lavender-100',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-5 py-3 text-base',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth,
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-medium transition',
        'disabled:cursor-not-allowed disabled:opacity-60',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    />
  );
}

/* ───────────────────────────────────────────────────────────── Card ───── */

export function Card({
  children,
  className,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'article' | 'li';
}) {
  return (
    <Tag
      className={cn(
        'rounded-card border border-lavender-100 bg-white p-4 shadow-soft dark:border-ink-700 dark:bg-ink-900',
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function SectionTitle({
  children,
  hint,
  className,
}: {
  children: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-3 flex items-baseline justify-between gap-3', className)}>
      <h2 className="text-lg font-semibold tracking-tight">{children}</h2>
      {hint ? <span className="text-xs text-ink-500 dark:text-ink-400">{hint}</span> : null}
    </div>
  );
}

/* ──────────────────────────────────────────────────────────── Badge ───── */

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: 'neutral' | 'lavender' | 'sage' | 'peach';
  className?: string;
}) {
  const tones = {
    neutral: 'bg-ink-50 text-ink-700 dark:bg-ink-700 dark:text-ink-50',
    lavender: 'bg-lavender-100 text-lavender-800 dark:bg-lavender-900 dark:text-lavender-100',
    sage: 'bg-sage-100 text-sage-800 dark:bg-sage-900 dark:text-sage-100',
    peach: 'bg-peach-100 text-peach-800 dark:bg-peach-900 dark:text-peach-100',
  } as const;
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ─────────────────────────────────────────────────────────── Fields ───── */

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-ink-700 dark:text-ink-50">
      {children}
    </label>
  );
}

const FIELD_BASE =
  'w-full rounded-2xl border border-lavender-200 bg-white px-3.5 py-2.5 text-base text-ink-900 placeholder:text-ink-400 focus:border-lavender-400 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-50';

export function TextField({
  label,
  hint,
  id,
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string }) {
  return (
    <div className={className}>
      {label ? <Label htmlFor={id}>{label}</Label> : null}
      <input id={id} className={FIELD_BASE} {...rest} />
      {hint ? <p className="mt-1 text-xs text-ink-500 dark:text-ink-400">{hint}</p> : null}
    </div>
  );
}

export function TextArea({
  label,
  hint,
  id,
  className,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; hint?: string }) {
  return (
    <div className={className}>
      {label ? <Label htmlFor={id}>{label}</Label> : null}
      <textarea id={id} className={cn(FIELD_BASE, 'min-h-[88px] resize-y')} {...rest} />
      {hint ? <p className="mt-1 text-xs text-ink-500 dark:text-ink-400">{hint}</p> : null}
    </div>
  );
}

export function Select({
  label,
  id,
  className,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <div className={className}>
      {label ? <Label htmlFor={id}>{label}</Label> : null}
      <select id={id} className={cn(FIELD_BASE, 'appearance-none pr-8')} {...rest}>
        {children}
      </select>
    </div>
  );
}

export function Checkbox({
  label,
  id,
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return (
    <label
      htmlFor={id}
      className={cn('flex cursor-pointer items-start gap-3 text-sm leading-relaxed', className)}
    >
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 h-5 w-5 shrink-0 rounded border-lavender-300 text-lavender-600 focus:ring-lavender-500"
        {...rest}
      />
      <span>{label}</span>
    </label>
  );
}

/* ───────────────────────────────────────────────────────────── Chip ───── */

export function Chip({
  children,
  selected,
  onClick,
  className,
  title,
}: {
  children: ReactNode;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      title={title}
      className={cn(
        'rounded-full border px-3 py-1.5 text-sm font-medium transition',
        selected
          ? 'border-lavender-500 bg-lavender-500 text-white'
          : 'border-lavender-200 bg-white text-ink-700 hover:bg-lavender-50 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-50 dark:hover:bg-ink-700',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function ChipGroup({
  children,
  label,
  className,
}: {
  children: ReactNode;
  label?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      {label ? <Label>{label}</Label> : null}
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">
        {children}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────── Banner ───── */

type BannerTone = 'info' | 'success' | 'warning' | 'alert';

const BANNER_TONES: Record<BannerTone, { wrapper: string; icon: string; glyph: string }> = {
  info: {
    wrapper: 'border-lavender-200 bg-lavender-50 text-lavender-900 dark:border-lavender-800 dark:bg-lavender-900/40 dark:text-lavender-100',
    icon: 'bg-lavender-200 text-lavender-900 dark:bg-lavender-700 dark:text-lavender-50',
    glyph: 'i',
  },
  success: {
    wrapper: 'border-sage-200 bg-sage-50 text-sage-900 dark:border-sage-800 dark:bg-sage-900/40 dark:text-sage-100',
    icon: 'bg-sage-200 text-sage-900 dark:bg-sage-700 dark:text-sage-50',
    glyph: '✓',
  },
  warning: {
    wrapper: 'border-peach-200 bg-peach-50 text-peach-900 dark:border-peach-800 dark:bg-peach-900/40 dark:text-peach-100',
    icon: 'bg-peach-200 text-peach-900 dark:bg-peach-700 dark:text-peach-50',
    glyph: '!',
  },
  alert: {
    wrapper: 'border-peach-300 bg-peach-50 text-peach-900 dark:border-peach-700 dark:bg-peach-900/50 dark:text-peach-50',
    icon: 'bg-peach-300 text-peach-900 dark:bg-peach-600 dark:text-peach-50',
    glyph: '!',
  },
};

export function Banner({
  tone = 'info',
  title,
  children,
  className,
}: {
  tone?: BannerTone;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const styles = BANNER_TONES[tone];
  return (
    <div
      role={tone === 'alert' || tone === 'warning' ? 'status' : undefined}
      className={cn('flex gap-3 rounded-card border p-3.5 text-sm', styles.wrapper, className)}
    >
      <span
        aria-hidden
        className={cn(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
          styles.icon,
        )}
      >
        {styles.glyph}
      </span>
      <div className="space-y-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className="leading-relaxed opacity-90">{children}</div>
      </div>
    </div>
  );
}

/* ───────────────────────────────────────────────────────────── Stat ───── */

export function Stat({
  label,
  value,
  hint,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('rounded-card bg-white p-3.5 shadow-soft dark:bg-ink-900', className)}>
      <p className="text-xs font-medium uppercase tracking-wide text-ink-500 dark:text-ink-400">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-ink-500 dark:text-ink-400">{hint}</p> : null}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────── Toggle ───── */

export function Toggle({
  checked,
  onChange,
  label,
  description,
  id,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  id?: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <div className="text-sm">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        {description ? (
          <p className="mt-0.5 text-xs text-ink-500 dark:text-ink-400">{description}</p>
        ) : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={typeof label === 'string' ? label : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50',
          checked ? 'bg-lavender-500' : 'bg-ink-400/40 dark:bg-ink-700',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all',
            checked ? 'left-[22px]' : 'left-0.5',
          )}
        />
      </button>
    </div>
  );
}

/* ────────────────────────────────────────────────────────── Progress ───── */

export function ProgressBar({
  value,
  max,
  label,
  tone = 'lavender',
}: {
  value: number;
  max: number;
  label?: string;
  tone?: 'lavender' | 'sage';
}) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.round((value / max) * 100));
  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label}
      className="h-2.5 w-full overflow-hidden rounded-full bg-lavender-100 dark:bg-ink-700"
    >
      <div
        className={cn('h-full rounded-full transition-all', tone === 'sage' ? 'bg-sage-500' : 'bg-lavender-500')}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/* ──────────────────────────────────────────────────────── EmptyState ───── */

export function EmptyState({
  title,
  children,
  action,
}: {
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-card border border-dashed border-lavender-200 p-6 text-center dark:border-ink-700">
      <p className="font-medium">{title}</p>
      {children ? (
        <p className="mx-auto mt-1 max-w-md text-sm text-ink-500 dark:text-ink-400">{children}</p>
      ) : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
