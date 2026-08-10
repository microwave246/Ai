import { useObjectUrl } from '../hooks/useObjectUrl';
import { formatDisplayDate } from '../utils/date';
import { formatReturnLabel, getReturnStatus } from '../utils/returnStatus';
import type { Receipt } from '../types';

interface ReceiptCardProps {
  receipt: Receipt;
  onClick: () => void;
}

export function ReceiptCard({ receipt, onClick }: ReceiptCardProps) {
  const thumbUrl = useObjectUrl(receipt.photo);
  const status = getReturnStatus(receipt.returnByDate);

  return (
    <button type="button" className="receipt-card" onClick={onClick}>
      <div className="receipt-thumb">
        {thumbUrl && <img src={thumbUrl} alt={`Receipt from ${receipt.store}`} />}
      </div>
      <div className="receipt-card-body">
        <div className="receipt-card-top">
          <span className="receipt-store">{receipt.store}</span>
          <span className="receipt-amount">${receipt.amount.toFixed(2)}</span>
        </div>
        <span className="receipt-date">{formatDisplayDate(receipt.purchaseDate)}</span>
        {status && (
          <span className={`return-badge return-badge-${status}`}>
            {formatReturnLabel(receipt.returnByDate)}
          </span>
        )}
      </div>
    </button>
  );
}
