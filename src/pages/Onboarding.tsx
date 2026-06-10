import { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { IconChevronLeft } from '@tabler/icons-react';
import { useAuthStore } from '../store/useAuthStore';
import { useBudgetStore } from '../store/useBudgetStore';
import { supabase } from '../lib/supabase';
import { CategoryIcon } from '../lib/icons';
import {
  DEFAULT_CATEGORIES,
  FIXED_EXPENSE_SUGGESTIONS,
  GOAL_EMOJIS,
} from '../lib/catalog';
import { CelebrationOverlay } from '../components/shared/CelebrationOverlay';
import { GoPlus } from '../components/upgrade/GoPlus';
import {
  fixedPerPeriod,
  incomePerPeriod,
  periodLengthDays,
} from '../lib/calculations';
import { addDays, formatCurrency, toDateInputValue } from '../lib/format';
import type { PayFrequency } from '../lib/types';

const FREQUENCIES: { value: PayFrequency; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Every 2 weeks' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'irregular', label: 'It varies' },
];

interface CatState {
  name: string;
  icon: string;
  color: string;
  included: boolean;
  limit: string;
}

function ProgressDots({ step }: { step: number }) {
  return (
    <div className="flex justify-center gap-2">
      {[1, 2, 3, 4, 5, 6].map((s) => (
        <span
          key={s}
          className={`h-1.5 rounded-full transition-all ${
            s === step ? 'w-6 bg-accent' : 'w-1.5 bg-white/20'
          }`}
        />
      ))}
    </div>
  );
}

export function Onboarding() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const markOnboardingComplete = useAuthStore((s) => s.markOnboardingComplete);
  const saveBudget = useBudgetStore((s) => s.saveBudget);
  const addFixedExpense = useBudgetStore((s) => s.addFixedExpense);
  const addCategory = useBudgetStore((s) => s.addCategory);
  const addGoal = useBudgetStore((s) => s.addGoal);

  const [step, setStep] = useState(1);

  // Step 1 — income
  const [income, setIncome] = useState('');
  const [frequency, setFrequency] = useState<PayFrequency>('biweekly');
  const [payDate, setPayDate] = useState(
    toDateInputValue(addDays(new Date(), 14)),
  );
  const [savings, setSavings] = useState('');
  const [isStudent, setIsStudent] = useState(true);
  const [hasLoans, setHasLoans] = useState(false);
  const [loanTotal, setLoanTotal] = useState('');
  const [loanMonthlyStr, setLoanMonthlyStr] = useState('');
  const [incomeError, setIncomeError] = useState<string | null>(null);

  const loanMonthly =
    isStudent && hasLoans ? Number.parseFloat(loanMonthlyStr) || 0 : 0;

  // Step 2 — fixed expenses (name -> amount string)
  const [fixed, setFixed] = useState<Record<string, string>>({});

  // Step 3 — categories
  const [cats, setCats] = useState<CatState[]>(
    DEFAULT_CATEGORIES.map((c) => ({
      name: c.name,
      icon: c.icon,
      color: c.color,
      included: true,
      limit: '',
    })),
  );

  // Step 4 — first goal
  const [goalEmoji, setGoalEmoji] = useState('🎯');
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDate, setGoalDate] = useState('');

  // Step 5 — Go Plus (optional)
  const [skipGoal, setSkipGoal] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const [saving, setSaving] = useState(false);
  const [revealAmount, setRevealAmount] = useState<number | null>(null);
  // Guards against persisting twice (e.g. failed checkout, then "Maybe later").
  const persistedRef = useRef(false);

  const toggleFixed = (name: string) => {
    setFixed((prev) => {
      const next = { ...prev };
      if (name in next) delete next[name];
      else next[name] = '';
      return next;
    });
  };

  const next = () => {
    // Income is required — it's what the whole daily number is built on.
    if (step === 1) {
      const value = Number.parseFloat(income);
      if (!Number.isFinite(value) || value <= 0) {
        setIncomeError('Enter an amount greater than $0');
        return;
      }
      if (!payDate) {
        setIncomeError('Pick your next payday');
        return;
      }
      setIncomeError(null);
    }
    if (step === 5) setSkipGoal(false);
    if (step < 6) setStep(step + 1);
  };

  // Advance without saving this step's input. Steps 2–5 are skippable.
  const skipStep = () => {
    if (step === 2) setHasLoans(false);
    if (step === 5) setSkipGoal(true);
    if (step < 6) setStep(step + 1);
  };

  // Persist everything and mark onboarding complete. Guarded so it can be
  // called by both the "Maybe later" path and the Go Plus checkout path
  // without double-inserting rows.
  const persistOnboarding = async (skip: boolean) => {
    if (!user || persistedRef.current) return;
    persistedRef.current = true;

    await saveBudget(user.id, {
      monthly_income: Number.parseFloat(income) || 0,
      monthly_savings: Number.parseFloat(savings) || 0,
      student_loan_total:
        isStudent && hasLoans ? Number.parseFloat(loanTotal) || 0 : 0,
      student_loan_monthly:
        isStudent && hasLoans ? Number.parseFloat(loanMonthlyStr) || 0 : 0,
      pay_frequency: frequency,
      next_pay_date: payDate,
    });

    for (const [name, amt] of Object.entries(fixed)) {
      const value = Number.parseFloat(amt);
      if (Number.isFinite(value) && value > 0) {
        await addFixedExpense(user.id, { name, amount: value });
      }
    }

    for (const c of cats.filter((c) => c.included)) {
      const limit = Number.parseFloat(c.limit);
      await addCategory(user.id, {
        name: c.name,
        icon: c.icon,
        color: c.color,
        weekly_limit: Number.isFinite(limit) && limit > 0 ? limit : null,
      });
    }

    if (!skip && goalName.trim() && Number.parseFloat(goalTarget) > 0) {
      await addGoal(user.id, {
        name: goalName.trim(),
        emoji: goalEmoji,
        target_amount: Number.parseFloat(goalTarget),
        target_date: goalDate || null,
      });
    }

    await supabase
      .from('users')
      .update({ onboarding_complete: true })
      .eq('id', user.id);
    markOnboardingComplete();
  };

  const finishWithReveal = async (skip: boolean) => {
    if (!user || saving) return;
    setSaving(true);
    try {
      await persistOnboarding(skip);
      const totalFixed = Object.values(fixed).reduce(
        (s, a) => s + (Number.parseFloat(a) || 0),
        0,
      );
      const setAside =
        totalFixed + (Number.parseFloat(savings) || 0) + loanMonthly;
      const daily = Math.max(
        0,
        (incomePerPeriod(Number.parseFloat(income) || 0, frequency) -
          fixedPerPeriod(setAside, frequency)) /
          periodLengthDays(frequency),
      );
      setRevealAmount(daily);
    } finally {
      setSaving(false);
    }
  };

  // Save the setup before redirecting to Stripe so returning lands in the app.
  const startPlusCheckout = async () => {
    setLeaving(true);
    await persistOnboarding(skipGoal);
  };

  if (revealAmount !== null) {
    return (
      <CelebrationOverlay
        emoji="🎉"
        heading={`Your number is ${formatCurrency(revealAmount)}/day`}
        subheading="That's what's safe to spend each day. Let's get into it."
        onDismiss={() => navigate('/home', { replace: true })}
      />
    );
  }

  // Already onboarded (and not mid-checkout) — don't sit on the wizard.
  if (user?.onboarding_complete && !leaving) {
    return <Navigate to="/home" replace />;
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-md flex-col px-6 pb-8 pt-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Back"
          onClick={() => step > 1 && setStep(step - 1)}
          className={`flex h-9 w-9 items-center justify-center rounded-full ${
            step > 1 ? 'text-white' : 'invisible'
          }`}
        >
          <IconChevronLeft size={24} />
        </button>
        <ProgressDots step={step} />
        <span className="h-9 w-9" />
      </div>

      <div key={step} className="mt-8 flex-1 animate-slide-in">
        {step === 1 && (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white">
              What comes in each month?
            </h1>
            <div>
              <div className="flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
                <span className="text-2xl text-faint">$</span>
                <input
                  type="number"
                  inputMode="decimal"
                  value={income}
                  onChange={(e) => setIncome(e.target.value)}
                  placeholder="1,400"
                  className="w-full bg-transparent px-2 py-4 text-2xl font-semibold text-white placeholder:text-faint focus:outline-none"
                />
              </div>
              {incomeError && (
                <p className="mt-1.5 text-[13px] text-danger">{incomeError}</p>
              )}
            </div>

            <div>
              <p className="mb-2 text-[15px] text-muted">How often?</p>
              <div className="grid grid-cols-2 gap-2">
                {FREQUENCIES.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setFrequency(f.value)}
                    className={`rounded-xl border py-3 text-[15px] font-medium transition ${
                      frequency === f.value
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-hairline text-muted'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-[15px] text-muted">When's your next payday?</p>
              <input
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3.5 text-[15px] text-white focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <p className="mb-2 text-[15px] text-muted">
                Save each month? <span className="text-faint">(optional)</span>
              </p>
              <div className="flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
                <span className="text-faint">$</span>
                <input
                  type="number"
                  inputMode="decimal"
                  value={savings}
                  onChange={(e) => setSavings(e.target.value)}
                  placeholder="0"
                  className="w-full bg-transparent px-2 py-3.5 text-[15px] text-white placeholder:text-faint focus:outline-none"
                />
              </div>
              <p className="mt-1.5 text-[13px] text-faint">
                We'll set this aside first, so your daily number is what's
                really yours to spend.
              </p>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white">Student loans</h1>
            <p className="text-[15px] text-muted">
              Put a little toward your loans each month to chip away at the
              balance — and keep interest from piling up.
            </p>

            <div>
              <p className="mb-2 text-[15px] text-muted">
                Are you a college student?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsStudent(true)}
                  className={`rounded-xl border py-3 text-[15px] font-medium transition ${
                    isStudent
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-hairline text-muted'
                  }`}
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setIsStudent(false)}
                  className={`rounded-xl border py-3 text-[15px] font-medium transition ${
                    !isStudent
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-hairline text-muted'
                  }`}
                >
                  No
                </button>
              </div>

              {isStudent && (
                <div className="mt-4">
                  <p className="mb-2 text-[15px] text-muted">
                    Do you have student loans?{' '}
                    <span className="text-faint">(optional)</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setHasLoans(true)}
                      className={`rounded-xl border py-3 text-[15px] font-medium transition ${
                        hasLoans
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-hairline text-muted'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setHasLoans(false)}
                      className={`rounded-xl border py-3 text-[15px] font-medium transition ${
                        !hasLoans
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-hairline text-muted'
                      }`}
                    >
                      No
                    </button>
                  </div>
                  {hasLoans && (
                    <div className="mt-3 space-y-3">
                      <div className="flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
                        <span className="text-faint">$</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          value={loanTotal}
                          onChange={(e) => setLoanTotal(e.target.value)}
                          placeholder="Total owed"
                          className="w-full bg-transparent px-2 py-3 text-[15px] text-white placeholder:text-faint focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
                        <span className="text-faint">$</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          value={loanMonthlyStr}
                          onChange={(e) => setLoanMonthlyStr(e.target.value)}
                          placeholder="Put toward them each month"
                          className="w-full bg-transparent px-2 py-3 text-[15px] text-white placeholder:text-faint focus:outline-none"
                        />
                      </div>
                      {loanMonthly > 0 && (
                        <p className="text-[13px] text-faint">
                          {formatCurrency(loanMonthly)}/month comes off your
                          safe-to-spend, chipping away at the balance.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h1 className="text-2xl font-bold text-white">
              Any bills that repeat every month?
            </h1>
            <p className="text-[15px] text-muted">
              Tap the ones you have — all skippable.
            </p>
            <div className="space-y-2">
              {FIXED_EXPENSE_SUGGESTIONS.map((s) => {
                const active = s.name in fixed;
                return (
                  <div key={s.name}>
                    <button
                      type="button"
                      onClick={() => toggleFixed(s.name)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                        active
                          ? 'border-accent bg-accent-soft'
                          : 'border-hairline'
                      }`}
                    >
                      <CategoryIcon
                        name={s.icon}
                        size={20}
                        className={active ? 'text-accent' : 'text-muted'}
                      />
                      <span
                        className={`text-[15px] font-medium ${
                          active ? 'text-accent' : 'text-white'
                        }`}
                      >
                        {s.name}
                      </span>
                    </button>
                    {active && (
                      <div className="mt-2 flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
                        <span className="text-faint">$</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          autoFocus
                          value={fixed[s.name]}
                          onChange={(e) =>
                            setFixed((prev) => ({
                              ...prev,
                              [s.name]: e.target.value,
                            }))
                          }
                          placeholder="0"
                          className="w-full bg-transparent px-2 py-3 text-[15px] text-white placeholder:text-faint focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <h1 className="text-2xl font-bold text-white">
              What do you usually spend on?
            </h1>
            <p className="text-[15px] text-muted">
              Set an optional weekly limit for each.
            </p>
            <div className="space-y-2">
              {cats.map((c, i) => (
                <div
                  key={c.name}
                  className={`rounded-xl border px-4 py-3 transition ${
                    c.included ? 'border-hairline' : 'border-hairline opacity-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setCats((prev) =>
                          prev.map((p, idx) =>
                            idx === i ? { ...p, included: !p.included } : p,
                          ),
                        )
                      }
                      className="flex flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-full"
                        style={{ backgroundColor: `${c.color}22`, color: c.color }}
                      >
                        <CategoryIcon name={c.icon} size={18} />
                      </span>
                      <span className="text-[15px] font-medium text-white">
                        {c.name}
                      </span>
                    </button>
                    {c.included && (
                      <div className="flex w-28 items-center rounded-lg bg-surface-3 px-3">
                        <span className="text-[13px] text-faint">$</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          value={c.limit}
                          onChange={(e) =>
                            setCats((prev) =>
                              prev.map((p, idx) =>
                                idx === i ? { ...p, limit: e.target.value } : p,
                              ),
                            )
                          }
                          placeholder="wk"
                          className="w-full bg-transparent py-2 pl-1 text-[15px] text-white placeholder:text-faint focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            <h1 className="text-2xl font-bold text-white">
              What are you saving for?
            </h1>
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {GOAL_EMOJIS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setGoalEmoji(e)}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 text-2xl transition ${
                    goalEmoji === e
                      ? 'border-accent bg-accent-soft'
                      : 'border-transparent bg-surface-3'
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
            <input
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="Goal name (e.g. Spring Break)"
              className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none"
            />
            <div className="flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
              <span className="text-faint">$</span>
              <input
                type="number"
                inputMode="decimal"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="Target amount"
                className="w-full bg-transparent px-2 py-3 text-[15px] text-white placeholder:text-faint focus:outline-none"
              />
            </div>
            <input
              type="date"
              value={goalDate}
              onChange={(e) => setGoalDate(e.target.value)}
              className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white focus:border-accent focus:outline-none"
            />
          </div>
        )}

        {step === 6 && (
          <div className="space-y-5">
            <div className="rounded-xl border border-accent/20 bg-accent-soft px-4 py-3 text-center text-[13px] text-accent">
              Optional — you can always upgrade later from Settings.
            </div>
            <GoPlus onBeforeCheckout={startPlusCheckout} />
          </div>
        )}
      </div>

      <div className="space-y-3 pt-6">
        {step < 6 ? (
          <>
            <button
              type="button"
              onClick={next}
              className="w-full rounded-xl bg-accent py-4 text-[15px] font-semibold text-ink transition active:scale-[0.99]"
            >
              Continue
            </button>
            {step > 1 && (
              <button
                type="button"
                onClick={skipStep}
                className="w-full py-1 text-[15px] font-medium text-faint"
              >
                Skip for now
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={() => void finishWithReveal(skipGoal)}
            disabled={saving}
            className="w-full py-2 text-[15px] font-medium text-faint disabled:opacity-60"
          >
            {saving ? 'Setting up…' : 'Maybe later'}
          </button>
        )}
      </div>
    </div>
  );
}
