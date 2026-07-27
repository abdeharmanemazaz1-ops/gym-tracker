import { useEffect, useState } from 'react';
import Modal from '../common/Modal.jsx';
import { setLastCheckInWeek, updateGoal } from '../../services/dataService.js';

export default function WeeklyCheckInModal({ isOpen, weekKey, isCatchUp, goals, onDone }) {
  const [checked, setChecked] = useState({});

  useEffect(() => {
    if (isOpen) setChecked({});
  }, [isOpen, weekKey]);

  const activeGoals = goals.filter((g) => !g.completed);

  const toggle = (id) => setChecked((prev) => ({ ...prev, [id]: !prev[id] }));

  const finish = () => {
    activeGoals.forEach((g) => {
      if (checked[g.id]) {
        updateGoal(g.id, { completed: true }).catch(() => {});
      }
    });
    setLastCheckInWeek(weekKey).catch(() => {});
    onDone();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={finish}
      title={isCatchUp ? "You missed Sunday's check-in" : 'Weekly Check-in'}
      maxWidth="max-w-lg"
    >
      <p className="mb-4 text-sm text-white/60">
        {isCatchUp
          ? "Let's catch up — how did last week go?"
          : 'How did you do this week? Check off what you achieved.'}
      </p>

      {activeGoals.length === 0 ? (
        <p className="text-sm text-white/40">No active goals to check in on — add some in Goals anytime.</p>
      ) : (
        <ul className="mb-5 space-y-2">
          {activeGoals.map((g) => (
            <li key={g.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-surface2 px-4 py-3">
                <input
                  type="checkbox"
                  checked={!!checked[g.id]}
                  onChange={() => toggle(g.id)}
                  className="h-5 w-5 rounded accent-accent"
                />
                <span className="flex-1 font-semibold">{g.title}</span>
                <span className={checked[g.id] ? 'text-sm font-bold text-green-400' : 'text-sm text-white/30'}>
                  {checked[g.id] ? 'I achieved this ✓' : 'Keep going'}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}

      <button type="button" onClick={finish} className="btn-primary w-full">Done</button>
      <p className="mt-3 text-center text-xs text-white/30">
        You can always update goal progress manually from the Goals page too.
      </p>
    </Modal>
  );
}
