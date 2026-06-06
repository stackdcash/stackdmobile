import { Link } from 'react-router-dom';
import { IconLink } from '@tabler/icons-react';

/** Free-tier upsell shown at the bottom of QuickAdd. */
export function UpgradeBanner() {
  return (
    <Link
      to="/upgrade"
      className="flex items-center gap-3 rounded-2xl border border-hairline bg-surface p-3.5"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
        <IconLink size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium text-white">Connect your bank</p>
        <p className="text-[13px] text-faint">Auto-import every transaction</p>
      </div>
      <span className="shrink-0 rounded-full bg-accent px-3 py-1.5 text-[13px] font-semibold text-ink">
        Go Plus →
      </span>
    </Link>
  );
}
