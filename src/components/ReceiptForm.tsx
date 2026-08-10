import { useState } from 'react';
import type { FormEvent } from 'react';
import { PhotoInput } from './PhotoInput';
import { addDaysToKey, todayKey } from '../utils/date';
import type { Receipt } from '../types';

interface ReceiptFormProps {
  initial?: Receipt;
  onSave: (data: Omit<Receipt, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
}

const RETURN_PRESETS = [
  { label: '14 days', days: 14 },
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
];

export function ReceiptForm({ initial, onSave, onCancel }: ReceiptFormProps) {
  const [store, setStore] = useState(initial?.store ?? '');
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [purchaseDate, setPurchaseDate] = useState(initial?.purchaseDate ?? todayKey());
  const [returnByDate, setReturnByDate] = useState<string | null>(
    initial?.returnByDate ?? null,
  );
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [photo, setPhoto] = useState<Blob | null>(initial?.photo ?? null);
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedStore = store.trim();
    const parsedAmount = Number(amount);

    if (!trimmedStore) {
      setError('Add a store name.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
      setError('Enter a valid amount.');
      return;
    }
    if (!photo) {
      setError('Add a photo of the receipt.');
      return;
    }

    onSave({
      store: trimmedStore,
      amount: parsedAmount,
      purchaseDate,
      returnByDate,
      notes: notes.trim(),
      photo,
    });
  };

  return (
    <form className="receipt-form" onSubmit={handleSubmit}>
      <PhotoInput photo={photo} onChange={setPhoto} />

      <label className="form-field">
        <span>Store</span>
        <input
          type="text"
          value={store}
          onChange={(e) => setStore(e.target.value)}
          placeholder="e.g. Target"
        />
      </label>

      <label className="form-field">
        <span>Amount</span>
        <input
          type="number"
          min={0}
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
        />
      </label>

      <label className="form-field">
        <span>Purchase date</span>
        <input
          type="date"
          value={purchaseDate}
          onChange={(e) => setPurchaseDate(e.target.value)}
        />
      </label>

      <div className="form-field">
        <span>Return by</span>
        <div className="return-presets">
          {RETURN_PRESETS.map((preset) => (
            <button
              key={preset.days}
              type="button"
              className={`preset-chip ${
                returnByDate === addDaysToKey(purchaseDate, preset.days) ? 'active' : ''
              }`}
              onClick={() => setReturnByDate(addDaysToKey(purchaseDate, preset.days))}
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            className={`preset-chip ${returnByDate === null ? 'active' : ''}`}
            onClick={() => setReturnByDate(null)}
          >
            None
          </button>
        </div>
        {returnByDate !== null && (
          <input
            type="date"
            value={returnByDate}
            onChange={(e) => setReturnByDate(e.target.value)}
          />
        )}
      </div>

      <label className="form-field">
        <span>Notes</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional"
          rows={2}
        />
      </label>

      {error && <p className="form-error">{error}</p>}

      <div className="form-actions">
        <button type="button" className="secondary-button" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="primary-button">
          Save receipt
        </button>
      </div>
    </form>
  );
}
