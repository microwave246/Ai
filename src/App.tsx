import { useMemo, useState } from 'react';
import { DateNav } from './components/DateNav';
import { ProgressSummary } from './components/ProgressSummary';
import { AddEntryForm } from './components/AddEntryForm';
import { EntryList } from './components/EntryList';
import { useFoodLog } from './hooks/useFoodLog';
import { useLocalStorage } from './hooks/useLocalStorage';
import { toDateKey } from './utils/date';
import type { MealType } from './types';
import './App.css';

function App() {
  const [dateKey, setDateKey] = useState(() => toDateKey(new Date()));
  const [goal, setGoal] = useLocalStorage<number>('calorie-counter/goal', 2000);
  const { getEntriesForDate, addEntry, removeEntry } = useFoodLog();

  const entries = getEntriesForDate(dateKey);
  const consumed = useMemo(
    () => entries.reduce((sum, e) => sum + e.calories, 0),
    [entries],
  );

  const defaultMeal: MealType = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 11) return 'breakfast';
    if (hour < 16) return 'lunch';
    if (hour < 21) return 'dinner';
    return 'snack';
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Calorie Counter</h1>
        <p className="app-subtitle">Track what you eat, one meal at a time.</p>
      </header>

      <DateNav dateKey={dateKey} onChange={setDateKey} />

      <ProgressSummary consumed={consumed} goal={goal} onGoalChange={setGoal} />

      <AddEntryForm
        defaultMeal={defaultMeal}
        onAdd={(name, calories, meal) => addEntry(dateKey, name, calories, meal)}
      />

      <EntryList entries={entries} onRemove={(id) => removeEntry(dateKey, id)} />
    </div>
  );
}

export default App;
