import { useState } from 'react';
import type { FormEvent } from 'react';
import type { MealType } from '../types';
import { MEAL_LABELS, MEAL_ORDER } from '../types';

interface AddEntryFormProps {
  defaultMeal: MealType;
  onAdd: (name: string, calories: number, meal: MealType) => void;
}

export function AddEntryForm({ defaultMeal, onAdd }: AddEntryFormProps) {
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [meal, setMeal] = useState<MealType>(defaultMeal);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedCalories = Number(calories);
    if (!trimmedName || !Number.isFinite(parsedCalories) || parsedCalories <= 0) {
      return;
    }
    onAdd(trimmedName, Math.round(parsedCalories), meal);
    setName('');
    setCalories('');
  };

  return (
    <form className="add-entry-form" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Food name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        aria-label="Food name"
        className="entry-name-input"
      />
      <input
        type="number"
        placeholder="kcal"
        min={0}
        value={calories}
        onChange={(e) => setCalories(e.target.value)}
        aria-label="Calories"
        className="entry-cal-input"
      />
      <select
        value={meal}
        onChange={(e) => setMeal(e.target.value as MealType)}
        aria-label="Meal"
        className="entry-meal-select"
      >
        {MEAL_ORDER.map((m) => (
          <option key={m} value={m}>
            {MEAL_LABELS[m]}
          </option>
        ))}
      </select>
      <button type="submit" className="add-button">
        Add
      </button>
    </form>
  );
}
