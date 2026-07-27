import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSupabaseTable } from '../hooks/useAppData.js';
import { useKeyPress } from '../hooks/useKeyPress.js';
import { getExercises, getSessions } from '../services/dataService.js';
import { CATEGORIES } from '../utils/exerciseUtils.js';
import ExerciseCard from '../components/performance/ExerciseCard.jsx';
import NewExerciseModal from '../components/performance/NewExerciseModal.jsx';
import SessionFormModal from '../components/common/SessionFormModal.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export default function Performance() {
  const { data: exercises, loading: exercisesLoading } = useSupabaseTable('exercises', getExercises);
  const { data: sessions } = useSupabaseTable('sessions', getSessions);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [newExerciseOpen, setNewExerciseOpen] = useState(false);
  const [logExerciseId, setLogExerciseId] = useState(null);
  const location = useLocation();

  const todayExerciseIds = location.state?.todayExerciseIds || [];
  const todayExercises = todayExerciseIds.map((id) => exercises.find((e) => e.id === id)).filter(Boolean);

  useKeyPress('n', () => setNewExerciseOpen(true), []);

  const filtered = useMemo(() => {
    return exercises.filter((e) => {
      const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = category === 'All' || e.category === category;
      return matchesSearch && matchesCategory;
    });
  }, [exercises, search, category]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold md:text-3xl">Performance</h1>
        <button type="button" onClick={() => setNewExerciseOpen(true)} className="btn-primary">
          + New Exercise
        </button>
      </div>

      {todayExercises.length > 0 && (
        <div className="card border-accent/30 bg-accent/5">
          <p className="mb-3 text-sm font-bold text-accent">
            {location.state?.dayLabel || "Today's Workout"} — log as you go
          </p>
          <div className="flex flex-wrap gap-2">
            {todayExercises.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => setLogExerciseId(ex.id)}
                className="btn-secondary !py-2"
              >
                Log {ex.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search exercises…"
          className="input sm:max-w-xs"
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input sm:max-w-[180px]">
          <option value="All">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {exercisesLoading ? (
        <div className="card text-center text-white/40">Loading…</div>
      ) : filtered.length === 0 ? (
        exercises.length === 0 ? (
          <EmptyState
            icon="💪"
            title="No exercises yet"
            message="Create your first exercise to start logging sessions and tracking progress over time."
            actionLabel="+ New Exercise"
            onAction={() => setNewExerciseOpen(true)}
          />
        ) : (
          <div className="card text-center text-white/50">No exercises match your search.</div>
        )
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((exercise) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              sessions={sessions.filter((s) => s.exerciseId === exercise.id)}
            />
          ))}
        </div>
      )}

      <NewExerciseModal isOpen={newExerciseOpen} onClose={() => setNewExerciseOpen(false)} />
      <SessionFormModal
        isOpen={!!logExerciseId}
        onClose={() => setLogExerciseId(null)}
        exercises={exercises}
        sessions={sessions}
        exerciseId={logExerciseId}
      />
    </div>
  );
}
