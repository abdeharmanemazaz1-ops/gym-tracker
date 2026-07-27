import { useNavigate } from 'react-router-dom';

export default function HeroCard({ dayPlan, exercises }) {
  const navigate = useNavigate();

  if (!dayPlan) {
    return (
      <div className="card border-white/10">
        <p className="text-sm font-semibold text-white/40">Today</p>
        <h3 className="mt-1 text-xl font-extrabold">Nothing planned yet</h3>
        <p className="mt-1 text-sm text-white/50">Set up your weekly plan to see today's workout here.</p>
        <button type="button" onClick={() => navigate('/planning')} className="btn-secondary mt-4">
          Go to Planning
        </button>
      </div>
    );
  }

  if (dayPlan.rest) {
    return (
      <div className="card border-white/10 bg-gradient-to-br from-surface to-surface2">
        <p className="text-sm font-semibold text-accent">Today</p>
        <h3 className="mt-1 text-2xl font-extrabold">Rest Day 😴</h3>
        <p className="mt-1 text-sm text-white/50">Recover well — you'll be back at it tomorrow.</p>
      </div>
    );
  }

  const dayExercises = (dayPlan.exercises || [])
    .map((id) => exercises.find((e) => e.id === id))
    .filter(Boolean);

  return (
    <div className="card border-white/10 bg-gradient-to-br from-surface to-surface2">
      <p className="text-sm font-semibold text-accent">Today's Workout</p>
      <h3 className="mt-1 text-2xl font-extrabold">{dayPlan.label || 'Training Session'}</h3>
      {dayExercises.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {dayExercises.map((ex) => (
            <li key={ex.id} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm font-medium">
              {ex.name}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-white/50">No exercises assigned yet.</p>
      )}
      <button
        type="button"
        onClick={() => navigate('/performance', { state: { todayExerciseIds: dayExercises.map((e) => e.id) } })}
        className="btn-primary mt-5"
        disabled={dayExercises.length === 0}
      >
        Start Session
      </button>
    </div>
  );
}
