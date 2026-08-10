import type { ReceiptFilter } from '../types';

interface SearchFilterBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  filter: ReceiptFilter;
  onFilterChange: (filter: ReceiptFilter) => void;
}

const FILTERS: { value: ReceiptFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'returnable', label: 'Returnable' },
  { value: 'expired', label: 'Expired' },
];

export function SearchFilterBar({
  query,
  onQueryChange,
  filter,
  onFilterChange,
}: SearchFilterBarProps) {
  return (
    <div className="search-filter-bar">
      <input
        type="search"
        className="search-input"
        placeholder="Search by store..."
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
      />
      <div className="filter-tabs">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            className={`filter-tab ${filter === f.value ? 'active' : ''}`}
            onClick={() => onFilterChange(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}
