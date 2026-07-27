import { useState } from 'react';
import { deleteMealLog } from '../../services/dataService.js';
import { deleteMealPhoto } from '../../services/storageService.js';
import { useSignedUrl } from '../../hooks/useSignedUrl.js';
import ConfirmModal from '../common/ConfirmModal.jsx';
import EmptyState from '../common/EmptyState.jsx';

function MealRow({ meal, onDeleteRequest }) {
  const photoUrl = useSignedUrl(meal.photoPath);
  const a = meal.aiAnalysis || {};
  const title = meal.dishName || (a.items?.length > 0 ? a.items.map((i) => i.name).join(', ') : 'Not analyzed');

  return (
    <div className="card flex gap-4">
      {photoUrl && (
        <img src={photoUrl} alt={title} className="h-20 w-20 shrink-0 rounded-xl object-cover" />
      )}
      <div className="flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-semibold">
              {title}
              {meal.estimatedWeight ? (
                <span className="ml-2 text-xs font-normal text-white/40">~{meal.estimatedWeight}g</span>
              ) : null}
            </p>
            {meal.manualNotes && <p className="mt-1 text-sm text-white/50">{meal.manualNotes}</p>}
          </div>
          <button
            type="button"
            onClick={() => onDeleteRequest(meal)}
            className="shrink-0 rounded-lg p-1.5 text-white/30 hover:bg-white/5 hover:text-red-400"
            aria-label="Delete meal"
          >
            ✕
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-3 text-sm text-white/60">
          <span className="font-bold text-accent">{Math.round(a.totalCalories || 0)} kcal</span>
          <span>P {Math.round(a.totalProtein || 0)}g</span>
          <span>C {Math.round(a.totalCarbs || 0)}g</span>
          <span>F {Math.round(a.totalFat || 0)}g</span>
        </div>
      </div>
    </div>
  );
}

export default function DailyLog({ meals, onLogMeal }) {
  const [pendingDelete, setPendingDelete] = useState(null);

  if (meals.length === 0) {
    return (
      <EmptyState
        icon="🍽️"
        title="No meals logged for this day"
        message="Snap a photo of what you eat and let Claude estimate the calories and macros for you."
        actionLabel={onLogMeal ? '+ Log Meal' : undefined}
        onAction={onLogMeal}
      />
    );
  }

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    await deleteMealLog(pendingDelete.id).catch(() => {});
    deleteMealPhoto(pendingDelete.photoPath).catch(() => {});
  };

  return (
    <>
      <div className="space-y-3">
        {meals.map((meal) => (
          <MealRow key={meal.id} meal={meal} onDeleteRequest={setPendingDelete} />
        ))}
      </div>

      <ConfirmModal
        isOpen={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        title="Delete this meal?"
        message="This removes it from your calorie log for this day. This cannot be undone."
      />
    </>
  );
}
