import { useState } from 'react';
import { useSupabaseTable } from '../hooks/useAppData.js';
import { useKeyPress } from '../hooks/useKeyPress.js';
import { getCalorieLog, getExercises, getGoals, getSessions, getWeightLog, updateSettings } from '../services/dataService.js';
import { getGreeting, formatDisplayDate } from '../utils/dateUtils.js';
import { getDayPlan } from '../utils/planningUtils.js';
import { computeStreak } from '../utils/exerciseUtils.js';
import { useSettings } from '../hooks/useSettings.js';
import { usePlanning } from '../hooks/usePlanning.js';
import HeroCard from '../components/dashboard/HeroCard.jsx';
import GoalsSummary from '../components/dashboard/GoalsSummary.jsx';
import ActivityFeed from '../components/dashboard/ActivityFeed.jsx';
import StreakCard from '../components/dashboard/StreakCard.jsx';
import TodayNutritionCard from '../components/dashboard/TodayNutritionCard.jsx';
import BodyWeightCard from '../components/dashboard/BodyWeightCard.jsx';
import FAB from '../components/common/FAB.jsx';
import SessionFormModal from '../components/common/SessionFormModal.jsx';

export default function Dashboard() {
  const { settings } = useSettings();
  const { data: exercises } = useSupabaseTable('exercises', getExercises);
  const { data: sessions } = useSupabaseTable('sessions', getSessions);
  const { data: goals } = useSupabaseTable('goals', getGoals);
  const { data: calorieLog } = useSupabaseTable('calorie_log', getCalorieLog);
  const { data: weightLog } = useSupabaseTable('weight_log', getWeightLog);
  const { planning } = usePlanning();
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(settings.name);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const today = new Date();
  const dayPlan = getDayPlan(planning, today);
  const streak = computeStreak(sessions);

  const saveName = () => {
    const trimmed = nameDraft.trim();
    updateSettings({ name: trimmed || 'Athlete' }).catch(() => {});
    setEditingName(false);
  };

  useKeyPress('n', () => setQuickAddOpen(true), []);

  return (
    <div className="space-y-6">
      <div>
        {editingName ? (
          <input
            autoFocus
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={saveName}
            onKeyDown={(e) => e.key === 'Enter' && saveName()}
            className="input max-w-xs text-2xl font-extrabold md:text-3xl"
          />
        ) : (
          <h1 className="text-2xl font-extrabold md:text-3xl">
            {getGreeting()},{' '}
            <button
              type="button"
              onClick={() => {
                setNameDraft(settings.name);
                setEditingName(true);
              }}
              className="text-accent hover:underline"
              title="Edit name"
            >
              {settings.name}
            </button>
          </h1>
        )}
        <p className="mt-1 text-sm text-white/50">{formatDisplayDate(today, { weekday: 'long' })}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <HeroCard dayPlan={dayPlan} exercises={exercises} />
        </div>
        <StreakCard streak={streak} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <TodayNutritionCard calorieLog={calorieLog} dailyGoal={settings.dailyCalorieGoal} />
        <BodyWeightCard weightLog={weightLog} weightUnit={settings.weightUnit} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <GoalsSummary goals={goals} exercises={exercises} sessions={sessions} />
        <ActivityFeed sessions={sessions} exercises={exercises} />
      </div>

      <FAB onClick={() => setQuickAddOpen(true)} label="Quick-add session" />
      <SessionFormModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        exercises={exercises}
        sessions={sessions}
      />
    </div>
  );
}
