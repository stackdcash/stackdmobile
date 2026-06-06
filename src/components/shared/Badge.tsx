import type { ReactNode } from 'react';

type BadgeTone = 'accent' | 'warn' | 'danger' | 'muted';

const TONES: Record<BadgeTone, string> = {
  accent: 'bg-accent-soft text-accent',
  warn: 'bg-warn/15 text-warn',
  danger: 'bg-danger/15 text-danger',
  muted: 'bg-white/10 text-muted',
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

export function Badge({ children, tone = 'accent', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-medium ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
