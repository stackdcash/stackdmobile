import { CategoryIcon } from '../../lib/icons';
import type { Category } from '../../lib/types';

interface CategoryPickerProps {
  categories: Category[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function CategoryPicker({
  categories,
  selectedId,
  onSelect,
}: CategoryPickerProps) {
  return (
    <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
      {categories.map((category) => {
        const active = category.id === selectedId;
        return (
          <button
            key={category.id}
            type="button"
            onClick={() => onSelect(category.id)}
            className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-[15px] font-medium transition ${
              active ? '' : 'border-hairline text-muted'
            }`}
            style={
              active
                ? {
                    backgroundColor: `${category.color}22`,
                    borderColor: category.color,
                    color: category.color,
                  }
                : undefined
            }
          >
            <CategoryIcon name={category.icon} size={18} />
            {category.name}
          </button>
        );
      })}
    </div>
  );
}
