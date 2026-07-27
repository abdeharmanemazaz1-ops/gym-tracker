import { useState } from 'react';
import CircularProgress from '../common/CircularProgress.jsx';
import ConfirmModal from '../common/ConfirmModal.jsx';
import EmptyState from '../common/EmptyState.jsx';
import { deleteGoal, updateGoal } from '../../services/dataService.js';
import { computeGoalProgress } from '../../utils/goalUtils.js';
import { formatDisplayDate, parseDateStr } from '../../utils/dateUtils.js';

function ExerciseGoalCard({ goal, exercises, sessions, onDeleteRequest }) {
  const exercise = exercises.find((e) => e.id === goal.exerciseId);
  const { current, target, percent, daysRemaining } = computeGoalProgress(goal, { exercises, sessions });

  return (
    <div className="card flex items-center gap-4">
      <CircularProgress current={current} target={target} size={84} stroke={8}>
        <span className="text-base font-extrabold">{percent}%</span>
        <span className="text-[10px] text-white/40">{current}/{target}</span>
      </CircularProgress>
      <div className="flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-accent">{exercise?.name || 'Deleted exercise'}</p>
            <h3 className="font-bold">{goal.title}</h3>
          </div>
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
        {goal.deadline && (
          <p className="mt-1 text-xs text-white/40">
            {daysRemaining >= 0 ? `${daysRemaining} days remaining` : 'Overdue'} · {formatDisplayDate(parseDateStr(goal.deadline))}
          </p>
        )}
        {!goal.completed && (
          <button
            type="button"
            onClick={() => updateGoal(goal.id, { completed: true }).catch(() => {})}
            className="mt-2 text-xs font-semibold text-green-400 hover:underline"
          >
            Mark as complete
          </button>
        )}
      </div>
    </div>
  );
}

export default function ExerciseGoals({ goals, exercises, sessions, onAdd }) {
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  if (goals.length === 0) {
    return (
      <EmptyState
        icon="🏋️"
        title="No exercise goals yet"
        message="Tie a goal to one of your exercises — like reaching a target weight or rep count by a date."
        actionLabel={onAdd ? '+ Add Exercise Goal' : undefined}
        onAction={onAdd}
      />
    );
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {goals.map((goal) => (
          <ExerciseGoalCard
            key={goal.id}
            goal={goal}
            exercises={exercises}
            sessions={sessions}
            onDeleteRequest={setPendingDeleteId}
          />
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
