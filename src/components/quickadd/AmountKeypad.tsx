import { useRef } from 'react';
import { IconBackspace } from '@tabler/icons-react';

interface AmountKeypadProps {
  /** The raw entered string, e.g. "12.50". Owned by the parent. */
  value: string;
  onChange: (next: string) => void;
}

const MAX_AMOUNT = 9999.99;

function haptic() {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(10);
  }
}

const KEYS: string[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

export function AmountKeypad({ value, onChange }: AmountKeypadProps) {
  const holdTimer = useRef<number | undefined>(undefined);
  const cleared = useRef(false);

  const numeric = Number.parseFloat(value) || 0;
  const display = value === '' ? '0' : value;

  const pressDigit = (key: string) => {
    haptic();
    if (key === '.') {
      if (value.includes('.')) return;
      onChange(value === '' ? '0.' : `${value}.`);
      return;
    }
    // Cap at two decimal places.
    const dot = value.indexOf('.');
    if (dot >= 0 && value.length - dot > 2) return;
    // Replace a lone leading zero so "0" + "5" => "5".
    const next = value === '0' ? key : value + key;
    if ((Number.parseFloat(next) || 0) > MAX_AMOUNT) return;
    onChange(next);
  };

  const backspace = () => {
    haptic();
    onChange(value.slice(0, -1));
  };

  const onBackDown = () => {
    cleared.current = false;
    holdTimer.current = window.setTimeout(() => {
      cleared.current = true;
      haptic();
      onChange(''); // hold 500ms clears everything
    }, 500);
  };

  const onBackUp = () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    if (!cleared.current) backspace();
  };

  const onBackCancel = () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
  };

  return (
    <div>
      <div className="py-6 text-center">
        <span
          className={`font-bold tabular-nums transition-colors ${
            numeric > 0 ? 'text-accent' : 'text-faint'
          }`}
          style={{ fontSize: 56 }}
        >
          ${display}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {KEYS.map((key) =>
          key === 'back' ? (
            <button
              key="back"
              type="button"
              aria-label="Backspace (hold to clear)"
              onPointerDown={onBackDown}
              onPointerUp={onBackUp}
              onPointerLeave={onBackCancel}
              className="flex h-14 items-center justify-center rounded-2xl text-white transition active:bg-white/10"
            >
              <IconBackspace size={24} />
            </button>
          ) : (
            <button
              key={key}
              type="button"
              onClick={() => pressDigit(key)}
              className="h-14 rounded-2xl text-2xl font-semibold text-white transition active:bg-white/10"
            >
              {key}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
