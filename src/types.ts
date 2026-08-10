export interface Receipt {
  id: string;
  store: string;
  amount: number;
  purchaseDate: string; // YYYY-MM-DD
  returnByDate: string | null; // YYYY-MM-DD
  notes: string;
  photo: Blob;
  createdAt: number;
}

export type ReceiptFilter = 'all' | 'returnable' | 'expired';
