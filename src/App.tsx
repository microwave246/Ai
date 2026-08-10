import { useMemo, useState } from 'react';
import { SearchFilterBar } from './components/SearchFilterBar';
import { ReceiptList } from './components/ReceiptList';
import { ReceiptDetail } from './components/ReceiptDetail';
import { AddReceiptModal } from './components/AddReceiptModal';
import { useReceipts } from './hooks/useReceipts';
import { getReturnStatus } from './utils/returnStatus';
import type { Receipt, ReceiptFilter } from './types';
import './App.css';

function App() {
  const { receipts, loading, addReceipt, updateReceipt, removeReceipt } = useReceipts();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ReceiptFilter>('all');
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<Receipt | null>(null);

  const filtered = useMemo(() => {
    return receipts.filter((r) => {
      if (query && !r.store.toLowerCase().includes(query.toLowerCase())) return false;
      if (filter === 'all') return true;
      const status = getReturnStatus(r.returnByDate);
      if (filter === 'returnable') return status !== null && status !== 'expired';
      if (filter === 'expired') return status === 'expired';
      return true;
    });
  }, [receipts, query, filter]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Receipts</h1>
        <p className="app-subtitle">Snap it, keep it, find it when you need to return it.</p>
      </header>

      <SearchFilterBar
        query={query}
        onQueryChange={setQuery}
        filter={filter}
        onFilterChange={setFilter}
      />

      {loading ? (
        <p className="empty-state">Loading...</p>
      ) : (
        <ReceiptList receipts={filtered} onSelect={setSelected} />
      )}

      <button
        type="button"
        className="fab"
        onClick={() => setAdding(true)}
        aria-label="Add receipt"
      >
        +
      </button>

      {adding && (
        <AddReceiptModal
          onCancel={() => setAdding(false)}
          onSave={async (data) => {
            await addReceipt(data);
            setAdding(false);
          }}
        />
      )}

      {selected && (
        <ReceiptDetail
          receipt={selected}
          onClose={() => setSelected(null)}
          onUpdate={async (receipt) => {
            await updateReceipt(receipt);
            setSelected(receipt);
          }}
          onDelete={async (id) => {
            await removeReceipt(id);
            setSelected(null);
          }}
        />
      )}
    </div>
  );
}

export default App;
