import { Link } from 'react-router-dom';
import { CategoryBadge, TrendArrow } from '../common/Badge.jsx';
import { computeTrend, formatSetsSummary, sortedByDate } from '../../utils/exerciseUtils.js';
import { formatShortDate, parseDateStr } from '../../utils/dateUtils.js';

export default function ExerciseCard({ exercise, sessions }) {
  const sorted = sortedByDate(sessions);
  const last = sorted[sorted.length - 1];
  const trend = computeTrend(sessions, exercise.unit);

  return (
    <Link
      to={`/performance/${exercise.id}`}
      className="card card-hover flex flex-col gap-3 hover:-translate-y-0.5"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-lg font-bold">{exercise.name}</h3>
        <CategoryBadge category={exercise.category} />
      </div>
      {last ? (
        <div className="flex items-center justify-between text-sm">
          <div className="text-white/50">
            <p>{formatShortDate(parseDateStr(last.date))}</p>
            <p className="font-semibold text-white/80">{formatSetsSummary(last.sets, exercise.unit)}</p>
          </div>
          <TrendArrow trend={trend} />
        </div>
      ) : (
        <p className="text-sm text-white/40">No sessions logged yet</p>
      )}
    </Link>
  );
}
