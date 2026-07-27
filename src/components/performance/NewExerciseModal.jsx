import { useEffect, useState } from 'react';
import Modal from '../common/Modal.jsx';
import { addExercise } from '../../services/dataService.js';
import { CATEGORIES, UNITS } from '../../utils/exerciseUtils.js';

const initialState = { name: '', category: CATEGORIES[0], unit: 'kg' };

export default function NewExerciseModal({ isOpen, onClose, onCreated }) {
  const [form, setForm] = useState(initialState);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(initialState);
      setError('');
    }
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Give your exercise a name.');
      return;
    }
    try {
      const exercise = await addExercise({ name: form.name.trim(), category: form.category, unit: form.unit });
      onCreated?.(exercise);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not create this exercise.');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="New Exercise">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="label" htmlFor="ex-name">Name</label>
          <input
            id="ex-name"
            autoFocus
            className="input"
            placeholder="e.g. Bench Press"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
        </div>
        <div>
          <label className="label" htmlFor="ex-category">Category</label>
          <select
            id="ex-category"
            className="input"
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="ex-unit">Unit</label>
          <select
            id="ex-unit"
            className="input"
            value={form.unit}
            onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
          >
            {UNITS.map((u) => (
              <option key={u.value} value={u.value}>{u.label}</option>
            ))}
          </select>
        </div>
        {error && <p className="text-sm font-medium text-red-400">{error}</p>}
        <div className="flex justify-end gap-3 pt-1">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="submit" className="btn-primary">Create Exercise</button>
        </div>
      </form>
    </Modal>
  );
}
