/*
  Demo data seeder. Run from the project root:

      node --experimental-strip-types src/lib/seed.ts
      (Node 24 also runs `node src/lib/seed.ts` directly.)

  Requires these environment variables (do NOT use VITE_ here — this runs
  server-side and needs the service-role key, which bypasses RLS):

      SUPABASE_URL                 your project URL
      SUPABASE_SERVICE_ROLE_KEY    service-role key (Settings → API)
      SEED_USER_EMAIL              optional, default demo@stackd.app
      SEED_USER_PASSWORD           optional, default stackd-demo-123

  Creates a demo user (onboarding complete) and a realistic two weeks of data.
*/

import { createClient } from '@supabase/supabase-js';
import type { PayFrequency } from './types';

const SUPABASE_URL = process.env.SUPABASE_URL ?? '';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
const EMAIL = process.env.SEED_USER_EMAIL ?? 'demo@stackd.app';
const PASSWORD = process.env.SEED_USER_PASSWORD ?? 'stackd-demo-123';

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.',
  );
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

interface SeedCategory {
  name: string;
  icon: string;
  color: string;
  weekly_limit: number;
}

const CATEGORIES: SeedCategory[] = [
  { name: 'Food & Drink', icon: 'tools-kitchen-2', color: '#3B82F6', weekly_limit: 80 },
  { name: 'Fun', icon: 'device-gamepad-2', color: '#22C55E', weekly_limit: 40 },
  { name: 'Transport', icon: 'bus', color: '#F59E0B', weekly_limit: 30 },
  { name: 'Shopping', icon: 'shopping-bag', color: '#EC4899', weekly_limit: 50 },
];

interface SeedTxn {
  category: string;
  merchant: string;
  amount: number;
  daysAgo: number;
  hour: number;
}

// 30 transactions spread across the last 14 days.
const TRANSACTIONS: SeedTxn[] = [
  { category: 'Food & Drink', merchant: 'Chipotle', amount: 11.45, daysAgo: 0, hour: 13 },
  { category: 'Food & Drink', merchant: 'Starbucks', amount: 5.75, daysAgo: 0, hour: 9 },
  { category: 'Transport', merchant: 'Uber', amount: 8.2, daysAgo: 0, hour: 22 },
  { category: 'Food & Drink', merchant: "McDonald's", amount: 7.89, daysAgo: 1, hour: 12 },
  { category: 'Fun', merchant: 'Steam', amount: 19.99, daysAgo: 1, hour: 21 },
  { category: 'Shopping', merchant: 'Target', amount: 32.4, daysAgo: 2, hour: 17 },
  { category: 'Food & Drink', merchant: 'Starbucks', amount: 4.95, daysAgo: 2, hour: 8 },
  { category: 'Transport', merchant: 'Lyft', amount: 12.6, daysAgo: 2, hour: 23 },
  { category: 'Food & Drink', merchant: "Domino's", amount: 16.5, daysAgo: 3, hour: 20 },
  { category: 'Shopping', merchant: 'Amazon', amount: 24.99, daysAgo: 3, hour: 15 },
  { category: 'Food & Drink', merchant: 'Chick-fil-A', amount: 9.35, daysAgo: 4, hour: 13 },
  { category: 'Fun', merchant: 'AMC Theatres', amount: 15.0, daysAgo: 4, hour: 19 },
  { category: 'Transport', merchant: 'Shell', amount: 38.2, daysAgo: 5, hour: 16 },
  { category: 'Food & Drink', merchant: 'Starbucks', amount: 6.1, daysAgo: 5, hour: 9 },
  { category: 'Food & Drink', merchant: 'Chipotle', amount: 12.15, daysAgo: 5, hour: 13 },
  { category: 'Shopping', merchant: 'H&M', amount: 28.0, daysAgo: 6, hour: 14 },
  { category: 'Fun', merchant: "Dave & Buster's", amount: 22.5, daysAgo: 6, hour: 22 },
  { category: 'Food & Drink', merchant: 'Panera', amount: 10.75, daysAgo: 7, hour: 12 },
  { category: 'Transport', merchant: 'Uber', amount: 9.4, daysAgo: 7, hour: 18 },
  { category: 'Food & Drink', merchant: 'Trader Joe’s', amount: 41.3, daysAgo: 8, hour: 17 },
  { category: 'Food & Drink', merchant: 'Starbucks', amount: 5.25, daysAgo: 8, hour: 8 },
  { category: 'Fun', merchant: 'PlayStation Store', amount: 9.99, daysAgo: 9, hour: 23 },
  { category: 'Shopping', merchant: 'Best Buy', amount: 49.99, daysAgo: 9, hour: 15 },
  { category: 'Food & Drink', merchant: "McDonald's", amount: 6.79, daysAgo: 10, hour: 12 },
  { category: 'Transport', merchant: 'Metro Card', amount: 20.0, daysAgo: 10, hour: 8 },
  { category: 'Food & Drink', merchant: 'Chipotle', amount: 11.9, daysAgo: 11, hour: 13 },
  { category: 'Shopping', merchant: 'Nike', amount: 65.0, daysAgo: 11, hour: 16 },
  { category: 'Food & Drink', merchant: 'Starbucks', amount: 5.5, daysAgo: 12, hour: 9 },
  { category: 'Fun', merchant: 'Spotify Concert', amount: 35.0, daysAgo: 13, hour: 20 },
  { category: 'Transport', merchant: 'Lime', amount: 4.75, daysAgo: 13, hour: 21 },
];

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function nextFriday(from: Date): Date {
  const d = startOfDay(from);
  const offset = (5 - d.getDay() + 7) % 7 || 7; // always a future Friday
  d.setDate(d.getDate() + offset);
  return d;
}

function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function findOrCreateUser(): Promise<string> {
  // Try to create; if the email already exists, look it up instead.
  const created = await admin.auth.admin.createUser({
    email: EMAIL,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { first_name: 'Demo' },
  });

  if (created.data.user) return created.data.user.id;

  // Already exists — page through users to find the id.
  for (let page = 1; page <= 20; page += 1) {
    const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    const match = data.users.find((u) => u.email === EMAIL);
    if (match) return match.id;
    if (data.users.length < 200) break;
  }
  throw new Error(`Could not create or find user ${EMAIL}: ${created.error?.message}`);
}

async function main(): Promise<void> {
  console.log(`Seeding demo data for ${EMAIL}…`);
  const userId = await findOrCreateUser();

  // Profile (onboarding complete).
  await admin.from('users').upsert({
    id: userId,
    email: EMAIL,
    first_name: 'Demo',
    plan: 'free',
    onboarding_complete: true,
  });

  // Wipe any existing data for an idempotent re-seed.
  for (const table of [
    'transactions',
    'check_ins',
    'goals',
    'categories',
    'fixed_expenses',
    'budgets',
  ]) {
    await admin.from(table).delete().eq('user_id', userId);
  }

  // Budget.
  const payFrequency: PayFrequency = 'biweekly';
  await admin.from('budgets').insert({
    user_id: userId,
    monthly_income: 1400,
    monthly_savings: 100,
    student_loan_total: 12000,
    student_loan_monthly: 75,
    pay_frequency: payFrequency,
    next_pay_date: isoDate(nextFriday(new Date())),
  });

  // Fixed expenses.
  await admin.from('fixed_expenses').insert([
    { user_id: userId, name: 'Rent', amount: 600, due_day: 1 },
    { user_id: userId, name: 'Spotify', amount: 10, due_day: 15 },
    { user_id: userId, name: 'Phone', amount: 45, due_day: 20 },
  ]);

  // Categories — capture generated ids by name.
  const { data: catRows, error: catErr } = await admin
    .from('categories')
    .insert(
      CATEGORIES.map((c, i) => ({
        user_id: userId,
        name: c.name,
        icon: c.icon,
        color: c.color,
        weekly_limit: c.weekly_limit,
        sort_order: i,
      })),
    )
    .select('id, name');
  if (catErr || !catRows) throw catErr ?? new Error('No categories returned');

  const idByName = new Map<string, string>(
    (catRows as { id: string; name: string }[]).map((c) => [c.name, c.id]),
  );

  // Transactions.
  const now = new Date();
  await admin.from('transactions').insert(
    TRANSACTIONS.map((t) => {
      const when = new Date(now);
      when.setDate(when.getDate() - t.daysAgo);
      when.setHours(t.hour, Math.floor(Math.random() * 60), 0, 0);
      return {
        user_id: userId,
        category_id: idByName.get(t.category) ?? null,
        amount: t.amount,
        merchant: t.merchant,
        logged_at: when.toISOString(),
        source: 'manual',
      };
    }),
  );

  // Goal.
  await admin.from('goals').insert({
    user_id: userId,
    name: 'Spring Break',
    emoji: '🏖️',
    target_amount: 500,
    current_amount: 240,
  });

  // 7 consecutive check-ins ending today.
  const checkIns = Array.from({ length: 7 }, (_, i) => {
    const when = startOfDay(new Date());
    when.setDate(when.getDate() - (6 - i));
    when.setHours(8, 30, 0, 0);
    return {
      user_id: userId,
      checked_in_at: when.toISOString(),
      streak_count: i + 1,
      mood: i % 3 === 0 ? 'confident' : 'neutral',
    };
  });
  await admin.from('check_ins').insert(checkIns);

  console.log('✅ Seed complete.');
  console.log(`   Sign in with:  ${EMAIL}  /  ${PASSWORD}`);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
