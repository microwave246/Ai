interface ProgressSummaryProps {
  consumed: number;
  goal: number;
  onGoalChange: (goal: number) => void;
}

export function ProgressSummary({ consumed, goal, onGoalChange }: ProgressSummaryProps) {
  const remaining = goal - consumed;
  const pct = goal > 0 ? Math.min(100, Math.round((consumed / goal) * 100)) : 0;
  const over = remaining < 0;

  return (
    <div className="summary-card">
      <div className="summary-numbers">
        <div className="summary-stat">
          <span className="summary-value">{consumed}</span>
          <span className="summary-label">Consumed</span>
        </div>
        <div className="summary-stat summary-stat-main">
          <span className={`summary-value ${over ? 'over' : ''}`}>
            {Math.abs(remaining)}
          </span>
          <span className="summary-label">{over ? 'Over goal' : 'Remaining'}</span>
        </div>
        <div className="summary-stat">
          <label className="summary-value goal-input-wrap">
            <input
              type="number"
              min={0}
              className="goal-input"
              value={goal}
              onChange={(e) => onGoalChange(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
          <span className="summary-label">Daily goal</span>
        </div>
      </div>
      <div className="progress-track">
        <div
          className={`progress-fill ${over ? 'over' : ''}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
