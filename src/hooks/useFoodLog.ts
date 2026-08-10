import { useCallback, useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage';
import type { FoodEntry, FoodLog, MealType } from '../types';

export function useFoodLog() {
  const [log, setLog] = useLocalStorage<FoodLog>('calorie-counter/log', {});

  const getEntriesForDate = useCallback(
    (dateKey: string): FoodEntry[] => log[dateKey] ?? [],
    [log],
  );

  const addEntry = useCallback(
    (dateKey: string, name: string, calories: number, meal: MealType) => {
      const entry: FoodEntry = {
        id: crypto.randomUUID(),
        name,
        calories,
        meal,
        createdAt: Date.now(),
      };
      setLog((prev) => ({
        ...prev,
        [dateKey]: [...(prev[dateKey] ?? []), entry],
      }));
    },
    [setLog],
  );

  const removeEntry = useCallback(
    (dateKey: string, entryId: string) => {
      setLog((prev) => ({
        ...prev,
        [dateKey]: (prev[dateKey] ?? []).filter((e) => e.id !== entryId),
      }));
    },
    [setLog],
  );

  return useMemo(
    () => ({ getEntriesForDate, addEntry, removeEntry }),
    [getEntriesForDate, addEntry, removeEntry],
  );
}
