import { ScrollView } from 'react-native';
import { colors, screenX } from '@/lib/theme';
import { CategoryIcon } from '@/lib/icons';
import type { Category } from '@/lib/types';
import { Chip } from '@/components/ui/Chip';

interface CategoryPickerProps {
  categories: Category[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Bleed to the screen edges (when rendered inside padded screens). */
  bleed?: boolean;
}

/** Horizontal scroll of tappable category chips. */
export function CategoryPicker({
  categories,
  selectedId,
  onSelect,
  bleed = true,
}: CategoryPickerProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={bleed ? { marginHorizontal: -screenX } : undefined}
      contentContainerStyle={{
        gap: 8,
        paddingHorizontal: bleed ? screenX : 0,
        paddingVertical: 2,
      }}
      keyboardShouldPersistTaps="handled"
    >
      {categories.map((category) => {
        const active = category.id === selectedId;
        return (
          <Chip
            key={category.id}
            label={category.name}
            selected={active}
            color={category.color}
            onPress={() => onSelect(category.id)}
            icon={
              <CategoryIcon
                name={category.icon}
                size={18}
                color={active ? category.color : colors.muted}
              />
            }
          />
        );
      })}
    </ScrollView>
  );
}
