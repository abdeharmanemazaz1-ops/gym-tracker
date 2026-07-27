import { useEffect, useState } from 'react';
import Modal from '../common/Modal.jsx';
import { DAY_LABELS } from '../../utils/dateUtils.js';

export default function DayEditorModal({ isOpen, onClose, dayKey, value, exercises, onSave }) {
  const [label, setLabel] = useState('');
  const [rest, setRest] = useState(false);
  const [selected, setSelected] = useState([]);
  const [notes, setNotes] = useState('');
  const [applyToFuture, setApplyToFuture] = useState(false);
  const [addId, setAddId] = useState('');

  useEffect(() => {
    if (isOpen) {
      setLabel(value?.label || '');
      setRest(!!value?.rest);
      setSelected(value?.exercises || []);
      setNotes(value?.notes || '');
      setApplyToFuture(false);
      setAddId('');
    }
  }, [isOpen, value]);

  const availableToAdd = exercises.filter((e) => !selected.includes(e.id));

  const addExercise = () => {
    if (!addId) return;
    setSelected((prev) => [...prev, addId]);
    setAddId('');
  };

  const removeExercise = (id) => setSelected((prev) => prev.filter((x) => x !== id));

  const handleSave = () => {
    onSave({ label: label.trim(), rest, exercises: rest ? [] : selected, notes: notes.trim() }, applyToFuture);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={dayKey ? DAY_LABELS[dayKey] : 'Edit Day'}>
      <div className="space-y-5">
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={rest}
            onChange={(e) => setRest(e.target.checked)}
            className="h-5 w-5 rounded accent-accent"
          />
          <span className="font-semibold">Rest Day</span>
        </label>

        {!rest && (
          <>
            <div>
              <label className="label" htmlFor="day-label">Workout label</label>
              <input
                id="day-label"
                className="input"
                placeholder="e.g. Chest & Biceps"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>

            <div>
              <span className="label">Exercises</span>
              {selected.length > 0 && (
                <ul className="mb-3 space-y-2">
                  {selected.map((id) => {
                    const ex = exercises.find((e) => e.id === id);
                    if (!ex) return null;
                    return (
                      <li key={id} className="flex items-center justify-between rounded-lg bg-surface2 px-3 py-2">
                        <span className="font-medium">{ex.name}</span>
                        <button
                          type="button"
                          onClick={() => removeExercise(id)}
                          className="text-white/40 hover:text-red-400"
                          aria-label={`Remove ${ex.name}`}
                        >
                          ✕
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {availableToAdd.length > 0 ? (
                <div className="flex gap-2">
                  <select value={addId} onChange={(e) => setAddId(e.target.value)} className="input">
                    <option value="">Select exercise…</option>
                    {availableToAdd.map((e) => (
                      <option key={e.id} value={e.id}>{e.name}</option>
                    ))}
                  </select>
                  <button type="button" onClick={addExercise} className="btn-secondary shrink-0">Add</button>
                </div>
              ) : (
                exercises.length === 0 && (
                  <p className="text-sm text-white/40">Create exercises in Performance first.</p>
                )
              )}
            </div>

            <div>
              <label className="label" htmlFor="day-notes">Notes (optional)</label>
              <textarea
                id="day-notes"
                className="input min-h-[60px]"
                placeholder="e.g. Focus on form, go heavy today…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </>
        )}

        <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-surface2 px-4 py-3">
          <input
            type="checkbox"
            checked={applyToFuture}
            onChange={(e) => setApplyToFuture(e.target.checked)}
            className="mt-0.5 h-5 w-5 rounded accent-accent"
          />
          <span className="text-sm">
            <span className="font-semibold">Apply to all future {dayKey ? DAY_LABELS[dayKey] : 'days'}s</span>
            <br />
            <span className="text-white/40">
              {applyToFuture
                ? 'This becomes your default plan for this weekday going forward.'
                : 'Only changes this specific week — your regular plan stays as is.'}
            </span>
          </span>
        </label>

        <div className="flex justify-end gap-3 pt-1">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="button" onClick={handleSave} className="btn-primary">Save</button>
        </div>
      </div>
    </Modal>
  );
}
