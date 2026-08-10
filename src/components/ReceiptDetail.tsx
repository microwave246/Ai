import { useState } from 'react';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { formatDisplayDate } from '../utils/date';
import { formatReturnLabel, getReturnStatus } from '../utils/returnStatus';
import { ReceiptForm } from './ReceiptForm';
import type { Receipt } from '../types';

interface ReceiptDetailProps {
  receipt: Receipt;
  onClose: () => void;
  onUpdate: (receipt: Receipt) => void;
  onDelete: (id: string) => void;
}

export function ReceiptDetail({ receipt, onClose, onUpdate, onDelete }: ReceiptDetailProps) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const photoUrl = useObjectUrl(receipt.photo);
  const status = getReturnStatus(receipt.returnByDate);

  if (editing) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2>Edit receipt</h2>
            <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
              ×
            </button>
          </div>
          <ReceiptForm
            initial={receipt}
            onCancel={() => setEditing(false)}
            onSave={(data) => {
              onUpdate({ ...receipt, ...data });
              setEditing(false);
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{receipt.store}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        {photoUrl && (
          <img src={photoUrl} alt={`Receipt from ${receipt.store}`} className="detail-photo" />
        )}

        <div className="detail-rows">
          <div className="detail-row">
            <span>Amount</span>
            <span>${receipt.amount.toFixed(2)}</span>
          </div>
          <div className="detail-row">
            <span>Purchased</span>
            <span>{formatDisplayDate(receipt.purchaseDate)}</span>
          </div>
          <div className="detail-row">
            <span>Return by</span>
            <span className={status ? `return-badge return-badge-${status}` : ''}>
              {receipt.returnByDate
                ? `${formatDisplayDate(receipt.returnByDate)} · ${formatReturnLabel(receipt.returnByDate)}`
                : 'None'}
            </span>
          </div>
          {receipt.notes && (
            <div className="detail-row detail-row-notes">
              <span>Notes</span>
              <span>{receipt.notes}</span>
            </div>
          )}
        </div>

        <div className="form-actions">
          {confirmingDelete ? (
            <>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setConfirmingDelete(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-button"
                onClick={() => onDelete(receipt.id)}
              >
                Confirm delete
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="danger-button-outline"
                onClick={() => setConfirmingDelete(true)}
              >
                Delete
              </button>
              <button type="button" className="primary-button" onClick={() => setEditing(true)}>
                Edit
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
