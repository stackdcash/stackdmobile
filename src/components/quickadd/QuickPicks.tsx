import { formatCompact } from '../../lib/format';
import type { QuickPick } from '../../lib/types';

interface QuickPicksProps {
  picks: QuickPick[];
  onPick: (pick: QuickPick) => void;
}

export function QuickPicks({ picks, onPick }: QuickPicksProps) {
  if (picks.length === 0) return null;

  return (
    <div>
      <p className="mb-2 text-[13px] font-medium text-muted">Quick picks</p>
      <div className="flex flex-wrap gap-2">
        {picks.map((pick) => (
          <button
            key={`${pick.merchant}-${pick.amount}`}
            type="button"
            onClick={() => onPick(pick)}
            className="flex items-center gap-2 rounded-full border border-hairline bg-surface px-3.5 py-2 transition active:bg-white/10"
          >
            <span className="text-[15px] font-medium text-white">
              {pick.merchant}
            </span>
            <span className="text-[13px] text-muted">
              {formatCompact(pick.amount)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
