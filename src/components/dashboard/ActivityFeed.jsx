import { Link } from 'react-router-dom';
import { formatSet, sessionBestValue, unitSuffix } from '../../utils/exerciseUtils.js';
import { formatShortDate, parseDateStr } from '../../utils/dateUtils.js';

export default function ActivityFeed({ sessions, exercises }) {
  const recent = [...sessions]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, 5);

  return (
    <div className="card">
      <h3 className="mb-4 text-lg font-bold">Recent Activity</h3>
      {recent.length === 0 ? (
        <p className="text-sm text-white/50">No sessions logged yet. Log your first workout!</p>
      ) : (
        <ul className="divide-y divide-white/10">
          {recent.map((session) => {
            const exercise = exercises.find((e) => e.id === session.exerciseId);
            if (!exercise) return null;
            const best = sessionBestValue(session, exercise.unit);
            const bestSet = session.sets.find(
              (s) => (exercise.unit === 'kg' ? s.weight : exercise.unit === 'min' ? s.duration : s.reps) === best
            );
            return (
              <li key={session.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <Link to={`/performance/${exercise.id}`} className="font-semibold hover:text-accent">
                    {exercise.name}
                  </Link>
                  <p className="text-xs text-white/40">{formatShortDate(parseDateStr(session.date))}</p>
                </div>
                <span className="text-sm font-bold text-white/80">
                  {bestSet ? formatSet(bestSet, exercise.unit) : `${best}${unitSuffix(exercise.unit)}`}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
