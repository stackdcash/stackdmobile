import { useMemo, useState } from 'react';
import { Alert, ScrollView, SectionList, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconSearch, IconTrash } from '@tabler/icons-react-native';
import { colors, fonts, radii, screenX } from '@/lib/theme';
import {
  dayKey,
  daysBetween,
  formatCompact,
  startOfDay,
} from '@/lib/format';
import { CategoryIcon } from '@/lib/icons';
import * as haptics from '@/lib/haptics';
import type { Category, Transaction } from '@/lib/types';
import { useBudgetStore } from '@/store/useBudgetStore';
import { Screen, TAB_BAR_HEIGHT } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Field, MoneyField } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { Sheet } from '@/components/ui/Sheet';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';
import { TransactionRow } from '@/components/TransactionRow';
import { CategoryPicker } from '@/components/add/CategoryPicker';
import { CalendarView } from '@/components/activity/CalendarView';

type ViewMode = 'list' | 'calendar';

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

function EditForm({
  transaction,
  categories,
  onSave,
  onDelete,
}: {
  transaction: Transaction;
  categories: Category[];
  onSave: (patch: {
    amount: number;
    category_id: string | null;
    note: string | null;
  }) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [amount, setAmount] = useState(String(transaction.amount));
  const [note, setNote] = useState(transaction.note ?? '');
  const [catId, setCatId] = useState<string | null>(transaction.category_id);
  const [busy, setBusy] = useState(false);

  const value = Number.parseFloat(amount);
  const valid = Number.isFinite(value) && value > 0;

  return (
    <View style={{ gap: 16 }}>
      <MoneyField value={amount} onChangeText={setAmount} autoFocus />

      {categories.length > 0 && (
        <CategoryPicker
          categories={categories}
          selectedId={catId}
          onSelect={setCatId}
          bleed={false}
        />
      )}

      <Field
        placeholder="Add a note (optional)"
        value={note}
        onChangeText={setNote}
      />

      <Button
        title="Save changes"
        disabled={busy || !valid}
        loading={busy}
        onPress={() => {
          if (!valid) return;
          setBusy(true);
          void onSave({
            amount: value,
            category_id: catId,
            note: note.trim() || null,
          }).finally(() => setBusy(false));
        }}
      />
      <Tap
        onPress={() => {
          haptics.warn();
          Alert.alert(
            'Delete transaction?',
            'This removes it from your history and gives the money back to today.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () => {
                  setBusy(true);
                  void onDelete().finally(() => setBusy(false));
                },
              },
            ],
          );
        }}
        disabled={busy}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          paddingVertical: 8,
        }}
      >
        <IconTrash size={18} color={colors.danger} strokeWidth={1.9} />
        <Txt size={15} w="medium" c={colors.danger}>
          Delete transaction
        </Txt>
      </Tap>
    </View>
  );
}

export default function Activity() {
  const insets = useSafeAreaInsets();
  const transactions = useBudgetStore((s) => s.transactions);
  const categories = useBudgetStore((s) => s.categories);
  const updateTransaction = useBudgetStore((s) => s.updateTransaction);
  const deleteTransaction = useBudgetStore((s) => s.deleteTransaction);

  const categoryById = useMemo(
    () => new Map<string, Category>(categories.map((c) => [c.id, c])),
    [categories],
  );

  const [mode, setMode] = useState<ViewMode>('list');
  const [query, setQuery] = useState('');
  const [filterCat, setFilterCat] = useState<string | null>(null);
  const [editing, setEditing] = useState<Transaction | null>(null);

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
  const sections = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of filtered) {
      const key = dayKey(new Date(t.logged_at));
      const list = map.get(key);
      if (list) list.push(t);
      else map.set(key, [t]);
    }
    const now = new Date();
    return [...map.entries()].map(([key, data]) => ({
      key,
      title: dayLabel(startOfDay(new Date(`${key}T00:00:00`)), now),
      dayTotal: data.reduce((sum, t) => sum + t.amount, 0),
      data,
    }));
  }, [filtered]);

  const listHeader = (
    <View style={{ gap: 14, paddingBottom: 14 }}>
      {/* Search */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          backgroundColor: colors.surface3,
          borderWidth: 1,
          borderColor: colors.hairline,
          borderRadius: radii.md,
          paddingHorizontal: 12,
        }}
      >
        <IconSearch size={18} color={colors.faint} strokeWidth={1.9} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search merchant, note or category"
          placeholderTextColor={colors.faint}
          selectionColor={colors.accent}
          keyboardAppearance="dark"
          style={{
            flex: 1,
            color: colors.white,
            fontFamily: fonts.regular,
            fontSize: 15,
            paddingVertical: 10,
          }}
        />
      </View>

      {/* Category filter */}
      {categories.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -screenX }}
          contentContainerStyle={{ gap: 8, paddingHorizontal: screenX }}
        >
          <Chip
            label="All"
            size="sm"
            selected={filterCat === null}
            color={colors.white}
            onPress={() => setFilterCat(null)}
          />
          {categories.map((c) => (
            <Chip
              key={c.id}
              label={c.name}
              size="sm"
              selected={filterCat === c.id}
              color={c.color}
              onPress={() => setFilterCat(filterCat === c.id ? null : c.id)}
              icon={
                <CategoryIcon
                  name={c.icon}
                  size={15}
                  color={filterCat === c.id ? c.color : colors.muted}
                />
              }
            />
          ))}
        </ScrollView>
      )}

      <Txt size={13} c={colors.faint}>
        {filtered.length} transaction{filtered.length === 1 ? '' : 's'} ·{' '}
        {formatCompact(total)}
      </Txt>
    </View>
  );

  return (
    <Screen title="Activity" plain>
      <View style={{ paddingHorizontal: screenX, paddingBottom: 12 }}>
        <Segmented<ViewMode>
          options={[
            { value: 'list', label: 'List' },
            { value: 'calendar', label: 'Calendar' },
          ]}
          value={mode}
          onChange={setMode}
        />
      </View>

      {mode === 'calendar' ? (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: screenX,
            paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 44,
          }}
          showsVerticalScrollIndicator={false}
        >
          <CalendarView transactions={transactions} categoryById={categoryById} />
        </ScrollView>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(t) => t.id}
          ListHeaderComponent={listHeader}
          stickySectionHeadersEnabled={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: screenX,
            paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 44,
          }}
          showsVerticalScrollIndicator={false}
          renderSectionHeader={({ section }) => (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                marginTop: 10,
                marginBottom: 8,
              }}
            >
              <Txt size={13} w="semibold" c={colors.faint} letterSpacing={0.6}>
                {section.title.toUpperCase()}
              </Txt>
              <Txt size={13} c={colors.faint} tabular>
                {formatCompact(section.dayTotal)}
              </Txt>
            </View>
          )}
          renderItem={({ item }) => (
            <View style={{ marginBottom: 8 }}>
              <TransactionRow
                transaction={item}
                category={
                  item.category_id ? categoryById.get(item.category_id) : undefined
                }
                onPress={() => setEditing(item)}
              />
            </View>
          )}
          ListEmptyComponent={
            <Card pad={16}>
              <Txt size={15} c={colors.faint}>
                {spending.length === 0
                  ? 'Nothing logged yet. Tap the + to add your first one.'
                  : 'No transactions match that.'}
              </Txt>
            </Card>
          }
        />
      )}

      {/* Edit / delete sheet */}
      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Edit transaction"
      >
        {editing && (
          <EditForm
            transaction={editing}
            categories={categories}
            onSave={async (patch) => {
              await updateTransaction(editing.id, patch);
              setEditing(null);
            }}
            onDelete={async () => {
              await deleteTransaction(editing.id);
              setEditing(null);
            }}
          />
        )}
      </Sheet>
    </Screen>
  );
}
