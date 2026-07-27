import { useState } from 'react';
import { useSupabaseTable } from '../hooks/useAppData.js';
import { getExercises, getGoals, getSessions } from '../services/dataService.js';
import GeneralGoals from '../components/goals/GeneralGoals.jsx';
import ExerciseGoals from '../components/goals/ExerciseGoals.jsx';
import AddGeneralGoalModal from '../components/goals/AddGeneralGoalModal.jsx';
import AddExerciseGoalModal from '../components/goals/AddExerciseGoalModal.jsx';

export default function Goals() {
  const { data: goals, loading } = useSupabaseTable('goals', getGoals);
  const { data: exercises } = useSupabaseTable('exercises', getExercises);
  const { data: sessions } = useSupabaseTable('sessions', getSessions);
  const [generalModalOpen, setGeneralModalOpen] = useState(false);
  const [exerciseModalOpen, setExerciseModalOpen] = useState(false);

  const generalGoals = goals.filter((g) => g.type === 'general');
  const exerciseGoals = goals.filter((g) => g.type === 'exercise');

  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-extrabold md:text-3xl">Goals</h1>

      {loading ? (
        <div className="card text-center text-white/40">Loading…</div>
      ) : (
        <>
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-white/80">General Goals</h2>
              {generalGoals.length > 0 && (
                <button type="button" onClick={() => setGeneralModalOpen(true)} className="btn-secondary">
                  + Add General Goal
                </button>
              )}
            </div>
            <GeneralGoals goals={generalGoals} onAdd={() => setGeneralModalOpen(true)} />
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-white/80">Exercise Goals</h2>
              {exerciseGoals.length > 0 && (
                <button type="button" onClick={() => setExerciseModalOpen(true)} className="btn-secondary">
                  + Add Exercise Goal
                </button>
              )}
            </div>
            <ExerciseGoals
              goals={exerciseGoals}
              exercises={exercises}
              sessions={sessions}
              onAdd={() => setExerciseModalOpen(true)}
            />
          </section>
        </>
      )}

      <AddGeneralGoalModal isOpen={generalModalOpen} onClose={() => setGeneralModalOpen(false)} />
      <AddExerciseGoalModal isOpen={exerciseModalOpen} onClose={() => setExerciseModalOpen(false)} exercises={exercises} />
    </div>
  );
}
