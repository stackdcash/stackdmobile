import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BottomSheet } from '../shared/BottomSheet';
import { GOAL_EMOJIS } from '../../lib/catalog';
import type { GoalInput } from '../../store/useBudgetStore';

const schema = z.object({
  name: z.string().trim().min(1, 'Give your goal a name'),
  target_amount: z
    .number({ message: 'Enter a target amount' })
    .positive('Must be more than $0'),
  target_date: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface AddGoalModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: GoalInput) => Promise<unknown> | void;
}

export function AddGoalModal({ open, onClose, onCreate }: AddGoalModalProps) {
  const [emoji, setEmoji] = useState('🎯');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', target_date: '' },
  });

  const close = () => {
    reset();
    setEmoji('🎯');
    onClose();
  };

  const submit = handleSubmit(async (values) => {
    await onCreate({
      name: values.name.trim(),
      emoji,
      target_amount: values.target_amount,
      target_date: values.target_date ? values.target_date : null,
    });
    close();
  });

  return (
    <BottomSheet open={open} onClose={close} title="New goal">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <p className="mb-2 text-[13px] text-muted">Pick an emoji</p>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {GOAL_EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setEmoji(e)}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 text-2xl transition ${
                  emoji === e
                    ? 'border-accent bg-accent-soft'
                    : 'border-transparent bg-surface-3'
                }`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[13px] text-muted">Goal name</label>
          <input
            {...register('name')}
            placeholder="Spring Break"
            className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none"
          />
          {errors.name && (
            <p className="mt-1 text-[13px] text-danger">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-[13px] text-muted">
            Target amount
          </label>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            {...register('target_amount', { valueAsNumber: true })}
            placeholder="500"
            className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none"
          />
          {errors.target_amount && (
            <p className="mt-1 text-[13px] text-danger">
              {errors.target_amount.message}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-[13px] text-muted">
            Target date <span className="text-faint">(optional)</span>
          </label>
          <input
            type="date"
            {...register('target_date')}
            className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white focus:border-accent focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-accent py-3.5 text-[15px] font-semibold text-ink transition active:scale-[0.99] disabled:opacity-60"
        >
          Create goal
        </button>
      </form>
    </BottomSheet>
  );
}
