import { DAY_SHORT } from '../../utils/dateUtils.js';

export default function DayCard({ dayKey, date, day, exercises, status, isToday, onEdit, onStart }) {
  const dayExercises = (day?.exercises || []).map((id) => exercises.find((e) => e.id === id)).filter(Boolean);
  const hasWorkout = !day?.rest && (day?.label || dayExercises.length > 0);

  return (
    <div
      className={`card flex flex-col gap-3 ${
        isToday ? 'border-accent/60 shadow-lg shadow-accent/10 ring-1 ring-accent/30' : 'border-white/10'
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-white/40">{DAY_SHORT[dayKey]}</p>
          {date && <p className="text-sm font-semibold text-white/70">{date}</p>}
        </div>
        {status === 'done' && <span className="text-lg" title="Session logged">✅</span>}
        {status === 'skipped' && <span className="text-lg" title="Skipped">❌</span>}
      </div>

      {day?.rest ? (
        <div className="flex flex-1 items-center justify-center rounded-xl bg-white/5 py-4 text-sm font-semibold text-white/40">
          Rest Day
        </div>
      ) : (
        <div className="flex-1">
          <p className={hasWorkout ? 'text-xl font-extrabold leading-tight text-accent' : 'text-sm font-semibold text-white/30'}>
            {day?.label || 'No workout set'}
          </p>
          {dayExercises.length > 0 ? (
            <ul className="mt-2 space-y-1">
              {dayExercises.map((ex) => (
                <li key={ex.id} className="text-sm text-white/60">• {ex.name}</li>
              ))}
            </ul>
          ) : (
            hasWorkout && <p className="mt-2 text-sm text-white/30">No exercises</p>
          )}
          {day?.notes && <p className="mt-2 text-xs italic text-white/40">"{day.notes}"</p>}
        </div>
      )}

      <div className="mt-auto flex gap-2">
        <button type="button" onClick={onEdit} className="btn-ghost flex-1 justify-center !py-1.5 text-sm">
          Edit
        </button>
        {!day?.rest && dayExercises.length > 0 && (
          <button type="button" onClick={onStart} className="btn-secondary flex-1 justify-center !py-1.5 text-sm">
            ▶ Start
          </button>
        )}
      </div>
    </div>
  );
}
