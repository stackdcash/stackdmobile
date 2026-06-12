import { View } from 'react-native';
import { colors, radii } from '@/lib/theme';
import { formatCompact } from '@/lib/format';
import type { QuickPick } from '@/lib/types';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

interface QuickPicksProps {
  picks: QuickPick[];
  onPick: (pick: QuickPick) => void;
}

/** One-tap repeats of the user's most-logged merchant+amount pairs. */
export function QuickPicks({ picks, onPick }: QuickPicksProps) {
  if (picks.length === 0) return null;

  return (
    <View>
      <Txt size={13} w="medium" c={colors.muted} style={{ marginBottom: 8 }}>
        Quick picks
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {picks.map((pick) => (
          <Tap
            key={`${pick.merchant}-${pick.amount}`}
            onPress={() => onPick(pick)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              borderRadius: radii.full,
              borderWidth: 1,
              borderColor: colors.hairline,
              backgroundColor: colors.surface,
              paddingHorizontal: 14,
              paddingVertical: 9,
            }}
          >
            <Txt size={15} w="medium">
              {pick.merchant}
            </Txt>
            <Txt size={13} c={colors.muted} tabular>
              {formatCompact(pick.amount)}
            </Txt>
          </Tap>
        ))}
      </View>
    </View>
  );
}
