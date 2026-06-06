interface StreakCardProps {
  streakCount: number;
  /** 7 booleans, Mon–Sun. */
  weekDays: boolean[];
  checkedInToday: boolean;
}

const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** Encouraging copy that escalates with streak length. */
function getStreakCopy(count: number): string {
  if (count >= 30) return "A genuine habit. You've got this.";
  if (count >= 14) return 'Two weeks strong';
  if (count >= 7) return 'One full week — impressive';
  if (count >= 3) return "You're building something";
  if (count >= 1) return 'A great start';
  return 'Check in to start your streak';
}

export function StreakCard({
  streakCount,
  weekDays,
  checkedInToday,
}: StreakCardProps) {
  // Today as a Mon–Sun index (0 = Monday).
  const todayIndex = (new Date().getDay() + 6) % 7;

  return (
    <section className="rounded-3xl border border-accent/20 bg-accent-soft p-5">
      <div className="flex items-center gap-3">
        <span className="text-3xl">🔥</span>
        <div>
          <p className="text-2xl font-bold leading-none text-white">
            {streakCount} {streakCount === 1 ? 'day' : 'days'}
          </p>
          <p className="mt-1 text-[13px] text-accent">
            {getStreakCopy(streakCount)}
          </p>
        </div>
      </div>

      <div className="mt-4 flex justify-between">
        {weekDays.map((filled, i) => {
          const isTodayPending = i === todayIndex && !checkedInToday;
          return (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <span
                className={[
                  'h-3.5 w-3.5 rounded-full',
                  filled
                    ? 'bg-accent'
                    : 'border border-accent/40 bg-transparent',
                  isTodayPending ? 'animate-pulse-dot' : '',
                ].join(' ')}
              />
              <span className="text-[11px] text-faint">{WEEKDAY_LETTERS[i]}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
