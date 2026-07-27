import { useState } from 'react';
import { useSupabaseTable } from '../hooks/useAppData.js';
import { useSettings } from '../hooks/useSettings.js';
import { useKeyPress } from '../hooks/useKeyPress.js';
import { getCalorieLog, getSavedMeals } from '../services/dataService.js';
import { todayStr } from '../utils/dateUtils.js';
import CalorieSummaryBar from '../components/calories/CalorieSummaryBar.jsx';
import DailyLog from '../components/calories/DailyLog.jsx';
import AddMealModal from '../components/calories/AddMealModal.jsx';
import MyMealsLibrary from '../components/calories/MyMealsLibrary.jsx';

export default function Calories() {
  const { data: calorieLog } = useSupabaseTable('calorie_log', getCalorieLog);
  const { data: savedMeals } = useSupabaseTable('saved_meals', getSavedMeals);
  const { settings } = useSettings();
  const [date, setDate] = useState(todayStr());
  const [modalOpen, setModalOpen] = useState(false);
  const [prefill, setPrefill] = useState(null);
  const [tab, setTab] = useState('log'); // 'log' | 'library'

  const mealsForDay = calorieLog.filter((m) => m.date === date);

  const openLogMeal = () => {
    setPrefill(null);
    setModalOpen(true);
  };

  const useSavedMeal = (meal) => {
    setPrefill(meal);
    setTab('log');
    setModalOpen(true);
  };

  useKeyPress('n', () => setModalOpen(true), []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold md:text-3xl">Calories</h1>
        <button type="button" onClick={openLogMeal} className="btn-primary">
          + Log Meal
        </button>
      </div>

      <div className="flex gap-2 border-b border-white/10">
        <button
          type="button"
          onClick={() => setTab('log')}
          className={`px-4 py-2 text-sm font-semibold ${tab === 'log' ? 'border-b-2 border-accent text-accent' : 'text-white/50 hover:text-white'}`}
        >
          Daily Log
        </button>
        <button
          type="button"
          onClick={() => setTab('library')}
          className={`px-4 py-2 text-sm font-semibold ${tab === 'library' ? 'border-b-2 border-accent text-accent' : 'text-white/50 hover:text-white'}`}
        >
          My Meals
        </button>
      </div>

      {tab === 'log' ? (
        <>
          <input
            type="date"
            value={date}
            max={todayStr()}
            onChange={(e) => setDate(e.target.value)}
            className="input max-w-[200px]"
          />

          <CalorieSummaryBar
            meals={mealsForDay}
            dailyGoal={settings.dailyCalorieGoal}
            proteinGoal={settings.dailyProteinGoal}
            carbsGoal={settings.dailyCarbsGoal}
            fatGoal={settings.dailyFatGoal}
          />

          <DailyLog meals={mealsForDay} onLogMeal={openLogMeal} />
        </>
      ) : (
        <MyMealsLibrary savedMeals={savedMeals} onUseMeal={useSavedMeal} />
      )}

      <AddMealModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        date={date}
        prefill={prefill}
      />
    </div>
  );
}
