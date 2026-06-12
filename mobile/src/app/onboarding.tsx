import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { IconChevronLeft } from '@tabler/icons-react-native';
import { colors, radii, screenX, withAlpha } from '@/lib/theme';
import {
  DEFAULT_CATEGORIES,
  FIXED_EXPENSE_SUGGESTIONS,
  GOAL_EMOJIS,
} from '@/lib/catalog';
import {
  fixedPerPeriod,
  incomePerPeriod,
  periodLengthDays,
} from '@/lib/calculations';
import { addDays, formatCurrency, toDateInputValue } from '@/lib/format';
import { CategoryIcon } from '@/lib/icons';
import { supabase } from '@/lib/supabase';
import type { PayFrequency } from '@/lib/types';
import { useAuthStore } from '@/store/useAuthStore';
import { useBudgetStore } from '@/store/useBudgetStore';
import { Button } from '@/components/ui/Button';
import { CelebrationOverlay } from '@/components/ui/CelebrationOverlay';
import { DateField } from '@/components/ui/DateField';
import { Field, MoneyField } from '@/components/ui/Field';
import { OptionButton } from '@/components/ui/OptionButton';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';
import { GoPlus } from '@/components/upgrade/GoPlus';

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
    <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
      {[1, 2, 3, 4, 5, 6].map((s) => (
        <View
          key={s}
          style={{
            height: 6,
            width: s === step ? 24 : 6,
            borderRadius: 3,
            backgroundColor:
              s === step ? colors.accent : withAlpha(colors.white, 0.2),
          }}
        />
      ))}
    </View>
  );
}

function StepTitle({ children }: { children: string }) {
  return (
    <Txt size={24} w="bold" lineHeight={31}>
      {children}
    </Txt>
  );
}

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const session = useAuthStore((s) => s.session);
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
  const [payDate, setPayDate] = useState(toDateInputValue(addDays(new Date(), 14)));
  const [savings, setSavings] = useState('');
  const [incomeError, setIncomeError] = useState<string | null>(null);

  // Step 2 — student loans
  const [isStudent, setIsStudent] = useState(true);
  const [hasLoans, setHasLoans] = useState(false);
  const [loanTotal, setLoanTotal] = useState('');
  const [loanMonthlyStr, setLoanMonthlyStr] = useState('');

  const loanMonthly =
    isStudent && hasLoans ? Number.parseFloat(loanMonthlyStr) || 0 : 0;

  // Step 3 — fixed expenses (name -> amount string)
  const [fixed, setFixed] = useState<Record<string, string>>({});

  // Step 4 — categories
  const [cats, setCats] = useState<CatState[]>(
    DEFAULT_CATEGORIES.map((c) => ({
      name: c.name,
      icon: c.icon,
      color: c.color,
      included: true,
      limit: '',
    })),
  );

  // Step 5 — first goal
  const [goalEmoji, setGoalEmoji] = useState('🎯');
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDate, setGoalDate] = useState('');

  // Step 6 — Go Plus (optional)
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
      const setAside = totalFixed + (Number.parseFloat(savings) || 0) + loanMonthly;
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

  // Save the setup before opening Stripe so returning lands in the app.
  const startPlusCheckout = async () => {
    setLeaving(true);
    await persistOnboarding(skipGoal);
  };

  if (!session) return <Redirect href="/auth" />;

  if (revealAmount !== null) {
    return (
      <CelebrationOverlay
        emoji="🎉"
        heading={`Your number is ${formatCurrency(revealAmount)}/day`}
        subheading="That's what's safe to spend each day. Let's get into it."
        onDismiss={() => router.replace('/(tabs)/home')}
      />
    );
  }

  // Already onboarded (and not mid-checkout) — don't sit on the wizard.
  if (user?.onboarding_complete && !leaving) {
    return <Redirect href="/(tabs)/home" />;
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.ink }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View
        style={{
          flex: 1,
          paddingTop: insets.top + 12,
          paddingBottom: Math.max(insets.bottom, 16),
        }}
      >
        {/* Header: back + dots */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: screenX,
          }}
        >
          <Tap
            accessibilityLabel="Back"
            onPress={() => step > 1 && setStep(step - 1)}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: step > 1 ? 1 : 0,
            }}
          >
            <IconChevronLeft size={24} color={colors.white} strokeWidth={2} />
          </Tap>
          <ProgressDots step={step} />
          <View style={{ width: 36, height: 36 }} />
        </View>

        <Animated.View key={step} entering={FadeInRight.duration(260)} style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingTop: 28,
              paddingBottom: 16,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {step === 1 && (
              <View style={{ gap: 24 }}>
                <StepTitle>What comes in each month?</StepTitle>
                <MoneyField
                  big
                  placeholder="1,400"
                  value={income}
                  onChangeText={setIncome}
                  error={incomeError ?? undefined}
                />

                <View>
                  <Txt size={15} c={colors.muted} style={{ marginBottom: 8 }}>
                    How often?
                  </Txt>
                  <View style={{ gap: 8 }}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {FREQUENCIES.slice(0, 2).map((f) => (
                        <OptionButton
                          key={f.value}
                          label={f.label}
                          selected={frequency === f.value}
                          onPress={() => setFrequency(f.value)}
                        />
                      ))}
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {FREQUENCIES.slice(2).map((f) => (
                        <OptionButton
                          key={f.value}
                          label={f.label}
                          selected={frequency === f.value}
                          onPress={() => setFrequency(f.value)}
                        />
                      ))}
                    </View>
                  </View>
                </View>

                <DateField
                  label="When's your next payday?"
                  value={payDate}
                  onChange={setPayDate}
                />

                <MoneyField
                  label="Save each month?"
                  optional
                  placeholder="0"
                  value={savings}
                  onChangeText={setSavings}
                  hint="We'll set this aside first, so your daily number is what's really yours to spend."
                />
              </View>
            )}

            {step === 2 && (
              <View style={{ gap: 24 }}>
                <StepTitle>Student loans</StepTitle>
                <Txt size={15} c={colors.muted} lineHeight={22}>
                  Put a little toward your loans each month to chip away at the
                  balance — and keep interest from piling up.
                </Txt>

                <View>
                  <Txt size={15} c={colors.muted} style={{ marginBottom: 8 }}>
                    Are you a college student?
                  </Txt>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <OptionButton
                      label="Yes"
                      selected={isStudent}
                      onPress={() => setIsStudent(true)}
                    />
                    <OptionButton
                      label="No"
                      selected={!isStudent}
                      onPress={() => setIsStudent(false)}
                    />
                  </View>
                </View>

                {isStudent && (
                  <View>
                    <Txt size={15} c={colors.muted} style={{ marginBottom: 8 }}>
                      Do you have student loans?{' '}
                      <Txt size={15} c={colors.faint}>
                        (optional)
                      </Txt>
                    </Txt>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <OptionButton
                        label="Yes"
                        selected={hasLoans}
                        onPress={() => setHasLoans(true)}
                      />
                      <OptionButton
                        label="No"
                        selected={!hasLoans}
                        onPress={() => setHasLoans(false)}
                      />
                    </View>
                    {hasLoans && (
                      <View style={{ marginTop: 12, gap: 12 }}>
                        <MoneyField
                          placeholder="Total owed"
                          value={loanTotal}
                          onChangeText={setLoanTotal}
                        />
                        <MoneyField
                          placeholder="Put toward them each month"
                          value={loanMonthlyStr}
                          onChangeText={setLoanMonthlyStr}
                        />
                        {loanMonthly > 0 && (
                          <Txt size={13} c={colors.faint} lineHeight={18}>
                            {formatCurrency(loanMonthly)}/month comes off your
                            safe-to-spend, chipping away at the balance.
                          </Txt>
                        )}
                      </View>
                    )}
                  </View>
                )}
              </View>
            )}

            {step === 3 && (
              <View style={{ gap: 20 }}>
                <StepTitle>Any bills that repeat every month?</StepTitle>
                <Txt size={15} c={colors.muted}>
                  Tap the ones you have — all skippable.
                </Txt>
                <View style={{ gap: 8 }}>
                  {FIXED_EXPENSE_SUGGESTIONS.map((s) => {
                    const active = s.name in fixed;
                    return (
                      <View key={s.name}>
                        <Tap
                          onPress={() => toggleFixed(s.name)}
                          scaleTo={0.99}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 12,
                            borderRadius: radii.md,
                            borderWidth: 1,
                            borderColor: active ? colors.accent : colors.hairline,
                            backgroundColor: active ? colors.accentSoft : 'transparent',
                            paddingHorizontal: 16,
                            paddingVertical: 12,
                          }}
                        >
                          <CategoryIcon
                            name={s.icon}
                            size={20}
                            color={active ? colors.accent : colors.muted}
                          />
                          <Txt
                            size={15}
                            w="medium"
                            c={active ? colors.accent : colors.white}
                          >
                            {s.name}
                          </Txt>
                        </Tap>
                        {active && (
                          <View style={{ marginTop: 8 }}>
                            <MoneyField
                              autoFocus
                              placeholder="0"
                              value={fixed[s.name]}
                              onChangeText={(v) =>
                                setFixed((prev) => ({ ...prev, [s.name]: v }))
                              }
                            />
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {step === 4 && (
              <View style={{ gap: 20 }}>
                <StepTitle>What do you usually spend on?</StepTitle>
                <Txt size={15} c={colors.muted}>
                  Set an optional weekly limit for each.
                </Txt>
                <View style={{ gap: 8 }}>
                  {cats.map((c, i) => (
                    <View
                      key={c.name}
                      style={{
                        borderRadius: radii.md,
                        borderWidth: 1,
                        borderColor: colors.hairline,
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                        opacity: c.included ? 1 : 0.5,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                      }}
                    >
                      <Tap
                        onPress={() =>
                          setCats((prev) =>
                            prev.map((p, idx) =>
                              idx === i ? { ...p, included: !p.included } : p,
                            ),
                          )
                        }
                        scaleTo={0.98}
                        style={{
                          flex: 1,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 12,
                        }}
                      >
                        <View
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: 18,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: withAlpha(c.color, 0.13),
                          }}
                        >
                          <CategoryIcon name={c.icon} size={18} color={c.color} />
                        </View>
                        <Txt size={15} w="medium">
                          {c.name}
                        </Txt>
                      </Tap>
                      {c.included && (
                        <View style={{ width: 104 }}>
                          <MoneyField
                            placeholder="wk"
                            value={c.limit}
                            onChangeText={(v) =>
                              setCats((prev) =>
                                prev.map((p, idx) =>
                                  idx === i ? { ...p, limit: v } : p,
                                ),
                              )
                            }
                            style={{ paddingVertical: 9 }}
                          />
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              </View>
            )}

            {step === 5 && (
              <View style={{ gap: 20 }}>
                <StepTitle>What are you saving for?</StepTitle>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
                  keyboardShouldPersistTaps="handled"
                >
                  {GOAL_EMOJIS.map((e) => (
                    <Tap
                      key={e}
                      onPress={() => setGoalEmoji(e)}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: radii.md,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 2,
                        borderColor: goalEmoji === e ? colors.accent : 'transparent',
                        backgroundColor:
                          goalEmoji === e ? colors.accentSoft : colors.surface3,
                      }}
                    >
                      <Txt size={22}>{e}</Txt>
                    </Tap>
                  ))}
                </ScrollView>
                <Field
                  placeholder="Goal name (e.g. Spring Break)"
                  value={goalName}
                  onChangeText={setGoalName}
                />
                <MoneyField
                  placeholder="Target amount"
                  value={goalTarget}
                  onChangeText={setGoalTarget}
                />
                <DateField
                  value={goalDate}
                  onChange={setGoalDate}
                  optional
                  label="Target date"
                  minimumDate={new Date()}
                />
              </View>
            )}

            {step === 6 && (
              <View style={{ gap: 20 }}>
                <View
                  style={{
                    borderRadius: radii.md,
                    borderWidth: 1,
                    borderColor: withAlpha(colors.accent, 0.2),
                    backgroundColor: colors.accentSoft,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                  }}
                >
                  <Txt size={13} c={colors.accent} center>
                    Optional — you can always upgrade later from Settings.
                  </Txt>
                </View>
                <GoPlus onBeforeCheckout={startPlusCheckout} />
              </View>
            )}
          </ScrollView>
        </Animated.View>

        {/* Footer */}
        <View style={{ paddingHorizontal: 24, paddingTop: 12, gap: 10 }}>
          {step < 6 ? (
            <>
              <Button title="Continue" onPress={next} />
              {step > 1 && (
                <Button title="Skip for now" variant="ghost" padV={6} onPress={skipStep} />
              )}
            </>
          ) : (
            <Button
              title={saving ? 'Setting up…' : 'Maybe later'}
              variant="ghost"
              padV={10}
              onPress={() => void finishWithReveal(skipGoal)}
              disabled={saving}
            />
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
