import { useMemo, useState } from 'react';
import { IconSearch, IconTrash } from '@tabler/icons-react';
import { TopBar } from '../components/layout/TopBar';
import { BottomSheet } from '../components/shared/BottomSheet';
import { CategoryPicker } from '../components/quickadd/CategoryPicker';
import { CategoryIcon } from '../lib/icons';
import { useBudgetStore } from '../store/useBudgetStore';
import {
  dayKey,
  daysBetween,
  formatCompact,
  formatCurrency,
  relativeTime,
  startOfDay,
} from '../lib/format';
import type { Category, Transaction } from '../lib/types';

function dayLabel(date: Date, now: Date): string {
  const diff = daysBetween(date, now);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function Activity() {
  const transactions = useBudgetStore((s) => s.transactions);
  const categories = useBudgetStore((s) => s.categories);
  const updateTransaction = useBudgetStore((s) => s.updateTransaction);
  const deleteTransaction = useBudgetStore((s) => s.deleteTransaction);

  const categoryById = useMemo(
    () => new Map<string, Category>(categories.map((c) => [c.id, c])),
    [categories],
  );

  const [query, setQuery] = useState('');
  const [filterCat, setFilterCat] = useState<string | null>(null);

  // Edit sheet state.
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editCat, setEditCat] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Goal contributions aren't spending — they're managed from Goals.
  const spending = useMemo(
    () => transactions.filter((t) => t.source !== 'goal'),
    [transactions],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return spending.filter((t) => {
      if (filterCat && t.category_id !== filterCat) return false;
      if (!q) return true;
      const category = t.category_id ? categoryById.get(t.category_id) : undefined;
      const haystack =
        `${t.merchant ?? ''} ${t.note ?? ''} ${category?.name ?? ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [spending, query, filterCat, categoryById]);

  const total = filtered.reduce((sum, t) => sum + t.amount, 0);

  // Group by day (transactions are already newest-first from the store).
  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of filtered) {
      const key = dayKey(new Date(t.logged_at));
      const list = map.get(key);
      if (list) list.push(t);
      else map.set(key, [t]);
    }
    return [...map.entries()];
  }, [filtered]);

  const now = new Date();

  const openEdit = (t: Transaction) => {
    setEditing(t);
    setEditAmount(String(t.amount));
    setEditNote(t.note ?? '');
    setEditCat(t.category_id);
  };

  const saveEdit = async () => {
    if (!editing) return;
    const amount = Number.parseFloat(editAmount);
    if (!Number.isFinite(amount) || amount <= 0) return;
    setBusy(true);
    try {
      await updateTransaction(editing.id, {
        amount,
        category_id: editCat,
        note: editNote.trim() || null,
      });
      setEditing(null);
    } finally {
      setBusy(false);
    }
  };

  const removeEdit = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      await deleteTransaction(editing.id);
      setEditing(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <TopBar title="Activity" right={<span />} />

      <div className="space-y-4 px-5 pb-28 pt-1 md:pb-12">
        {/* Search */}
        <div className="flex items-center gap-2 rounded-xl border border-hairline bg-surface-3 px-3">
          <IconSearch size={18} className="shrink-0 text-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search merchant, note or category"
            className="w-full bg-transparent py-2.5 text-[15px] text-white placeholder:text-faint focus:outline-none"
          />
        </div>

        {/* Category filter */}
        {categories.length > 0 && (
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
            <button
              type="button"
              onClick={() => setFilterCat(null)}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-[13px] font-medium transition ${
                filterCat === null
                  ? 'border-muted bg-white/10 text-white'
                  : 'border-hairline text-muted'
              }`}
            >
              All
            </button>
            {categories.map((c) => {
              const active = filterCat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFilterCat(c.id)}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-hairline px-3.5 py-2 text-[13px] font-medium transition"
                  style={
                    active
                      ? {
                          backgroundColor: `${c.color}22`,
                          borderColor: c.color,
                          color: c.color,
                        }
                      : undefined
                  }
                >
                  <span className={active ? '' : 'text-muted'}>
                    <CategoryIcon name={c.icon} size={15} />
                  </span>
                  <span className={active ? '' : 'text-muted'}>{c.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Summary */}
        <p className="text-[13px] text-faint">
          {filtered.length} transaction{filtered.length === 1 ? '' : 's'} ·{' '}
          {formatCompact(total)}
        </p>

        {/* List */}
        {filtered.length === 0 ? (
          <p className="rounded-2xl border border-hairline bg-surface p-4 text-[15px] text-faint">
            {spending.length === 0
              ? 'Nothing logged yet. Tap the + to add your first one.'
              : 'No transactions match that.'}
          </p>
        ) : (
          <div className="space-y-5">
            {groups.map(([key, dayTxns]) => {
              const dayTotal = dayTxns.reduce((sum, t) => sum + t.amount, 0);
              const date = new Date(`${key}T00:00:00`);
              return (
                <div key={key}>
                  <div className="mb-2 flex items-baseline justify-between">
                    <h2 className="text-[13px] font-semibold uppercase tracking-wide text-faint">
                      {dayLabel(startOfDay(date), now)}
                    </h2>
                    <span className="text-[13px] text-faint">
                      {formatCompact(dayTotal)}
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {dayTxns.map((t) => {
                      const category = t.category_id
                        ? categoryById.get(t.category_id)
                        : undefined;
                      const title =
                        t.merchant || t.note || category?.name || 'Transaction';
                      return (
                        <li key={t.id}>
                          <button
                            type="button"
                            onClick={() => openEdit(t)}
                            className="flex w-full items-center gap-3 rounded-2xl border border-hairline bg-surface px-3 py-2.5 text-left active:bg-white/5"
                          >
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                              style={{
                                backgroundColor: category
                                  ? `${category.color}22`
                                  : '#ffffff14',
                                color: category?.color ?? '#a1a1aa',
                              }}
                            >
                              <CategoryIcon
                                name={category?.icon ?? 'dots'}
                                size={18}
                              />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[15px] font-medium text-white">
                                {title}
                              </p>
                              <p className="text-[13px] text-faint">
                                {relativeTime(t.logged_at, now)}
                              </p>
                            </div>
                            <span className="shrink-0 text-[15px] font-semibold text-white">
                              −{formatCurrency(t.amount)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit / delete sheet */}
      <BottomSheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Edit transaction"
      >
        <div className="space-y-4">
          <div className="flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
            <span className="text-faint">$</span>
            <input
              type="number"
              inputMode="decimal"
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value)}
              className="w-full bg-transparent px-2 py-3 text-[15px] text-white focus:outline-none"
            />
          </div>

          {categories.length > 0 && (
            <CategoryPicker
              categories={categories}
              selectedId={editCat}
              onSelect={(id) => setEditCat(id)}
            />
          )}

          <input
            value={editNote}
            onChange={(e) => setEditNote(e.target.value)}
            placeholder="Add a note (optional)"
            className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none"
          />

          <button
            type="button"
            onClick={saveEdit}
            disabled={busy || !(Number.parseFloat(editAmount) > 0)}
            className="w-full rounded-xl bg-accent py-3.5 text-[15px] font-semibold text-ink transition active:scale-[0.99] disabled:opacity-60"
          >
            Save changes
          </button>
          <button
            type="button"
            onClick={removeEdit}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 py-2 text-[15px] font-medium text-danger disabled:opacity-60"
          >
            <IconTrash size={18} /> Delete transaction
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
