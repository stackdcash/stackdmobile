import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  IconBell,
  IconChevronRight,
  IconCreditCard,
  IconLogout,
  IconPencil,
  IconPlus,
  IconSparkles,
  IconTrash,
} from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { TopBar } from '../components/layout/TopBar';
import { BottomSheet } from '../components/shared/BottomSheet';
import { MealPlanSheet } from '../components/settings/MealPlanSheet';
import { CategoryIcon } from '../lib/icons';
import { CATEGORY_COLORS, ICON_OPTIONS } from '../lib/catalog';
import { billingPortalUrl } from '../lib/stripe';
import { formatCompact, formatShortDate } from '../lib/format';
import {
  loadNotificationPrefs,
  requestNotificationPermission,
  saveNotificationPrefs,
  showCheckInNotification,
} from '../lib/notifications';
import { subscribeToPush, unsubscribeFromPush } from '../lib/push';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { useBudgetStore } from '../store/useBudgetStore';
import { useStreakStore } from '../store/useStreakStore';
import { usePrefsStore } from '../store/usePrefsStore';
import type { Category, PayFrequency } from '../lib/types';

const FREQUENCIES: { value: PayFrequency; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Every 2 weeks' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'irregular', label: 'It varies' },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wide text-faint">
        {title}
      </h2>
      <div className="overflow-hidden rounded-2xl border border-hairline bg-surface">
        {children}
      </div>
    </section>
  );
}

function Row({
  label,
  value,
  onClick,
  danger,
}: {
  label: string;
  value?: ReactNode;
  onClick?: () => void;
  danger?: boolean;
}) {
  const content = (
    <div className="flex items-center justify-between gap-3 px-4 py-3.5">
      <span
        className={`text-[15px] ${danger ? 'text-danger' : 'text-white'}`}
      >
        {label}
      </span>
      <span className="flex items-center gap-1 text-[15px] text-muted">
        {value}
        {onClick && <IconChevronRight size={18} className="text-faint" />}
      </span>
    </div>
  );
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="block w-full border-b border-hairline text-left last:border-0 active:bg-white/5"
      >
        {content}
      </button>
    );
  }
  return <div className="border-b border-hairline last:border-0">{content}</div>;
}

function Toggle({
  on,
  onChange,
}: {
  on: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`relative h-6 w-10 rounded-full transition ${
        on ? 'bg-accent' : 'bg-white/15'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
          on ? 'left-[18px]' : 'left-0.5'
        }`}
      />
    </button>
  );
}

const EMPTY_CAT = { name: '', icon: 'dots', color: CATEGORY_COLORS[0], limit: '' };

export function Settings() {
  const navigate = useNavigate();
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

  // Modals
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

  const [prefs, setPrefs] = useState(loadNotificationPrefs);

  const updatePrefs = (patch: Partial<typeof prefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    saveNotificationPrefs(next);
  };

  // Mirror reminder prefs to the DB so the scheduled push function can read
  // them (timezone included so it fires at the right local time).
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
    setLoanTotal(
      budget?.student_loan_total ? String(budget.student_loan_total) : '',
    );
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

  const moveCategory = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= categories.length) return;
    const ids = categories.map((c) => c.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void reorderCategories(ids);
  };

  const onSignOut = async () => {
    await signOut();
    clearBudget();
    clearStreak();
    navigate('/auth', { replace: true });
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
    navigate('/onboarding', { replace: true });
  };

  const initial = (user?.first_name?.[0] ?? user?.email?.[0] ?? 'U').toUpperCase();
  const portalUrl = billingPortalUrl();

  return (
    <div className="mx-auto w-full max-w-2xl">
      <TopBar title="Settings" right={<span />} />

      <div className="space-y-6 px-5 pb-28 pt-1 md:pb-12">
        {/* Account */}
        <Section title="Account">
          <div className="flex items-center gap-3 border-b border-hairline px-4 py-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-lg font-semibold text-accent">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-medium text-white">
                {user?.first_name ?? 'Your name'}
              </p>
              <p className="truncate text-[13px] text-faint">{user?.email}</p>
            </div>
          </div>
          <Row
            label="Name"
            value={user?.first_name ?? 'Add'}
            onClick={() => {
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
            onClick={openBudget}
          />
          <Row
            label="Monthly savings"
            value={budget ? formatCompact(budget.monthly_savings) : '—'}
            onClick={openBudget}
          />
          <Row
            label="Student loans"
            value={
              budget && (budget.student_loan_total ?? 0) > 0
                ? `${formatCompact(budget.student_loan_monthly ?? 0)}/mo`
                : '—'
            }
            onClick={openBudget}
          />
          <Row
            label="Pay schedule"
            value={
              budget
                ? FREQUENCIES.find((f) => f.value === budget.pay_frequency)?.label
                : '—'
            }
            onClick={openBudget}
          />
          <Row
            label="Next payday"
            value={budget ? formatShortDate(budget.next_pay_date) : '—'}
            onClick={openBudget}
          />
          <Row
            label="Fixed expenses"
            value={`${fixedExpenses.length} bill${fixedExpenses.length === 1 ? '' : 's'}`}
            onClick={() => setFixedOpen(true)}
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
            onClick={() => setMealOpen(true)}
          />
        </Section>

        {/* Daily rollover */}
        <Section title="Daily rollover">
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="pr-4">
              <span className="block text-[15px] text-white">
                Roll over unspent money
              </span>
              <span className="mt-0.5 block text-[13px] text-faint">
                Money you don't spend today is added to tomorrow.
              </span>
            </span>
            <Toggle on={rolloverEnabled} onChange={setRollover} />
          </div>
        </Section>

        {/* Categories */}
        <Section title="Categories">
          {categories.map((category, i) => (
            <div
              key={category.id}
              className="flex items-center gap-2 border-b border-hairline px-3 py-2.5 last:border-0"
            >
              <div className="flex flex-col text-faint">
                <button
                  type="button"
                  aria-label="Move up"
                  onClick={() => moveCategory(i, -1)}
                  className="leading-none disabled:opacity-30"
                  disabled={i === 0}
                >
                  ▲
                </button>
                <button
                  type="button"
                  aria-label="Move down"
                  onClick={() => moveCategory(i, 1)}
                  className="leading-none disabled:opacity-30"
                  disabled={i === categories.length - 1}
                >
                  ▼
                </button>
              </div>
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full"
                style={{ backgroundColor: `${category.color}22`, color: category.color }}
              >
                <CategoryIcon name={category.icon} size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] text-white">{category.name}</p>
                <p className="text-[13px] text-faint">
                  {category.weekly_limit
                    ? `${formatCompact(category.weekly_limit)}/wk`
                    : 'No limit'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Edit category"
                onClick={() => openEditCategory(category)}
                className="p-2 text-muted active:text-white"
              >
                <IconPencil size={18} />
              </button>
              <button
                type="button"
                aria-label="Delete category"
                onClick={() => void deleteCategory(category.id)}
                className="p-2 text-muted active:text-danger"
              >
                <IconTrash size={18} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={openAddCategory}
            className="flex w-full items-center gap-2 px-4 py-3.5 text-[15px] font-medium text-accent active:bg-white/5"
          >
            <IconPlus size={18} /> Add category
          </button>
        </Section>

        {/* Notifications */}
        <Section title="Notifications">
          <div className="flex items-center justify-between border-b border-hairline px-4 py-3.5">
            <span className="flex items-center gap-2 text-[15px] text-white">
              <IconBell size={18} className="text-muted" /> Daily check-in reminder
            </span>
            <Toggle
              on={prefs.dailyReminder}
              onChange={async (on) => {
                if (on) {
                  const granted = await requestNotificationPermission();
                  updatePrefs({ dailyReminder: granted });
                  if (granted && user) {
                    await subscribeToPush(user.id);
                    await syncReminder({ reminder_enabled: true });
                  }
                } else {
                  updatePrefs({ dailyReminder: false });
                  await unsubscribeFromPush();
                  await syncReminder({ reminder_enabled: false });
                }
              }}
            />
          </div>
          {prefs.dailyReminder && (
            <div className="flex items-center justify-between border-b border-hairline px-4 py-3.5">
              <span className="text-[15px] text-white">Reminder time</span>
              <input
                type="time"
                value={prefs.reminderTime}
                onChange={(e) => {
                  updatePrefs({ reminderTime: e.target.value });
                  void syncReminder({ reminder_time: e.target.value });
                }}
                className="rounded-lg border border-hairline bg-surface-3 px-3 py-1.5 text-[15px] text-white focus:outline-none"
              />
            </div>
          )}
          {prefs.dailyReminder && (
            <button
              type="button"
              onClick={() => void showCheckInNotification()}
              className="flex w-full items-center gap-2 border-b border-hairline px-4 py-3.5 text-left text-[15px] font-medium text-accent active:bg-white/5"
            >
              <IconBell size={18} /> Send a test reminder
            </button>
          )}
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="text-[15px] text-white">Weekly digest email</span>
            <Toggle
              on={prefs.weeklyDigest}
              onChange={(on) => {
                updatePrefs({ weeklyDigest: on });
                void syncReminder({ weekly_digest: on });
              }}
            />
          </div>
        </Section>

        {/* Plan */}
        <Section title="Plan">
          {user?.plan === 'plus' ? (
            <>
              <div className="flex items-center gap-3 border-b border-hairline px-4 py-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <IconSparkles size={20} />
                </span>
                <div>
                  <p className="text-[15px] font-medium text-white">Stackd Plus</p>
                  <p className="text-[13px] text-accent">Active</p>
                </div>
              </div>
              {portalUrl ? (
                <a
                  href={portalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 px-4 py-3.5 text-[15px] font-medium text-accent active:bg-white/5"
                >
                  <IconCreditCard size={18} /> Manage subscription
                </a>
              ) : (
                <div className="px-4 py-3.5 text-[13px] text-faint">
                  Manage your subscription from the Stripe customer portal.
                </div>
              )}
            </>
          ) : (
            <Link
              to="/upgrade"
              className="flex items-center justify-between px-4 py-4 active:bg-white/5"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <IconSparkles size={20} />
                </span>
                <span>
                  <span className="block text-[15px] font-medium text-white">
                    Upgrade to Plus
                  </span>
                  <span className="block text-[13px] text-faint">
                    Bank sync, unlimited goals & more
                  </span>
                </span>
              </span>
              <IconChevronRight size={18} className="text-faint" />
            </Link>
          )}
        </Section>

        {/* Danger zone */}
        <Section title="Danger zone">
          <Row label="Reset all data" danger onClick={() => setResetOpen(true)} />
          <button
            type="button"
            onClick={onSignOut}
            className="flex w-full items-center gap-2 px-4 py-3.5 text-left text-[15px] font-medium text-white active:bg-white/5"
          >
            <IconLogout size={18} className="text-muted" /> Sign out
          </button>
        </Section>

        <p className="pb-2 text-center text-[13px] text-faint">Stackd · v1.0</p>
      </div>

      {/* --- Name modal --- */}
      <BottomSheet open={nameOpen} onClose={() => setNameOpen(false)} title="Your name">
        <input
          value={nameValue}
          onChange={(e) => setNameValue(e.target.value)}
          placeholder="First name"
          className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none"
        />
        <button
          type="button"
          onClick={submitName}
          className="mt-4 w-full rounded-xl bg-accent py-3.5 text-[15px] font-semibold text-ink"
        >
          Save
        </button>
      </BottomSheet>

      {/* --- Budget modal --- */}
      <BottomSheet open={budgetOpen} onClose={() => setBudgetOpen(false)} title="Budget setup">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-[13px] text-muted">Monthly income</label>
            <div className="flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
              <span className="text-faint">$</span>
              <input
                type="number"
                inputMode="decimal"
                value={income}
                onChange={(e) => setIncome(e.target.value)}
                className="w-full bg-transparent px-2 py-3 text-[15px] text-white focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[13px] text-muted">
              Monthly savings
            </label>
            <div className="flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
              <span className="text-faint">$</span>
              <input
                type="number"
                inputMode="decimal"
                value={savings}
                onChange={(e) => setSavings(e.target.value)}
                placeholder="0"
                className="w-full bg-transparent px-2 py-3 text-[15px] text-white placeholder:text-faint focus:outline-none"
              />
            </div>
            <p className="mt-1 text-[13px] text-faint">
              Set aside first — lowers your safe-to-spend so it reflects what's
              really spendable.
            </p>
          </div>
          <div>
            <label className="mb-1 block text-[13px] text-muted">
              Student loans <span className="text-faint">(optional)</span>
            </label>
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
            <div className="mt-2 flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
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
            <p className="mt-1 text-[13px] text-faint">
              A little each month chips away at the balance — and the interest.
            </p>
          </div>
          <div>
            <label className="mb-1 block text-[13px] text-muted">Pay schedule</label>
            <div className="grid grid-cols-2 gap-2">
              {FREQUENCIES.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFrequency(f.value)}
                  className={`rounded-xl border py-2.5 text-[15px] font-medium ${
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
            <label className="mb-1 block text-[13px] text-muted">Next payday</label>
            <input
              type="date"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white focus:border-accent focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={submitBudget}
            className="w-full rounded-xl bg-accent py-3.5 text-[15px] font-semibold text-ink"
          >
            Save
          </button>
        </div>
      </BottomSheet>

      {/* --- Fixed expenses modal --- */}
      <BottomSheet open={fixedOpen} onClose={() => setFixedOpen(false)} title="Fixed expenses">
        <div className="space-y-2">
          {fixedExpenses.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between rounded-xl border border-hairline bg-surface-3 px-4 py-3"
            >
              <span className="text-[15px] text-white">{f.name}</span>
              <span className="flex items-center gap-3">
                <span className="text-[15px] text-muted">
                  {formatCompact(f.amount)}
                </span>
                <button
                  type="button"
                  aria-label="Remove"
                  onClick={() => void deleteFixedExpense(f.id)}
                  className="text-muted active:text-danger"
                >
                  <IconTrash size={18} />
                </button>
              </span>
            </div>
          ))}
          {fixedExpenses.length === 0 && (
            <p className="text-[13px] text-faint">No fixed expenses yet.</p>
          )}
        </div>
        <div className="mt-4 flex gap-2">
          <input
            value={newFixedName}
            onChange={(e) => setNewFixedName(e.target.value)}
            placeholder="Name"
            className="flex-1 rounded-xl border border-hairline bg-surface-3 px-3 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none"
          />
          <input
            type="number"
            inputMode="decimal"
            value={newFixedAmount}
            onChange={(e) => setNewFixedAmount(e.target.value)}
            placeholder="$"
            className="w-24 rounded-xl border border-hairline bg-surface-3 px-3 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={async () => {
            if (!user || !newFixedName.trim()) return;
            const amt = Number.parseFloat(newFixedAmount);
            if (!Number.isFinite(amt) || amt <= 0) return;
            await addFixedExpense(user.id, { name: newFixedName.trim(), amount: amt });
            setNewFixedName('');
            setNewFixedAmount('');
          }}
          className="mt-3 w-full rounded-xl border border-accent/30 bg-accent-soft py-3 text-[15px] font-semibold text-accent"
        >
          Add expense
        </button>
      </BottomSheet>

      {/* --- Category add/edit modal --- */}
      <BottomSheet
        open={catModal !== null}
        onClose={() => setCatModal(null)}
        title={catModal?.mode === 'edit' ? 'Edit category' : 'New category'}
      >
        <div className="space-y-4">
          <input
            value={catForm.name}
            onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
            placeholder="Category name"
            className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none"
          />
          <div>
            <p className="mb-2 text-[13px] text-muted">Icon</p>
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {ICON_OPTIONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setCatForm({ ...catForm, icon })}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 ${
                    catForm.icon === icon
                      ? 'border-accent bg-accent-soft'
                      : 'border-transparent bg-surface-3'
                  }`}
                >
                  <CategoryIcon name={icon} size={18} className="text-white" />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[13px] text-muted">Color</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setCatForm({ ...catForm, color })}
                  className={`h-9 w-9 rounded-full ${
                    catForm.color === color ? 'ring-2 ring-white' : ''
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[13px] text-muted">
              Weekly limit <span className="text-faint">(optional)</span>
            </label>
            <div className="flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
              <span className="text-faint">$</span>
              <input
                type="number"
                inputMode="decimal"
                value={catForm.limit}
                onChange={(e) => setCatForm({ ...catForm, limit: e.target.value })}
                className="w-full bg-transparent px-2 py-3 text-[15px] text-white focus:outline-none"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={submitCategory}
            className="w-full rounded-xl bg-accent py-3.5 text-[15px] font-semibold text-ink"
          >
            {catModal?.mode === 'edit' ? 'Save changes' : 'Add category'}
          </button>
        </div>
      </BottomSheet>

      {/* --- Reset confirmation --- */}
      <BottomSheet open={resetOpen} onClose={() => setResetOpen(false)} title="Reset all data">
        <p className="text-[15px] text-muted">
          This clears your budget, categories, transactions, goals and streak.
          Type <span className="font-semibold text-white">DELETE</span> to confirm.
        </p>
        <input
          value={resetText}
          onChange={(e) => setResetText(e.target.value)}
          placeholder="DELETE"
          className="mt-4 w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white placeholder:text-faint focus:border-danger focus:outline-none"
        />
        <button
          type="button"
          onClick={onReset}
          disabled={resetText !== 'DELETE'}
          className="mt-4 w-full rounded-xl bg-danger py-3.5 text-[15px] font-semibold text-white disabled:opacity-40"
        >
          Reset everything
        </button>
      </BottomSheet>

      {/* --- Meal plan modal --- */}
      <MealPlanSheet open={mealOpen} onClose={() => setMealOpen(false)} />
    </div>
  );
}
