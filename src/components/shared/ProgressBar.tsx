import { clamp } from '../../lib/format';

interface ProgressBarProps {
  /** Progress as a percentage (0–100+, values over 100 render as full). */
  percent: number;
  /** Explicit fill color (hex or CSS var). Ignored below thresholds when
   *  useThreshold is on. */
  color?: string;
  /** White/base → amber at 75% → red at 95%. */
  useThreshold?: boolean;
  height?: number;
  className?: string;
}

export function ProgressBar({
  percent,
  color,
  useThreshold = false,
  height = 8,
  className = '',
}: ProgressBarProps) {
  const width = clamp(percent, 0, 100);

  let fill = color ?? 'var(--color-accent)';
  if (useThreshold) {
    if (percent >= 95) fill = 'var(--color-danger)';
    else if (percent >= 75) fill = 'var(--color-warn)';
    else fill = color ?? '#ffffff';
  }

  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-white/10 ${className}`}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(width)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={{ width: `${width}%`, background: fill }}
      />
    </div>
  );
}
