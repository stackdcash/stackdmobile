import { Link, Navigate } from 'react-router-dom';
import {
  IconAlertTriangle,
  IconBell,
  IconBolt,
  IconCalendarMonth,
  IconChartBar,
  IconCheck,
  IconFlame,
  IconReceipt,
  IconTarget,
  IconWallet,
  type TablerIcon,
} from '@tabler/icons-react';
import { Logo } from '../components/shared/Logo';
import { ProgressBar } from '../components/shared/ProgressBar';
import { useAuthStore } from '../store/useAuthStore';

const PILLARS = [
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

const STEPS = [
  {
    title: 'Set up in a minute',
    body: 'Tell Stackd your monthly income, the bills that repeat, and how much you want to save.',
  },
  {
    title: 'Log as you spend',
    body: 'A few taps per purchase — no bank connection, no spreadsheets, no receipts to keep.',
  },
  {
    title: 'Live by one number',
    body: "Open the app and see exactly what's safe to spend today. That's the whole job.",
  },
];

const MORE_FEATURES: { Icon: TablerIcon; title: string; body: string }[] = [
  {
    Icon: IconCalendarMonth,
    title: 'Spending calendar',
    body: "Every day's spending at a glance — tap any day to see where it went.",
  },
  {
    Icon: IconChartBar,
    title: 'Trends & personality',
    body: 'Weekly charts, category breakdowns, and your spending personality.',
  },
  {
    Icon: IconReceipt,
    title: 'Where your paycheck goes',
    body: 'A clean split of bills, savings, and the money left for everyday life.',
  },
  {
    Icon: IconWallet,
    title: 'Money that rolls over',
    body: "Underspend today and it's added to tomorrow. Skip the coffee, feel the win.",
  },
  {
    Icon: IconAlertTriangle,
    title: 'Gentle heads-ups',
    body: "A nudge when you're near a limit — a heads-up, never a guilt trip.",
  },
  {
    Icon: IconBell,
    title: 'Daily reminders',
    body: 'An optional check-in nudge so your streak stays alive.',
  },
];

const FREE_INCLUDES = [
  'Unlimited expense logging',
  'Safe-to-spend with rollover',
  'Unlimited categories & goals',
  'Trends, calendar & personality',
  'Daily check-in reminders',
];

const PLUS_INCLUDES = [
  'Automatic bank sync',
  'Accountability buddy',
  'Financial aid semester planner',
];

const FAQS = [
  {
    q: 'Do I need to connect my bank?',
    a: "Nope. Logging by hand is the point — it's a 5-second habit that builds real awareness. Automatic bank sync is coming as a Plus feature for when you want it.",
  },
  {
    q: 'Is it actually free?',
    a: 'Yes — everything you see here is free. A paid Plus tier (bank sync and more) is on the way, but the core app stays free.',
  },
  {
    q: "How's my 'safe to spend' figured out?",
    a: 'We take your income, subtract your bills and anything you set aside (savings or student loans), then spread the rest across the days until payday. By default, unspent money rolls over to the next day — but you can switch that off.',
  },
  {
    q: 'Will it nag me?',
    a: 'Only if you want. Turn on a gentle daily reminder — and the tone is always encouraging, never guilt-trippy.',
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

      {/* Hero */}
      <main className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-16 pt-6 md:grid-cols-2 md:gap-12 md:pt-16">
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
            Free, forever — no bank connection needed.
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
                $42.50
              </p>
              <p className="mt-2 text-[13px] text-faint">
                Resets Friday · $46.15/day avg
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

      {/* Pillars */}
      <section className="mx-auto grid max-w-6xl gap-5 px-6 pb-16 sm:grid-cols-3">
        {PILLARS.map(({ Icon, title, body }) => (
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

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <h2 className="text-center text-2xl font-bold text-white md:text-3xl">
          How it works
        </h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step.title} className="text-center sm:text-left">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-[15px] font-bold text-ink max-sm:mx-auto">
                {i + 1}
              </span>
              <h3 className="mt-3 text-lg font-semibold text-white">
                {step.title}
              </h3>
              <p className="mt-1 text-[15px] leading-relaxed text-muted">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* More features */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <h2 className="text-center text-2xl font-bold text-white md:text-3xl">
          More than a tracker
        </h2>
        <p className="mx-auto mt-2 max-w-md text-center text-[15px] text-muted">
          Everything you need to actually stay on top of your money.
        </p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MORE_FEATURES.map(({ Icon, title, body }) => (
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
        </div>
      </section>

      {/* Pricing */}
      <section className="mx-auto max-w-3xl px-6 py-12">
        <h2 className="text-center text-2xl font-bold text-white md:text-3xl">
          Simple pricing
        </h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <div className="rounded-3xl border border-accent/30 bg-surface p-6">
            <p className="text-[15px] font-semibold text-white">Free</p>
            <p className="mt-1">
              <span className="text-3xl font-bold text-white">$0</span>
              <span className="text-[13px] text-faint"> / forever</span>
            </p>
            <ul className="mt-4 space-y-2">
              {FREE_INCLUDES.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-2 text-[14px] text-muted"
                >
                  <IconCheck size={16} className="mt-0.5 shrink-0 text-accent" />
                  {f}
                </li>
              ))}
            </ul>
            <Link
              to="/auth?mode=signup"
              className="mt-5 block rounded-xl bg-accent py-3 text-center text-[15px] font-semibold text-ink transition hover:bg-accent-strong"
            >
              Get started
            </Link>
          </div>

          <div className="rounded-3xl border border-hairline bg-surface p-6">
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-semibold text-white">Plus</p>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-medium text-muted">
                Coming soon
              </span>
            </div>
            <p className="mt-1 text-[13px] text-faint">Everything in Free, plus:</p>
            <ul className="mt-4 space-y-2">
              {PLUS_INCLUDES.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-2 text-[14px] text-muted"
                >
                  <IconCheck size={16} className="mt-0.5 shrink-0 text-faint" />
                  {f}
                </li>
              ))}
            </ul>
            <div className="mt-5 rounded-xl border border-hairline py-3 text-center text-[15px] font-medium text-faint">
              Coming soon
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-2xl px-6 py-12">
        <h2 className="text-center text-2xl font-bold text-white md:text-3xl">
          Questions
        </h2>
        <div className="mt-8 space-y-3">
          {FAQS.map(({ q, a }) => (
            <details
              key={q}
              className="group rounded-2xl border border-hairline bg-surface p-4"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between text-[15px] font-medium text-white">
                {q}
                <span className="ml-3 text-faint transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-3xl px-6 py-16 text-center">
        <h2 className="text-3xl font-bold text-white md:text-4xl">
          Ready to get stackd?
        </h2>
        <p className="mx-auto mt-3 max-w-md text-[17px] text-muted">
          One number, a daily habit, and money that finally makes sense.
        </p>
        <Link
          to="/auth?mode=signup"
          className="mt-7 inline-block rounded-xl bg-accent px-7 py-4 text-[15px] font-semibold text-ink transition hover:bg-accent-strong active:scale-[0.99]"
        >
          Get started — it's free
        </Link>
      </section>

      <footer className="border-t border-hairline px-6 py-6 text-center text-[13px] text-faint">
        © {new Date().getFullYear()} Stackd · Spend with confidence.
      </footer>
    </div>
  );
}
