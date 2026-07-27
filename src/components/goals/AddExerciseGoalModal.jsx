import { useEffect, useState } from 'react';
import Modal from '../common/Modal.jsx';
import { addGoal } from '../../services/dataService.js';
import { unitSuffix } from '../../utils/exerciseUtils.js';

const initialState = { exerciseId: '', title: '', description: '', target: '', deadline: '' };

export default function AddExerciseGoalModal({ isOpen, onClose, exercises, onCreated }) {
  const [form, setForm] = useState(initialState);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm({ ...initialState, exerciseId: exercises[0]?.id || '' });
      setError('');
    }
  }, [isOpen, exercises]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const exercise = exercises.find((e) => e.id === form.exerciseId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.exerciseId || !form.title.trim() || !form.target) {
      setError('Exercise, title and target are required.');
      return;
    }
    setSaving(true);
    try {
      const goal = await addGoal({
        type: 'exercise',
        exerciseId: form.exerciseId,
        title: form.title.trim(),
        description: form.description.trim(),
        target: Number(form.target),
        targetUnit: unitSuffix(exercise?.unit),
        deadline: form.deadline || null,
      });
      onCreated?.(goal);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not create this goal.');
    } finally {
      setSaving(false);
    }
  };

  if (exercises.length === 0) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Add Exercise Goal">
        <p className="text-sm text-white/60">Create an exercise in Performance before adding an exercise goal.</p>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Exercise Goal">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="label" htmlFor="eg-exercise">Exercise</label>
          <select id="eg-exercise" className="input" value={form.exerciseId} onChange={set('exerciseId')}>
            {exercises.map((ex) => (
              <option key={ex.id} value={ex.id}>{ex.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="eg-title">Title</label>
          <input
            id="eg-title"
            className="input"
            placeholder="e.g. Bench Press: reach 35kg × 5 reps"
            value={form.title}
            onChange={set('title')}
          />
        </div>
        <div>
          <label className="label" htmlFor="eg-desc">Description (optional)</label>
          <textarea id="eg-desc" className="input min-h-[60px]" value={form.description} onChange={set('description')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="eg-target">Target ({unitSuffix(exercise?.unit)})</label>
            <input id="eg-target" type="number" step="any" className="input" value={form.target} onChange={set('target')} />
          </div>
          <div>
            <label className="label" htmlFor="eg-deadline">Deadline</label>
            <input id="eg-deadline" type="date" className="input" value={form.deadline} onChange={set('deadline')} />
          </div>
        </div>
        {error && <p className="text-sm font-medium text-red-400">{error}</p>}
        <div className="flex justify-end gap-3 pt-1">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Adding…' : 'Add Goal'}</button>
        </div>
      </form>
    </Modal>
  );
}
