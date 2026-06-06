import { IconAlertTriangle } from '@tabler/icons-react';
import type { ReactNode } from 'react';

interface AlertBannerProps {
  level: 'warn' | 'danger';
  children: ReactNode;
}

export function AlertBanner({ level, children }: AlertBannerProps) {
  const styles =
    level === 'danger'
      ? 'border-danger/30 bg-danger/10 text-danger'
      : 'border-warn/30 bg-warn/10 text-warn';

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 ${styles}`}
    >
      <IconAlertTriangle size={18} className="mt-0.5 shrink-0" />
      <p className="text-[14px] leading-snug">{children}</p>
    </div>
  );
}
