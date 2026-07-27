import { Link } from 'react-router-dom';
import ProgressBar from '../common/ProgressBar.jsx';
import { computeGoalProgress } from '../../utils/goalUtils.js';

export default function GoalsSummary({ goals, exercises, sessions }) {
  const topGoals = [...goals]
    .sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'))
    .slice(0, 3);

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-bold">Goals</h3>
        <Link to="/goals" className="text-sm font-semibold text-accent hover:underline">View all</Link>
      </div>
      {topGoals.length === 0 ? (
        <p className="text-sm text-white/50">No goals yet. Set one to start tracking progress.</p>
      ) : (
        <div className="space-y-4">
          {topGoals.map((goal) => {
            const { current, target, percent } = computeGoalProgress(goal, { exercises, sessions });
            return (
              <ProgressBar
                key={goal.id}
                label={goal.title}
                current={current}
                target={target}
                unit={goal.targetUnit ? ` ${goal.targetUnit}` : ''}
                sublabel={`${percent}%`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
