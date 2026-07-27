import { useEffect, useState } from 'react';
import Modal from '../common/Modal.jsx';
import { addGoal } from '../../services/dataService.js';

const initialState = {
  title: '',
  description: '',
  target: '',
  targetUnit: '',
  current: '',
  deadline: '',
};

export default function AddGeneralGoalModal({ isOpen, onClose, onCreated }) {
  const [form, setForm] = useState(initialState);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(initialState);
      setError('');
    }
  }, [isOpen]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.target) {
      setError('Title and target are required.');
      return;
    }
    setSaving(true);
    try {
      const goal = await addGoal({
        type: 'general',
        title: form.title.trim(),
        description: form.description.trim(),
        target: Number(form.target),
        targetUnit: form.targetUnit.trim(),
        current: form.current ? Number(form.current) : 0,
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

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add General Goal">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="label" htmlFor="goal-title">Title</label>
          <input id="goal-title" className="input" placeholder="e.g. Lose 5kg" value={form.title} onChange={set('title')} />
        </div>
        <div>
          <label className="label" htmlFor="goal-desc">Description (optional)</label>
          <textarea id="goal-desc" className="input min-h-[60px]" value={form.description} onChange={set('description')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="goal-current">Current value</label>
            <input id="goal-current" type="number" step="any" className="input" value={form.current} onChange={set('current')} />
          </div>
          <div>
            <label className="label" htmlFor="goal-target">Target value</label>
            <input id="goal-target" type="number" step="any" className="input" value={form.target} onChange={set('target')} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="goal-unit">Unit</label>
            <input id="goal-unit" className="input" placeholder="kg, cal, hrs…" value={form.targetUnit} onChange={set('targetUnit')} />
          </div>
          <div>
            <label className="label" htmlFor="goal-deadline">Deadline</label>
            <input id="goal-deadline" type="date" className="input" value={form.deadline} onChange={set('deadline')} />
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
