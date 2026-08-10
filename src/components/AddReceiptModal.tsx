import { ReceiptForm } from './ReceiptForm';
import type { Receipt } from '../types';

interface AddReceiptModalProps {
  onSave: (data: Omit<Receipt, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
}

export function AddReceiptModal({ onSave, onCancel }: AddReceiptModalProps) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add receipt</h2>
          <button type="button" className="icon-button" onClick={onCancel} aria-label="Close">
            ×
          </button>
        </div>
        <ReceiptForm onSave={onSave} onCancel={onCancel} />
      </div>
    </div>
  );
}
