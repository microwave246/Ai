import { addDays, formatDisplayDate, toDateKey } from '../utils/date';

interface DateNavProps {
  dateKey: string;
  onChange: (dateKey: string) => void;
}

export function DateNav({ dateKey, onChange }: DateNavProps) {
  const isToday = dateKey === toDateKey(new Date());

  return (
    <div className="date-nav">
      <button
        type="button"
        className="icon-button"
        onClick={() => onChange(addDays(dateKey, -1))}
        aria-label="Previous day"
      >
        ‹
      </button>
      <div className="date-nav-label">
        <span>{formatDisplayDate(dateKey)}</span>
        {!isToday && (
          <button
            type="button"
            className="link-button"
            onClick={() => onChange(toDateKey(new Date()))}
          >
            Jump to today
          </button>
        )}
      </div>
      <button
        type="button"
        className="icon-button"
        onClick={() => onChange(addDays(dateKey, 1))}
        aria-label="Next day"
      >
        ›
      </button>
    </div>
  );
}
