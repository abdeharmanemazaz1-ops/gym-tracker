import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSupabaseTable } from '../hooks/useAppData.js';
import { useKeyPress } from '../hooks/useKeyPress.js';
import { deleteExercise, deleteSession, getExercises, getSessions, updateExercise } from '../services/dataService.js';
import { CategoryBadge } from '../components/common/Badge.jsx';
import ProgressionChart from '../components/performance/ProgressionChart.jsx';
import SessionHistoryTable from '../components/performance/SessionHistoryTable.jsx';
import SessionFormModal from '../components/common/SessionFormModal.jsx';
import ConfirmModal from '../components/common/ConfirmModal.jsx';
import { findPR, formatSet, sessionBestValue } from '../utils/exerciseUtils.js';

export default function ExerciseDetail() {
  const { exerciseId } = useParams();
  const navigate = useNavigate();
  const { data: exercises, loading } = useSupabaseTable('exercises', getExercises);
  const { data: sessions } = useSupabaseTable('sessions', getSessions);
  const [logOpen, setLogOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [pendingDeleteSessionId, setPendingDeleteSessionId] = useState(null);
  const [confirmDeleteExercise, setConfirmDeleteExercise] = useState(false);

  const exercise = exercises.find((e) => e.id === exerciseId);
  const exerciseSessions = sessions.filter((s) => s.exerciseId === exerciseId);

  useKeyPress('n', () => setLogOpen(true), []);

  if (loading) {
    return <div className="card text-center text-white/40">Loading…</div>;
  }

  if (!exercise) {
    return (
      <div className="space-y-4">
        <Link to="/performance" className="text-sm font-semibold text-accent hover:underline">← Back to Performance</Link>
        <div className="card text-white/60">Exercise not found. It may have been deleted.</div>
      </div>
    );
  }

  const pr = findPR(exerciseSessions, exercise.unit);
  const prValue = pr ? sessionBestValue(pr, exercise.unit) : null;
  const prSet = pr?.sets?.find((s) => sessionBestValue({ sets: [s] }, exercise.unit) === prValue);

  const saveName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed) updateExercise(exercise.id, { name: trimmed }).catch(() => {});
    setEditingName(false);
  };

  const handleDeleteExercise = () => {
    deleteExercise(exercise.id).then(() => navigate('/performance'));
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('/performance')}
        className="flex items-center gap-1.5 text-sm font-semibold text-white/60 hover:text-accent"
      >
        ← Back to Performance
      </button>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          {editingName ? (
            <input
              autoFocus
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={saveName}
              onKeyDown={(e) => e.key === 'Enter' && saveName()}
              className="input max-w-sm text-2xl font-extrabold md:text-3xl"
            />
          ) : (
            <h1
              className="cursor-pointer text-2xl font-extrabold hover:text-accent md:text-3xl"
              onClick={() => {
                setNameDraft(exercise.name);
                setEditingName(true);
              }}
              title="Click to rename"
            >
              {exercise.name}
            </h1>
          )}
          <div className="mt-2"><CategoryBadge category={exercise.category} /></div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setLogOpen(true)} className="btn-primary">
            + Log Session
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteExercise(true)}
            className="rounded-lg p-2.5 text-white/30 hover:bg-white/5 hover:text-red-400"
            aria-label="Delete exercise"
          >
            ✕
          </button>
        </div>
      </div>

      {pr && prSet && (
        <div className="card flex items-center gap-3 border-gold/40 bg-gold/10">
          <span className="text-3xl">🏆</span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-gold">Personal Record</p>
            <p className="text-lg font-extrabold">{formatSet(prSet, exercise.unit)}</p>
          </div>
        </div>
      )}

      <div className="card">
        <h3 className="mb-4 text-lg font-bold">Progression</h3>
        <ProgressionChart sessions={exerciseSessions} unit={exercise.unit} prSessionId={pr?.id} />
      </div>

      <div className="card">
        <h3 className="mb-4 text-lg font-bold">Session History</h3>
        <SessionHistoryTable
          sessions={exerciseSessions}
          unit={exercise.unit}
          prSessionId={pr?.id}
          onDelete={setPendingDeleteSessionId}
        />
      </div>

      <SessionFormModal
        isOpen={logOpen}
        onClose={() => setLogOpen(false)}
        exercises={exercises}
        sessions={sessions}
        exerciseId={exercise.id}
      />

      <ConfirmModal
        isOpen={!!pendingDeleteSessionId}
        onClose={() => setPendingDeleteSessionId(null)}
        onConfirm={() => deleteSession(pendingDeleteSessionId).catch(() => {})}
        title="Delete this session?"
        message="This removes the session from your history and progression chart. This cannot be undone."
      />

      <ConfirmModal
        isOpen={confirmDeleteExercise}
        onClose={() => setConfirmDeleteExercise(false)}
        onConfirm={handleDeleteExercise}
        title={`Delete ${exercise.name}?`}
        message="This permanently deletes the exercise and every session logged for it. This cannot be undone."
      />
    </div>
  );
}
