import { ReceiptCard } from './ReceiptCard';
import type { Receipt } from '../types';

interface ReceiptListProps {
  receipts: Receipt[];
  onSelect: (receipt: Receipt) => void;
}

export function ReceiptList({ receipts, onSelect }: ReceiptListProps) {
  if (receipts.length === 0) {
    return <p className="empty-state">No receipts here. Add one with the + button.</p>;
  }

  return (
    <div className="receipt-list">
      {receipts.map((receipt) => (
        <ReceiptCard key={receipt.id} receipt={receipt} onClick={() => onSelect(receipt)} />
      ))}
    </div>
  );
}
