import { Link, Navigate } from 'react-router-dom';
import { IconBolt, IconFlame, IconTarget } from '@tabler/icons-react';
import { Logo } from '../components/shared/Logo';
import { ProgressBar } from '../components/shared/ProgressBar';
import { useAuthStore } from '../store/useAuthStore';

const FEATURES = [
  {
    Icon: IconBolt,
    title: 'One honest number',
    body: "Your whole budget distilled into what's safe to spend today — nothing to interpret.",
  },
  {
    Icon: IconFlame,
    title: 'A streak that sticks',
    body: 'A 5-second daily check-in builds the habit. Logging is the whole point.',
  },
  {
    Icon: IconTarget,
    title: 'Goals you reach',
    body: 'Save toward the things that matter and watch the progress add up.',
  },
];

export function Landing() {
  const session = useAuthStore((s) => s.session);
  const user = useAuthStore((s) => s.user);

  // Signed-in users skip the landing.
  if (session) {
    return (
      <Navigate
        to={user && !user.onboarding_complete ? '/onboarding' : '/home'}
        replace
      />
    );
  }

  return (
    <div className="min-h-svh">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <Link
          to="/auth?mode=signin"
          className="text-[15px] font-medium text-muted transition hover:text-white"
        >
          Sign in
        </Link>
      </header>

      <main className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-16 pt-6 md:grid-cols-2 md:gap-12 md:pt-16">
        {/* Copy + CTAs */}
        <div>
          <span className="inline-flex items-center rounded-full bg-accent-soft px-3 py-1 text-[13px] font-medium text-accent">
            Built for college students
          </span>
          <h1 className="mt-5 text-4xl font-bold leading-[1.1] text-white md:text-5xl">
            Know exactly what's{' '}
            <span className="text-accent">safe to spend</span> today.
          </h1>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted">
            Stackd turns your whole budget into one honest number — and a streak
            that keeps you logging. No bank connection required.
          </p>
          <p className="mt-3 text-[17px] font-semibold text-accent">
            Lock in, get stackd.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/auth?mode=signup"
              className="rounded-xl bg-accent px-6 py-3.5 text-center text-[15px] font-semibold text-ink transition hover:bg-accent-strong active:scale-[0.99]"
            >
              Get started — it's free
            </Link>
            <Link
              to="/auth?mode=signin"
              className="rounded-xl border border-hairline px-6 py-3.5 text-center text-[15px] font-medium text-white transition hover:bg-white/5"
            >
              I already have an account
            </Link>
          </div>

          <p className="mt-4 text-[13px] text-faint">
            Free forever. Plus unlocks automatic bank sync.
          </p>
        </div>

        {/* Product mock */}
        <div className="flex justify-center md:justify-end">
          <div className="w-full max-w-sm space-y-4">
            <div className="rounded-3xl border border-accent/15 bg-surface-2 p-6 shadow-lg shadow-black/40">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                Safe to spend today
              </p>
              <p
                className="mt-2 font-bold leading-none text-accent"
                style={{ fontSize: 48 }}
              >
                $43
              </p>
              <p className="mt-2 text-[13px] text-faint">
                Resets Friday · $46/day avg
              </p>
              <div className="mt-4">
                <ProgressBar percent={62} useThreshold height={8} />
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-3xl border border-accent/20 bg-accent-soft p-5">
              <span className="text-3xl">🔥</span>
              <div>
                <p className="text-xl font-bold leading-none text-white">7 days</p>
                <p className="mt-1 text-[13px] text-accent">
                  One full week — impressive
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Features */}
      <section className="mx-auto grid max-w-6xl gap-5 px-6 pb-20 sm:grid-cols-3">
        {FEATURES.map(({ Icon, title, body }) => (
          <div
            key={title}
            className="rounded-2xl border border-hairline bg-surface p-5"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Icon size={20} />
            </span>
            <h3 className="mt-3 text-[15px] font-semibold text-white">{title}</h3>
            <p className="mt-1 text-[15px] leading-relaxed text-muted">{body}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-hairline px-6 py-6 text-center text-[13px] text-faint">
        © {new Date().getFullYear()} Stackd · Spend with confidence.
      </footer>
    </div>
  );
}
