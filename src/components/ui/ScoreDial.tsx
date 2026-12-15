import { cn } from './index';

/**
 * The diet-score dial. A plain SVG ring so it renders on the server, needs no
 * client JavaScript, and is fully described to assistive tech via `role="img"`.
 */
export function ScoreDial({
  value,
  max = 10,
  size = 140,
  label,
  sublabel,
  className,
}: {
  value: number;
  max?: number;
  size?: number;
  label?: string;
  sublabel?: string;
  className?: string;
}) {
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = max <= 0 ? 0 : Math.min(1, Math.max(0, value / max));
  const dash = circumference * ratio;

  return (
    <div
      role="img"
      aria-label={label ? `${label}: ${value} out of ${max}` : `${value} out of ${max}`}
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-lavender-100 dark:stroke-ink-700"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          className="stroke-lavender-500 transition-[stroke-dasharray] duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold tracking-tight">
          {(Math.round(value * 10) / 10).toFixed(1)}
        </span>
        <span className="text-xs text-ink-500 dark:text-ink-400">out of {max}</span>
        {sublabel ? <span className="mt-0.5 text-xs font-medium">{sublabel}</span> : null}
      </div>
    </div>
  );
}
