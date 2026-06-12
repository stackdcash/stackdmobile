import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { colors } from '@/lib/theme';
import { spendingPersonality } from '@/lib/calculations';
import type {
  Category,
  SpendingPersonalityType,
  Transaction,
} from '@/lib/types';
import { Sheet } from '@/components/ui/Sheet';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';
import { Card } from '@/components/ui/Card';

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
      <Tap onPress={() => setOpen(true)} scaleTo={0.98}>
        <Card>
          <Txt size={13} w="medium" c={colors.muted}>
            Your spending personality
          </Txt>
          <View
            style={{
              marginTop: 8,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <Txt size={38}>{info.emoji}</Txt>
            <View>
              <Txt size={20} w="bold">
                {type}
              </Txt>
              <Txt size={13} c={colors.accent} style={{ marginTop: 2 }}>
                Tap to see how this works
              </Txt>
            </View>
          </View>
          <Txt size={15} c={colors.muted} lineHeight={22} style={{ marginTop: 12 }}>
            {info.description}
          </Txt>
        </Card>
      </Tap>

      <Sheet open={open} onClose={() => setOpen(false)} title="How we figured this out">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Txt size={30}>{info.emoji}</Txt>
          <Txt size={18} w="semibold">
            {type}
          </Txt>
        </View>
        <Txt size={15} c={colors.muted} lineHeight={22} style={{ marginTop: 12 }}>
          {info.explanation}
        </Txt>
        <Txt size={13} c={colors.faint} lineHeight={19} style={{ marginTop: 12 }}>
          We look at the last 30 days of what you log — when you spend, which
          categories lead, how often you spend, and how much each purchase
          varies — then match it to the closest pattern. The more you log, the
          sharper it gets.
        </Txt>
      </Sheet>
    </>
  );
}
