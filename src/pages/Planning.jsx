import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlanning } from '../hooks/usePlanning.js';
import { useSupabaseTable } from '../hooks/useAppData.js';
import { updatePlanning, getExercises, getSessions } from '../services/dataService.js';
import { DAY_KEYS, addDays, formatWeekRange, getDayKey, getISOWeekKey, getWeekDates, isPast, toDateStr } from '../utils/dateUtils.js';
import { emptyDay } from '../utils/planningUtils.js';
import DayCard from '../components/planning/DayCard.jsx';
import DayEditorModal from '../components/planning/DayEditorModal.jsx';

export default function Planning() {
  const { planning, loading } = usePlanning();
  const { data: exercises } = useSupabaseTable('exercises', getExercises);
  const { data: sessions } = useSupabaseTable('sessions', getSessions);
  const [weekOffset, setWeekOffset] = useState(0);
  const [editingDay, setEditingDay] = useState(null); // dayKey
  const navigate = useNavigate();

  const anchorDate = addDays(new Date(), weekOffset * 7);
  const weekDates = getWeekDates(anchorDate);
  const weekKey = getISOWeekKey(anchorDate);
  const todayKey = getDayKey(new Date());
  const isCurrentWeek = weekOffset === 0;

  const sessionDates = useMemo(() => new Set(sessions.map((s) => s.date)), [sessions]);

  const getEffectiveDay = (dayKey) => {
    return planning.weekOverrides?.[weekKey]?.[dayKey] ?? planning.template?.[dayKey] ?? emptyDay();
  };

  const saveDay = (dayKey, newValue, applyToFuture) => {
    if (applyToFuture) {
      updatePlanning({
        ...planning,
        template: { ...planning.template, [dayKey]: newValue },
        weekOverrides: {
          ...planning.weekOverrides,
          [weekKey]: { ...(planning.weekOverrides?.[weekKey] || {}), [dayKey]: undefined },
        },
      }).catch(() => {});
    } else {
      updatePlanning({
        ...planning,
        weekOverrides: {
          ...planning.weekOverrides,
          [weekKey]: {
            ...(planning.weekOverrides?.[weekKey] || {}),
            [dayKey]: newValue,
          },
        },
      }).catch(() => {});
    }
  };

  const getStatus = (dayKey, date) => {
    const dateStr = toDateStr(date);
    if (!isPast(dateStr)) return null;
    const day = getEffectiveDay(dayKey);
    if (day.rest) return null;
    if (!day.label && (!day.exercises || day.exercises.length === 0)) return null;
    return sessionDates.has(dateStr) ? 'done' : 'skipped';
  };

  const startDay = (dayKey, day) => {
    navigate('/performance', {
      state: { todayExerciseIds: day.exercises || [], dayLabel: day.label },
    });
  };

  if (loading) {
    return <div className="card text-center text-white/40">Loading…</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold md:text-3xl">Planning</h1>

      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={() => setWeekOffset((w) => w - 1)} className="btn-ghost">← Prev</button>
        <div className="text-center">
          <p className="font-bold">{formatWeekRange(weekDates)}</p>
          {isCurrentWeek && <p className="text-xs text-accent">This week</p>}
        </div>
        <button type="button" onClick={() => setWeekOffset((w) => w + 1)} className="btn-ghost">Next →</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {DAY_KEYS.map((dayKey, i) => {
          const date = weekDates[i];
          const day = getEffectiveDay(dayKey);
          return (
            <DayCard
              key={dayKey}
              dayKey={dayKey}
              date={date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              day={day}
              exercises={exercises}
              status={getStatus(dayKey, date)}
              isToday={isCurrentWeek && dayKey === todayKey}
              onEdit={() => setEditingDay(dayKey)}
              onStart={() => startDay(dayKey, day)}
            />
          );
        })}
      </div>

      <DayEditorModal
        isOpen={!!editingDay}
        onClose={() => setEditingDay(null)}
        dayKey={editingDay}
        value={editingDay ? getEffectiveDay(editingDay) : null}
        exercises={exercises}
        onSave={(newValue, applyToFuture) => editingDay && saveDay(editingDay, newValue, applyToFuture)}
      />
    </div>
  );
}
