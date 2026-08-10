import { useCallback, useEffect, useState } from 'react';
import { deleteReceipt, getAllReceipts, putReceipt } from '../db';
import type { Receipt } from '../types';

export function useReceipts() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const all = await getAllReceipts();
    all.sort((a, b) => b.createdAt - a.createdAt);
    setReceipts(all);
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  const addReceipt = useCallback(
    async (data: Omit<Receipt, 'id' | 'createdAt'>) => {
      const receipt: Receipt = {
        ...data,
        id: crypto.randomUUID(),
        createdAt: Date.now(),
      };
      await putReceipt(receipt);
      await refresh();
    },
    [refresh],
  );

  const updateReceipt = useCallback(
    async (receipt: Receipt) => {
      await putReceipt(receipt);
      await refresh();
    },
    [refresh],
  );

  const removeReceipt = useCallback(
    async (id: string) => {
      await deleteReceipt(id);
      await refresh();
    },
    [refresh],
  );

  return { receipts, loading, addReceipt, updateReceipt, removeReceipt };
}
