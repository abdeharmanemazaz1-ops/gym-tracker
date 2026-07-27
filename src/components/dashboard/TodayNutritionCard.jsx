import { Link } from 'react-router-dom';
import ProgressBar from '../common/ProgressBar.jsx';
import { todayStr } from '../../utils/dateUtils.js';

export default function TodayNutritionCard({ calorieLog, dailyGoal }) {
  const todayMeals = calorieLog.filter((m) => m.date === todayStr());
  const totals = todayMeals.reduce(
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
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-lg font-bold">Today's Nutrition</h3>
        <Link to="/calories" className="text-sm font-semibold text-accent hover:underline">Log meal</Link>
      </div>
      <ProgressBar
        current={Math.round(totals.calories)}
        target={dailyGoal || 2000}
        size="sm"
        sublabel={`${Math.round(totals.calories)} / ${dailyGoal || 2000} kcal`}
      />
      <div className="mt-3 flex gap-4 text-xs text-white/50">
        <span>P {Math.round(totals.protein)}g</span>
        <span>C {Math.round(totals.carbs)}g</span>
        <span>F {Math.round(totals.fat)}g</span>
      </div>
    </div>
  );
}
