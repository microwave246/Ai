import type { FoodEntry, MealType } from '../types';
import { MEAL_LABELS, MEAL_ORDER } from '../types';

interface EntryListProps {
  entries: FoodEntry[];
  onRemove: (id: string) => void;
}

export function EntryList({ entries, onRemove }: EntryListProps) {
  if (entries.length === 0) {
    return <p className="empty-state">No food logged yet. Add your first item above.</p>;
  }

  const grouped = MEAL_ORDER.map((meal) => ({
    meal,
    items: entries.filter((e) => e.meal === meal),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="entry-groups">
      {grouped.map(({ meal, items }) => (
        <section key={meal} className="entry-group">
          <div className="entry-group-header">
            <h3>{MEAL_LABELS[meal as MealType]}</h3>
            <span>{items.reduce((sum, i) => sum + i.calories, 0)} kcal</span>
          </div>
          <ul className="entry-list">
            {items.map((entry) => (
              <li key={entry.id} className="entry-item">
                <span className="entry-name">{entry.name}</span>
                <span className="entry-calories">{entry.calories} kcal</span>
                <button
                  type="button"
                  className="remove-button"
                  onClick={() => onRemove(entry.id)}
                  aria-label={`Remove ${entry.name}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
