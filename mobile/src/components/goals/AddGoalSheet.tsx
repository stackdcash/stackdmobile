import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { colors, radii } from '@/lib/theme';
import { GOAL_EMOJIS } from '@/lib/catalog';
import type { GoalInput } from '@/store/useBudgetStore';
import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { Field, MoneyField } from '@/components/ui/Field';
import { Sheet } from '@/components/ui/Sheet';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

interface AddGoalSheetProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: GoalInput) => Promise<unknown> | void;
}

function GoalForm({
  onCreate,
  onClose,
}: {
  onCreate: AddGoalSheetProps['onCreate'];
  onClose: () => void;
}) {
  const [emoji, setEmoji] = useState('🎯');
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [date, setDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; target?: string }>({});

  const submit = async () => {
    const nextErrors: typeof errors = {};
    const targetValue = Number.parseFloat(target);
    if (!name.trim()) nextErrors.name = 'Give your goal a name';
    if (!Number.isFinite(targetValue) || targetValue <= 0) {
      nextErrors.target = 'Enter a target amount more than $0';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onCreate({
        name: name.trim(),
        emoji,
        target_amount: targetValue,
        target_date: date || null,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={{ gap: 16 }}>
      <View>
        <Txt size={13} c={colors.muted} style={{ marginBottom: 8 }}>
          Pick an emoji
        </Txt>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
          keyboardShouldPersistTaps="handled"
        >
          {GOAL_EMOJIS.map((e) => (
            <Tap
              key={e}
              onPress={() => setEmoji(e)}
              style={{
                width: 44,
                height: 44,
                borderRadius: radii.md,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: emoji === e ? colors.accent : 'transparent',
                backgroundColor:
                  emoji === e ? colors.accentSoft : colors.surface3,
              }}
            >
              <Txt size={22}>{e}</Txt>
            </Tap>
          ))}
        </ScrollView>
      </View>

      <Field
        label="Goal name"
        placeholder="Spring Break"
        value={name}
        onChangeText={(v) => {
          setName(v);
          if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
        }}
        error={errors.name}
      />

      <MoneyField
        label="Target amount"
        placeholder="500"
        value={target}
        onChangeText={(v) => {
          setTarget(v);
          if (errors.target) setErrors((p) => ({ ...p, target: undefined }));
        }}
        error={errors.target}
      />

      <DateField
        label="Target date"
        optional
        value={date}
        onChange={setDate}
        minimumDate={new Date()}
        placeholder="Pick a date"
      />

      <Button
        title="Create goal"
        onPress={() => void submit()}
        loading={submitting}
      />
    </View>
  );
}

export function AddGoalSheet({ open, onClose, onCreate }: AddGoalSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title="New goal">
      <GoalForm onCreate={onCreate} onClose={onClose} />
    </Sheet>
  );
}
