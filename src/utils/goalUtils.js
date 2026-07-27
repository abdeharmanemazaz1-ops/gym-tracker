import { addDays, daysBetween, getISOWeekKey, parseDateStr } from './dateUtils.js';
import { sessionBestValue, sortedByDate } from './exerciseUtils.js';
import { pct } from './format.js';

/**
 * Returns { current, target, percent, daysRemaining } for any goal (general or exercise-linked).
 * Progress never auto-reaches 100% — it caps at 99% until the goal's `completed` flag is
 * explicitly set by the user, so goals never appear "done" just because current === target.
 */
export function computeGoalProgress(goal, { exercises = [], sessions = [] } = {}) {
  let current = goal.current ?? 0;
  const target = goal.target ?? 0;
  let rawPercent;

  if (goal.type === 'exercise' && goal.exerciseId) {
    const exercise = exercises.find((e) => e.id === goal.exerciseId);
    const exerciseSessions = sortedByDate(sessions.filter((s) => s.exerciseId === goal.exerciseId));
    const latest = exerciseSessions[exerciseSessions.length - 1];
    // Only compute from sessions if the exercise still exists and has logged data; otherwise 0%.
    current = latest && exercise ? sessionBestValue(latest, exercise.unit) : 0;
    rawPercent = pct(current, target);
  } else {
    rawPercent = pct(current, target);
  }

  const percent = goal.completed ? 100 : Math.min(rawPercent, 99);
  const daysRemaining = goal.deadline ? daysBetween(new Date(), parseDateStr(goal.deadline)) : null;

  return { current, target, percent, daysRemaining };
}

/**
 * Decides whether the weekly goal check-in should show, and for which ISO week.
 * Shows on Sunday (end of our Mon–Sun week) for the week just finishing; if the user
 * doesn't open the app that Sunday, catches up on the next launch instead of skipping it.
 */
export function getCheckInStatus(lastCheckInWeek, today = new Date()) {
  const isSunday = today.getDay() === 0;
  const thisWeekKey = getISOWeekKey(today);
  const lastWeekKey = getISOWeekKey(addDays(today, -7));

  if (isSunday) {
    if (lastCheckInWeek === thisWeekKey) return { shouldShow: false };
    return { shouldShow: true, weekKey: thisWeekKey, isCatchUp: false };
  }
  if (lastCheckInWeek !== lastWeekKey && lastCheckInWeek !== thisWeekKey && lastCheckInWeek !== null) {
    return { shouldShow: true, weekKey: lastWeekKey, isCatchUp: true };
  }
  return { shouldShow: false };
}
