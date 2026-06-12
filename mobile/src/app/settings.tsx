import { useEffect, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  IconBell,
  IconChevronDown,
  IconChevronRight,
  IconChevronUp,
  IconCreditCard,
  IconLogout,
  IconPencil,
  IconPlus,
  IconSparkles,
  IconTrash,
} from '@tabler/icons-react-native';
import { colors, radii, withAlpha } from '@/lib/theme';
import { CATEGORY_COLORS, ICON_OPTIONS } from '@/lib/catalog';
import { formatCompact, formatShortDate } from '@/lib/format';
import { CategoryIcon } from '@/lib/icons';
import * as haptics from '@/lib/haptics';
import {
  DEFAULT_PREFS,
  cancelDailyReminder,
  loadNotificationPrefs,
  requestNotificationPermission,
  saveNotificationPrefs,
  scheduleDailyReminder,
  sendTestNotification,
  type NotificationPrefs,
} from '@/lib/notifications';
import { billingPortalUrl } from '@/lib/stripe';
import { supabase } from '@/lib/supabase';
import type { Category, PayFrequency } from '@/lib/types';
import { useAuthStore } from '@/store/useAuthStore';
import { useBudgetStore } from '@/store/useBudgetStore';
import { useStreakStore } from '@/store/useStreakStore';
import { usePrefsStore } from '@/store/usePrefsStore';
import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { Field, MoneyField } from '@/components/ui/Field';
import { OptionButton } from '@/components/ui/OptionButton';
import { Row, Section } from '@/components/ui/ListKit';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { Tap } from '@/components/ui/Tap';
import { Toggle } from '@/components/ui/Toggle';
import { Txt } from '@/components/ui/Txt';
import { MealPlanSheet } from '@/components/settings/MealPlanSheet';

const FREQUENCIES: { value: PayFrequency; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Every 2 weeks' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'irregular', label: 'It varies' },
];

const EMPTY_CAT = { name: '', icon: 'dots', color: CATEGORY_COLORS[0], limit: '' };

export default function Settings() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  const budget = useBudgetStore((s) => s.budget);
  const fixedExpenses = useBudgetStore((s) => s.fixedExpenses);
  const categories = useBudgetStore((s) => s.categories);
  const mealPlan = useBudgetStore((s) => s.mealPlan);
  const saveBudget = useBudgetStore((s) => s.saveBudget);
  const addFixedExpense = useBudgetStore((s) => s.addFixedExpense);
  const deleteFixedExpense = useBudgetStore((s) => s.deleteFixedExpense);
  const addCategory = useBudgetStore((s) => s.addCategory);
  const updateCategory = useBudgetStore((s) => s.updateCategory);
  const deleteCategory = useBudgetStore((s) => s.deleteCategory);
  const reorderCategories = useBudgetStore((s) => s.reorderCategories);
  const resetAllData = useBudgetStore((s) => s.resetAllData);
  const clearBudget = useBudgetStore((s) => s.clear);
  const clearStreak = useStreakStore((s) => s.clear);
  const rolloverEnabled = usePrefsStore((s) => s.rolloverEnabled);
  const setRollover = usePrefsStore((s) => s.setRollover);

  // Sheets
  const [nameOpen, setNameOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [fixedOpen, setFixedOpen] = useState(false);
  const [catModal, setCatModal] = useState<
    { mode: 'add' } | { mode: 'edit'; category: Category } | null
  >(null);
  const [mealOpen, setMealOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  // Forms
  const [nameValue, setNameValue] = useState('');
  const [income, setIncome] = useState('');
  const [frequency, setFrequency] = useState<PayFrequency>('biweekly');
  const [payDate, setPayDate] = useState('');
  const [savings, setSavings] = useState('');
  const [loanTotal, setLoanTotal] = useState('');
  const [loanMonthlyStr, setLoanMonthlyStr] = useState('');
  const [newFixedName, setNewFixedName] = useState('');
  const [newFixedAmount, setNewFixedAmount] = useState('');
  const [catForm, setCatForm] = useState(EMPTY_CAT);
  const [resetText, setResetText] = useState('');

  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_PREFS);

  useEffect(() => {
    void loadNotificationPrefs().then(setPrefs);
  }, []);

  const updatePrefs = (patch: Partial<NotificationPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      void saveNotificationPrefs(next);
      return next;
    });
  };

  // Mirror reminder prefs to the DB (matching the web app's columns) so the
  // account carries them across devices; timezone included.
  const syncReminder = async (patch: {
    reminder_enabled?: boolean;
    reminder_time?: string;
    weekly_digest?: boolean;
  }) => {
    if (!user) return;
    await supabase
      .from('users')
      .update({
        ...patch,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      })
      .eq('id', user.id);
  };

  const openBudget = () => {
    setIncome(budget ? String(budget.monthly_income) : '');
    setFrequency(budget?.pay_frequency ?? 'biweekly');
    setPayDate(budget?.next_pay_date ?? '');
    setSavings(budget?.monthly_savings ? String(budget.monthly_savings) : '');
    setLoanTotal(budget?.student_loan_total ? String(budget.student_loan_total) : '');
    setLoanMonthlyStr(
      budget?.student_loan_monthly ? String(budget.student_loan_monthly) : '',
    );
    setBudgetOpen(true);
  };

  const submitBudget = async () => {
    if (!user) return;
    const value = Number.parseFloat(income);
    if (!Number.isFinite(value) || value <= 0 || !payDate) return;
    await saveBudget(user.id, {
      monthly_income: value,
      monthly_savings: Number.parseFloat(savings) || 0,
      student_loan_total: Number.parseFloat(loanTotal) || 0,
      student_loan_monthly: Number.parseFloat(loanMonthlyStr) || 0,
      pay_frequency: frequency,
      next_pay_date: payDate,
    });
    setBudgetOpen(false);
  };

  const submitName = async () => {
    if (!user || !nameValue.trim()) return;
    await supabase
      .from('users')
      .update({ first_name: nameValue.trim() })
      .eq('id', user.id);
    await refreshProfile();
    setNameOpen(false);
  };

  const openAddCategory = () => {
    setCatForm(EMPTY_CAT);
    setCatModal({ mode: 'add' });
  };
  const openEditCategory = (category: Category) => {
    setCatForm({
      name: category.name,
      icon: category.icon,
      color: category.color,
      limit: category.weekly_limit ? String(category.weekly_limit) : '',
    });
    setCatModal({ mode: 'edit', category });
  };

  const submitCategory = async () => {
    if (!user || !catForm.name.trim() || !catModal) return;
    const limit = Number.parseFloat(catForm.limit);
    const payload = {
      name: catForm.name.trim(),
      icon: catForm.icon,
      color: catForm.color,
      weekly_limit: Number.isFinite(limit) && limit > 0 ? limit : null,
    };
    if (catModal.mode === 'add') await addCategory(user.id, payload);
    else await updateCategory(catModal.category.id, payload);
    setCatModal(null);
  };

  const confirmDeleteCategory = (category: Category) => {
    haptics.warn();
    Alert.alert(
      `Delete ${category.name}?`,
      'Transactions keep their history, but lose this label.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void deleteCategory(category.id),
        },
      ],
    );
  };

  const moveCategory = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= categories.length) return;
    haptics.tap();
    const ids = categories.map((c) => c.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void reorderCategories(ids);
  };

  const onSignOut = async () => {
    await signOut();
    clearBudget();
    clearStreak();
    router.replace('/auth');
  };

  const onReset = async () => {
    if (!user || resetText !== 'DELETE') return;
    await resetAllData(user.id);
    await supabase
      .from('users')
      .update({ onboarding_complete: false })
      .eq('id', user.id);
    await refreshProfile();
    setResetOpen(false);
    router.replace('/onboarding');
  };

  const initial = (user?.first_name?.[0] ?? user?.email?.[0] ?? 'U').toUpperCase();
  const portalUrl = billingPortalUrl();

  return (
    <Screen title="Settings" back right={<View />}>
      <View style={{ gap: 24 }}>
        {/* Account */}
        <Section title="Account">
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              paddingHorizontal: 16,
              paddingVertical: 16,
            }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: colors.accentSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Txt size={18} w="semibold" c={colors.accent}>
                {initial}
              </Txt>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt size={15} w="medium" numberOfLines={1}>
                {user?.first_name ?? 'Your name'}
              </Txt>
              <Txt size={13} c={colors.faint} numberOfLines={1}>
                {user?.email}
              </Txt>
            </View>
          </View>
          <Row
            label="Name"
            value={user?.first_name ?? 'Add'}
            onPress={() => {
              setNameValue(user?.first_name ?? '');
              setNameOpen(true);
            }}
          />
        </Section>

        {/* Budget setup */}
        <Section title="Budget setup">
          <Row
            label="Monthly income"
            value={budget ? formatCompact(budget.monthly_income) : 'Set'}
            onPress={openBudget}
          />
          <Row
            label="Monthly savings"
            value={budget ? formatCompact(budget.monthly_savings) : '—'}
            onPress={openBudget}
          />
          <Row
            label="Student loans"
            value={
              budget && (budget.student_loan_total ?? 0) > 0
                ? `${formatCompact(budget.student_loan_monthly ?? 0)}/mo`
                : '—'
            }
            onPress={openBudget}
          />
          <Row
            label="Pay schedule"
            value={
              budget
                ? FREQUENCIES.find((f) => f.value === budget.pay_frequency)?.label
                : '—'
            }
            onPress={openBudget}
          />
          <Row
            label="Next payday"
            value={budget ? formatShortDate(budget.next_pay_date) : '—'}
            onPress={openBudget}
          />
          <Row
            label="Fixed expenses"
            value={`${fixedExpenses.length} bill${fixedExpenses.length === 1 ? '' : 's'}`}
            onPress={() => setFixedOpen(true)}
          />
        </Section>

        {/* Meal plan */}
        <Section title="Meal plan">
          <Row
            label="Campus meal plan"
            value={
              mealPlan
                ? `${Math.round(mealPlan.swipes_total)} swipes/${
                    mealPlan.reset === 'weekly' ? 'wk' : 'term'
                  }`
                : 'Set up'
            }
            onPress={() => setMealOpen(true)}
          />
        </Section>

        {/* Daily rollover */}
        <Section title="Daily rollover">
          <Row
            label="Roll over unspent money"
            sub="Money you don't spend today is added to tomorrow."
            control={<Toggle on={rolloverEnabled} onChange={setRollover} />}
          />
        </Section>

        {/* Categories */}
        <Section title="Categories">
          {categories.map((category, i) => (
            <View
              key={category.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingHorizontal: 12,
                paddingVertical: 10,
              }}
            >
              <View style={{ gap: 2 }}>
                <Tap
                  accessibilityLabel="Move up"
                  onPress={() => moveCategory(i, -1)}
                  haptic={false}
                  disabled={i === 0}
                  hitSlop={4}
                  style={{ opacity: i === 0 ? 0.3 : 1 }}
                >
                  <IconChevronUp size={16} color={colors.faint} strokeWidth={2} />
                </Tap>
                <Tap
                  accessibilityLabel="Move down"
                  onPress={() => moveCategory(i, 1)}
                  haptic={false}
                  disabled={i === categories.length - 1}
                  hitSlop={4}
                  style={{ opacity: i === categories.length - 1 ? 0.3 : 1 }}
                >
                  <IconChevronDown size={16} color={colors.faint} strokeWidth={2} />
                </Tap>
              </View>

              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: withAlpha(category.color, 0.13),
                }}
              >
                <CategoryIcon name={category.icon} size={18} color={category.color} />
              </View>

              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt size={15} numberOfLines={1}>
                  {category.name}
                </Txt>
                <Txt size={13} c={colors.faint}>
                  {category.weekly_limit
                    ? `${formatCompact(category.weekly_limit)}/wk`
                    : 'No limit'}
                </Txt>
              </View>

              <Tap
                accessibilityLabel="Edit category"
                onPress={() => openEditCategory(category)}
                style={{ padding: 8 }}
              >
                <IconPencil size={18} color={colors.muted} strokeWidth={1.9} />
              </Tap>
              <Tap
                accessibilityLabel="Delete category"
                onPress={() => confirmDeleteCategory(category)}
                haptic={false}
                style={{ padding: 8 }}
              >
                <IconTrash size={18} color={colors.muted} strokeWidth={1.9} />
              </Tap>
            </View>
          ))}
          <Tap
            onPress={openAddCategory}
            scaleTo={1}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingHorizontal: 16,
              paddingVertical: 14,
            }}
          >
            <IconPlus size={18} color={colors.accent} strokeWidth={2.2} />
            <Txt size={15} w="medium" c={colors.accent}>
              Add category
            </Txt>
          </Tap>
        </Section>

        {/* Notifications */}
        <Section title="Notifications">
          <Row
            label="Daily check-in reminder"
            icon={<IconBell size={18} color={colors.muted} strokeWidth={1.9} />}
            control={
              <Toggle
                on={prefs.dailyReminder}
                onChange={(on) => {
                  void (async () => {
                    if (on) {
                      const granted = await requestNotificationPermission();
                      updatePrefs({ dailyReminder: granted });
                      if (granted) {
                        await scheduleDailyReminder(prefs.reminderTime);
                        await syncReminder({ reminder_enabled: true });
                      } else {
                        Alert.alert(
                          'Notifications are off',
                          'Allow notifications for Stackd in system settings to get the daily nudge.',
                        );
                      }
                    } else {
                      updatePrefs({ dailyReminder: false });
                      await cancelDailyReminder();
                      await syncReminder({ reminder_enabled: false });
                    }
                  })();
                }}
              />
            }
          />
          {prefs.dailyReminder && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 10,
                gap: 12,
              }}
            >
              <Txt size={15}>Reminder time</Txt>
              <View style={{ width: 150 }}>
                <DateField
                  mode="time"
                  value={prefs.reminderTime}
                  onChange={(time) => {
                    updatePrefs({ reminderTime: time });
                    void scheduleDailyReminder(time);
                    void syncReminder({ reminder_time: time });
                  }}
                />
              </View>
            </View>
          )}
          {prefs.dailyReminder && (
            <Tap
              onPress={() => void sendTestNotification()}
              scaleTo={1}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingHorizontal: 16,
                paddingVertical: 14,
              }}
            >
              <IconBell size={18} color={colors.accent} strokeWidth={1.9} />
              <Txt size={15} w="medium" c={colors.accent}>
                Send a test reminder
              </Txt>
            </Tap>
          )}
          <Row
            label="Weekly digest email"
            control={
              <Toggle
                on={prefs.weeklyDigest}
                onChange={(on) => {
                  updatePrefs({ weeklyDigest: on });
                  void syncReminder({ weekly_digest: on });
                }}
              />
            }
          />
        </Section>

        {/* Plan */}
        <Section title="Plan">
          {user?.plan === 'plus' ? (
            <>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 16,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: colors.accentSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <IconSparkles size={20} color={colors.accent} strokeWidth={1.9} />
                </View>
                <View>
                  <Txt size={15} w="medium">
                    Stackd Plus
                  </Txt>
                  <Txt size={13} c={colors.accent}>
                    Active
                  </Txt>
                </View>
              </View>
              {portalUrl ? (
                <Tap
                  onPress={() => void WebBrowser.openBrowserAsync(portalUrl)}
                  scaleTo={1}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                  }}
                >
                  <IconCreditCard size={18} color={colors.accent} strokeWidth={1.9} />
                  <Txt size={15} w="medium" c={colors.accent}>
                    Manage subscription
                  </Txt>
                </Tap>
              ) : (
                <View style={{ paddingHorizontal: 16, paddingVertical: 14 }}>
                  <Txt size={13} c={colors.faint}>
                    Manage your subscription from the Stripe customer portal.
                  </Txt>
                </View>
              )}
            </>
          ) : (
            <Tap
              onPress={() => router.push('/upgrade')}
              scaleTo={1}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 16,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: colors.accentSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <IconSparkles size={20} color={colors.accent} strokeWidth={1.9} />
                </View>
                <View>
                  <Txt size={15} w="medium">
                    Upgrade to Plus
                  </Txt>
                  <Txt size={13} c={colors.faint}>
                    Bank sync, unlimited goals & more
                  </Txt>
                </View>
              </View>
              <IconChevronRight size={18} color={colors.faint} strokeWidth={1.9} />
            </Tap>
          )}
        </Section>

        {/* Danger zone */}
        <Section title="Danger zone">
          <Row label="Reset all data" danger onPress={() => setResetOpen(true)} />
          <Tap
            onPress={() => void onSignOut()}
            scaleTo={1}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingHorizontal: 16,
              paddingVertical: 14,
            }}
          >
            <IconLogout size={18} color={colors.muted} strokeWidth={1.9} />
            <Txt size={15} w="medium">
              Sign out
            </Txt>
          </Tap>
        </Section>

        <Txt size={13} c={colors.faint} center style={{ paddingBottom: 8 }}>
          Stackd · v1.0
        </Txt>
      </View>

      {/* --- Name sheet --- */}
      <Sheet open={nameOpen} onClose={() => setNameOpen(false)} title="Your name">
        <Field
          placeholder="First name"
          value={nameValue}
          onChangeText={setNameValue}
          autoFocus
        />
        <View style={{ marginTop: 16 }}>
          <Button title="Save" onPress={() => void submitName()} />
        </View>
      </Sheet>

      {/* --- Budget sheet --- */}
      <Sheet open={budgetOpen} onClose={() => setBudgetOpen(false)} title="Budget setup">
        <View style={{ gap: 16 }}>
          <MoneyField
            label="Monthly income"
            value={income}
            onChangeText={setIncome}
          />
          <MoneyField
            label="Monthly savings"
            placeholder="0"
            value={savings}
            onChangeText={setSavings}
            hint="Set aside first — lowers your safe-to-spend so it reflects what's really spendable."
          />
          <View style={{ gap: 8 }}>
            <MoneyField
              label="Student loans"
              optional
              placeholder="Total owed"
              value={loanTotal}
              onChangeText={setLoanTotal}
            />
            <MoneyField
              placeholder="Put toward them each month"
              value={loanMonthlyStr}
              onChangeText={setLoanMonthlyStr}
              hint="A little each month chips away at the balance — and the interest."
            />
          </View>
          <View>
            <Txt size={13} c={colors.muted} style={{ marginBottom: 8 }}>
              Pay schedule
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
          <DateField label="Next payday" value={payDate} onChange={setPayDate} />
          <Button title="Save" onPress={() => void submitBudget()} />
        </View>
      </Sheet>

      {/* --- Fixed expenses sheet --- */}
      <Sheet open={fixedOpen} onClose={() => setFixedOpen(false)} title="Fixed expenses">
        <View style={{ gap: 8 }}>
          {fixedExpenses.map((f) => (
            <View
              key={f.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderRadius: radii.md,
                borderWidth: 1,
                borderColor: colors.hairline,
                backgroundColor: colors.surface3,
                paddingHorizontal: 16,
                paddingVertical: 12,
              }}
            >
              <Txt size={15}>{f.name}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Txt size={15} c={colors.muted} tabular>
                  {formatCompact(f.amount)}
                </Txt>
                <Tap
                  accessibilityLabel="Remove"
                  onPress={() => void deleteFixedExpense(f.id)}
                  hitSlop={6}
                >
                  <IconTrash size={18} color={colors.muted} strokeWidth={1.9} />
                </Tap>
              </View>
            </View>
          ))}
          {fixedExpenses.length === 0 && (
            <Txt size={13} c={colors.faint}>
              No fixed expenses yet.
            </Txt>
          )}
        </View>
        <View style={{ marginTop: 16, flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Field placeholder="Name" value={newFixedName} onChangeText={setNewFixedName} />
          </View>
          <View style={{ width: 110 }}>
            <MoneyField placeholder="0" value={newFixedAmount} onChangeText={setNewFixedAmount} />
          </View>
        </View>
        <View style={{ marginTop: 12 }}>
          <Button
            title="Add expense"
            variant="soft"
            padV={12}
            onPress={() => {
              void (async () => {
                if (!user || !newFixedName.trim()) return;
                const amt = Number.parseFloat(newFixedAmount);
                if (!Number.isFinite(amt) || amt <= 0) return;
                await addFixedExpense(user.id, {
                  name: newFixedName.trim(),
                  amount: amt,
                });
                setNewFixedName('');
                setNewFixedAmount('');
              })();
            }}
          />
        </View>
      </Sheet>

      {/* --- Category add/edit sheet --- */}
      <Sheet
        open={catModal !== null}
        onClose={() => setCatModal(null)}
        title={catModal?.mode === 'edit' ? 'Edit category' : 'New category'}
      >
        <View style={{ gap: 16 }}>
          <Field
            placeholder="Category name"
            value={catForm.name}
            onChangeText={(v) => setCatForm({ ...catForm, name: v })}
          />
          <View>
            <Txt size={13} c={colors.muted} style={{ marginBottom: 8 }}>
              Icon
            </Txt>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
              keyboardShouldPersistTaps="handled"
            >
              {ICON_OPTIONS.map((icon) => (
                <Tap
                  key={icon}
                  onPress={() => setCatForm({ ...catForm, icon })}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: radii.md,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 2,
                    borderColor: catForm.icon === icon ? colors.accent : 'transparent',
                    backgroundColor:
                      catForm.icon === icon ? colors.accentSoft : colors.surface3,
                  }}
                >
                  <CategoryIcon name={icon} size={18} color={colors.white} />
                </Tap>
              ))}
            </ScrollView>
          </View>
          <View>
            <Txt size={13} c={colors.muted} style={{ marginBottom: 8 }}>
              Color
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {CATEGORY_COLORS.map((color) => (
                <Tap
                  key={color}
                  onPress={() => setCatForm({ ...catForm, color })}
                  accessibilityLabel={`Color ${color}`}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: color,
                    borderWidth: catForm.color === color ? 2.5 : 0,
                    borderColor: colors.white,
                  }}
                />
              ))}
            </View>
          </View>
          <MoneyField
            label="Weekly limit"
            optional
            value={catForm.limit}
            onChangeText={(v) => setCatForm({ ...catForm, limit: v })}
          />
          <Button
            title={catModal?.mode === 'edit' ? 'Save changes' : 'Add category'}
            onPress={() => void submitCategory()}
          />
        </View>
      </Sheet>

      {/* --- Reset confirmation --- */}
      <Sheet open={resetOpen} onClose={() => setResetOpen(false)} title="Reset all data">
        <Txt size={15} c={colors.muted} lineHeight={22}>
          This clears your budget, categories, transactions, goals and streak.
          Type <Txt size={15} w="semibold">DELETE</Txt> to confirm.
        </Txt>
        <View style={{ marginTop: 16 }}>
          <Field
            placeholder="DELETE"
            value={resetText}
            onChangeText={setResetText}
            autoCapitalize="characters"
          />
        </View>
        <View style={{ marginTop: 16 }}>
          <Button
            title="Reset everything"
            variant="danger"
            onPress={() => void onReset()}
            disabled={resetText !== 'DELETE'}
          />
        </View>
      </Sheet>

      {/* --- Meal plan sheet --- */}
      <MealPlanSheet open={mealOpen} onClose={() => setMealOpen(false)} />
    </Screen>
  );
}
