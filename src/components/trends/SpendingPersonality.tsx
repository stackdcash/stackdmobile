import { useMemo, useState } from 'react';
import { BottomSheet } from '../shared/BottomSheet';
import { spendingPersonality } from '../../lib/calculations';
import type {
  Category,
  SpendingPersonalityType,
  Transaction,
} from '../../lib/types';

interface SpendingPersonalityProps {
  transactions: Transaction[];
  categories: Category[];
}

interface PersonalityInfo {
  emoji: string;
  description: string;
  explanation: string;
}

const INFO: Record<SpendingPersonalityType, PersonalityInfo> = {
  'The Planner': {
    emoji: '🗓️',
    description:
      'You spend deliberately, with fewer but more intentional purchases. Money tends to leave your account on your terms, not on impulse.',
    explanation:
      'You log a smaller number of larger, spread-out transactions over the month — a signature of planned rather than reactive spending.',
  },
  'The Impulse Buyer': {
    emoji: '⚡',
    description:
      'You move fast and spend often, usually in small bursts. Logging each one is exactly how that awareness starts to build.',
    explanation:
      'You log many transactions per active day, often small or with high swings in amount — patterns that point to in-the-moment decisions.',
  },
  'The Consistent Spender': {
    emoji: '⚖️',
    description:
      'Your spending is steady and predictable from day to day. That rhythm makes your safe-to-spend number especially reliable.',
    explanation:
      'Your transactions are evenly paced with amounts that stay within a tight range — neither bursty nor unusually time-shifted.',
  },
  'The Night Owl': {
    emoji: '🌙',
    description:
      'A lot of your spending happens after 9pm. Late-night purchases are easy to forget, so logging them keeps your number honest.',
    explanation:
      'A large share of your transactions are timestamped between 9pm and 4am.',
  },
  'The Social Spender': {
    emoji: '🥂',
    description:
      'Food, drinks and fun lead your spending — the stuff that happens around other people. Worth watching, never worth guilt.',
    explanation:
      'Most of your spend lands in social categories like Food & Drink and Fun.',
  },
};

export function SpendingPersonality({
  transactions,
  categories,
}: SpendingPersonalityProps) {
  const [open, setOpen] = useState(false);

  const type = useMemo(
    () => spendingPersonality(transactions, categories),
    [transactions, categories],
  );
  const info = INFO[type];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-3xl border border-hairline bg-surface p-5 text-left"
      >
        <p className="text-[13px] font-medium text-muted">
          Your spending personality
        </p>
        <div className="mt-2 flex items-center gap-3">
          <span className="text-4xl">{info.emoji}</span>
          <div>
            <p className="text-xl font-bold text-white">{type}</p>
            <p className="text-[13px] text-accent">Tap to see how this works</p>
          </div>
        </div>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          {info.description}
        </p>
      </button>

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title="How we figured this out"
      >
        <div className="flex items-center gap-3">
          <span className="text-3xl">{info.emoji}</span>
          <p className="text-lg font-semibold text-white">{type}</p>
        </div>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          {info.explanation}
        </p>
        <p className="mt-3 text-[13px] leading-relaxed text-faint">
          We look at the last 30 days of what you log — when you spend, which
          categories lead, how often you spend, and how much each purchase
          varies — then match it to the closest pattern. The more you log, the
          sharper it gets.
        </p>
      </BottomSheet>
    </>
  );
}
