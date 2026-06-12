// Static catalogs used by pickers and onboarding defaults.
// Kept separate from icons.tsx so that file only exports a component.

/** Curated icon keys offered when creating / editing a category. */
export const ICON_OPTIONS: string[] = [
  'tools-kitchen-2',
  'coffee',
  'pizza',
  'device-gamepad-2',
  'music',
  'bus',
  'car',
  'shopping-bag',
  'shopping-cart',
  'building-store',
  'book',
  'barbell',
  'plane',
  'heart',
  'gift',
  'bolt',
  'wifi',
  'home-2',
  'paw',
  'dots',
];

/** Color swatches offered when creating / editing a category. */
export const CATEGORY_COLORS: string[] = [
  '#3B82F6',
  '#22C55E',
  '#F59E0B',
  '#EC4899',
  '#A855F7',
  '#EF4444',
  '#06B6D4',
  '#F97316',
  '#14B8A6',
  '#9CA3AF',
];

/** Emoji offered in the goal emoji picker. */
export const GOAL_EMOJIS: string[] = [
  '🎯',
  '✈️',
  '🏖️',
  '💻',
  '🎓',
  '🚗',
  '🏠',
  '📱',
  '🎸',
  '💍',
  '🐶',
  '🎁',
  '💸',
  '🏃',
  '📚',
  '🎉',
];

export interface DefaultCategory {
  name: string;
  icon: string;
  color: string;
  weekly_limit: number | null;
}

/** Pre-built categories offered during onboarding (step 3). */
export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  { name: 'Food & Drink', icon: 'tools-kitchen-2', color: '#3B82F6', weekly_limit: null },
  { name: 'Fun', icon: 'device-gamepad-2', color: '#22C55E', weekly_limit: null },
  { name: 'Transport', icon: 'bus', color: '#F59E0B', weekly_limit: null },
  { name: 'Shopping', icon: 'shopping-bag', color: '#EC4899', weekly_limit: null },
  { name: 'Other', icon: 'dots', color: '#9CA3AF', weekly_limit: null },
];

export interface FixedExpenseSuggestion {
  name: string;
  icon: string;
}

/** Tappable chips offered during onboarding (step 2). */
export const FIXED_EXPENSE_SUGGESTIONS: FixedExpenseSuggestion[] = [
  { name: 'Rent', icon: 'home-2' },
  { name: 'Phone', icon: 'device-mobile' },
  { name: 'Netflix', icon: 'brand-netflix' },
  { name: 'Spotify', icon: 'brand-spotify' },
  { name: 'Internet', icon: 'wifi' },
  { name: 'Car payment', icon: 'car' },
  { name: 'Other', icon: 'dots' },
];
