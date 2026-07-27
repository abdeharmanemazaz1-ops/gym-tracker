import { useState } from 'react';
import { deleteSavedMeal } from '../../services/dataService.js';
import { deleteMealPhoto } from '../../services/storageService.js';
import { useSignedUrl } from '../../hooks/useSignedUrl.js';
import ConfirmModal from '../common/ConfirmModal.jsx';
import EmptyState from '../common/EmptyState.jsx';

function SavedMealCard({ meal, onUseMeal, onDeleteRequest }) {
  const photoUrl = useSignedUrl(meal.photoPath);

  return (
    <div className="card overflow-hidden !p-0">
      {photoUrl && <img src={photoUrl} alt={meal.dishName} className="h-36 w-full object-cover" />}
      <div className="space-y-2 p-4">
        <p className="font-bold">{meal.dishName}</p>
        <p className="text-sm font-semibold text-accent">
          {Math.round(meal.aiAnalysis?.totalCalories || 0)} kcal
          {meal.estimatedWeight ? ` · ~${meal.estimatedWeight}g` : ''}
        </p>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={() => onUseMeal(meal)} className="btn-secondary flex-1 !py-1.5 text-sm">
            Use this meal
          </button>
          <button
            type="button"
            onClick={() => onDeleteRequest(meal)}
            className="rounded-lg p-2 text-white/30 hover:bg-white/5 hover:text-red-400"
            aria-label="Delete saved meal"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MyMealsLibrary({ savedMeals, onUseMeal }) {
  const [pendingDelete, setPendingDelete] = useState(null);

  if (savedMeals.length === 0) {
    return (
      <EmptyState
        icon="🍽️"
        title="Your meal library is empty"
        message="Next time you log a meal, toggle 'Save to My Meals library' to re-log it in two taps next time."
      />
    );
  }

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    await deleteSavedMeal(pendingDelete.id).catch(() => {});
    deleteMealPhoto(pendingDelete.photoPath).catch(() => {});
  };

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {savedMeals.map((meal) => (
          <SavedMealCard key={meal.id} meal={meal} onUseMeal={onUseMeal} onDeleteRequest={setPendingDelete} />
        ))}
      </div>

      <ConfirmModal
        isOpen={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        title="Remove saved meal?"
        message="This removes it from your meal library. It won't affect meals already logged in your history."
      />
    </>
  );
}
