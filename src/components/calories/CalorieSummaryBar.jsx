import ProgressBar from '../common/ProgressBar.jsx';

export default function CalorieSummaryBar({ meals, dailyGoal, proteinGoal, carbsGoal, fatGoal }) {
  const totals = meals.reduce(
    (acc, m) => {
      const a = m.aiAnalysis || {};
      acc.calories += a.totalCalories || 0;
      acc.protein += a.totalProtein || 0;
      acc.carbs += a.totalCarbs || 0;
      acc.fat += a.totalFat || 0;
      return acc;
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return (
    <div className="card space-y-4">
      <ProgressBar
        label="Calories"
        current={Math.round(totals.calories)}
        target={dailyGoal || 2000}
        unit=" kcal"
        sublabel={`${Math.round(totals.calories)} / ${dailyGoal || 2000} kcal`}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <ProgressBar
          size="sm"
          label="Protein"
          current={Math.round(totals.protein)}
          target={proteinGoal || 150}
          unit="g"
          sublabel={`${Math.round(totals.protein)}g / ${proteinGoal || 150}g`}
        />
        <ProgressBar
          size="sm"
          label="Carbs"
          current={Math.round(totals.carbs)}
          target={carbsGoal || 250}
          unit="g"
          sublabel={`${Math.round(totals.carbs)}g / ${carbsGoal || 250}g`}
        />
        <ProgressBar
          size="sm"
          label="Fat"
          current={Math.round(totals.fat)}
          target={fatGoal || 70}
          unit="g"
          sublabel={`${Math.round(totals.fat)}g / ${fatGoal || 70}g`}
        />
      </div>
    </div>
  );
}
