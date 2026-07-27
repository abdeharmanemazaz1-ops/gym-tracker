import { useState } from 'react';
import ProgressBar from '../common/ProgressBar.jsx';
import ConfirmModal from '../common/ConfirmModal.jsx';
import EmptyState from '../common/EmptyState.jsx';
import { deleteGoal, updateGoal } from '../../services/dataService.js';
import { computeGoalProgress } from '../../utils/goalUtils.js';
import { parseDateStr, formatDisplayDate } from '../../utils/dateUtils.js';

function GeneralGoalCard({ goal, onDeleteRequest }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(goal.current);
  const { current, target, percent, daysRemaining } = computeGoalProgress(goal, {});

  const save = () => {
    updateGoal(goal.id, { current: Number(draft) || 0 }).catch(() => {});
    setEditing(false);
  };

  return (
    <div className="card">
      <div className="mb-2 flex items-start justify-between gap-2">
        <h3 className="text-lg font-bold">{goal.title}</h3>
        <div className="flex items-center gap-1">
          {goal.completed && (
            <span className="rounded-full bg-green-500/15 px-2 py-0.5 text-xs font-bold text-green-400">✓ Done</span>
          )}
          <button
            type="button"
            onClick={() => onDeleteRequest(goal.id)}
            className="rounded-lg p-1.5 text-white/30 hover:bg-white/5 hover:text-red-400"
            aria-label="Delete goal"
          >
            ✕
          </button>
        </div>
      </div>
      {goal.description && <p className="mb-3 text-sm text-white/50">{goal.description}</p>}

      <ProgressBar current={current} target={target} unit={goal.targetUnit ? ` ${goal.targetUnit}` : ''} sublabel={`${percent}%`} />

      <div className="mt-3 flex items-center justify-between gap-2 text-sm">
        {editing ? (
          <div className="flex items-center gap-2">
            <input
              autoFocus
              type="number"
              step="any"
              className="input !w-24 !py-1.5"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && save()}
            />
            <button type="button" onClick={save} className="btn-secondary !px-3 !py-1.5 text-sm">Save</button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraft(goal.current);
              setEditing(true);
            }}
            className="font-semibold text-accent hover:underline"
          >
            Update progress
          </button>
        )}
        {goal.deadline && (
          <span className="text-white/40">
            {daysRemaining >= 0 ? `${daysRemaining}d left` : 'Overdue'} · {formatDisplayDate(parseDateStr(goal.deadline))}
          </span>
        )}
      </div>

      {!goal.completed && (
        <button
          type="button"
          onClick={() => updateGoal(goal.id, { completed: true }).catch(() => {})}
          className="btn-ghost mt-3 w-full justify-center !py-1.5 text-sm text-green-400 hover:bg-green-500/10"
        >
          Mark as complete
        </button>
      )}
    </div>
  );
}

export default function GeneralGoals({ goals, onAdd }) {
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  if (goals.length === 0) {
    return (
      <EmptyState
        icon="🎯"
        title="No general goals yet"
        message="Set a target for weight, calories, sleep, or anything else you want to track over time."
        actionLabel={onAdd ? '+ Add General Goal' : undefined}
        onAction={onAdd}
      />
    );
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {goals.map((goal) => (
          <GeneralGoalCard key={goal.id} goal={goal} onDeleteRequest={setPendingDeleteId} />
        ))}
      </div>
      <ConfirmModal
        isOpen={!!pendingDeleteId}
        onClose={() => setPendingDeleteId(null)}
        onConfirm={() => deleteGoal(pendingDeleteId).catch(() => {})}
        title="Delete this goal?"
        message="This permanently removes the goal and its progress history."
      />
    </>
  );
}
