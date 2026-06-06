import { useState } from 'react';
import type { Mood } from '../../lib/types';

interface CheckInPromptProps {
  onComplete: (mood: Mood) => void | Promise<void>;
}

const MOODS: { mood: Mood; emoji: string; label: string }[] = [
  { mood: 'stressed', emoji: '😬', label: 'Stressed' },
  { mood: 'neutral', emoji: '😐', label: 'Neutral' },
  { mood: 'confident', emoji: '😊', label: 'Confident' },
];

/**
 * Full-screen daily check-in shown before Home on the first open of each
 * calendar day. One tap → logged → Home. Designed to take under 5 seconds.
 */
export function CheckInPrompt({ onComplete }: CheckInPromptProps) {
  const [submitting, setSubmitting] = useState(false);

  const choose = async (mood: Mood) => {
    if (submitting) return;
    setSubmitting(true);
    await onComplete(mood);
  };

  return (
    <div className="fixed inset-0 z-50 flex animate-fade-in flex-col items-center justify-center gap-10 bg-ink px-8 text-center">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-faint">
          Daily check-in
        </p>
        <h2 className="mt-3 text-2xl font-bold text-white">
          How are you feeling about your spending today?
        </h2>
      </div>

      <div className="flex w-full max-w-sm justify-between gap-3">
        {MOODS.map(({ mood, emoji, label }) => (
          <button
            key={mood}
            type="button"
            disabled={submitting}
            onClick={() => choose(mood)}
            className="flex flex-1 flex-col items-center gap-2 rounded-2xl border border-hairline bg-surface py-5 transition active:scale-95 disabled:opacity-50"
          >
            <span className="text-4xl">{emoji}</span>
            <span className="text-[13px] font-medium text-muted">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
