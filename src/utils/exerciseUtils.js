export const CATEGORIES = ['Push', 'Pull', 'Legs', 'Core', 'Cardio', 'Other'];
export const UNITS = [
  { value: 'kg', label: 'Weight (kg)' },
  { value: 'min', label: 'Duration (min)' },
  { value: 'reps', label: 'Reps' },
];

export const CATEGORY_COLORS = {
  Push: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  Pull: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  Legs: 'bg-green-500/15 text-green-400 border-green-500/30',
  Core: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  Cardio: 'bg-red-500/15 text-red-400 border-red-500/30',
  Other: 'bg-white/10 text-white/60 border-white/20',
};

/** Numeric value of a single set, based on the exercise's unit. */
export function setValue(set, unit) {
  if (!set) return 0;
  if (unit === 'kg') return Number(set.weight) || 0;
  if (unit === 'min') return Number(set.duration) || 0;
  if (unit === 'reps') return Number(set.reps) || 0;
  return 0;
}

/** Best (max) set value within a session, for the exercise's unit. */
export function sessionBestValue(session, unit) {
  if (!session?.sets?.length) return 0;
  return Math.max(...session.sets.map((s) => setValue(s, unit)));
}

export function unitSuffix(unit) {
  if (unit === 'kg') return 'kg';
  if (unit === 'min') return 'min';
  if (unit === 'reps') return 'reps';
  return '';
}

export function formatSet(set, unit) {
  if (unit === 'kg') return `${set.weight ?? 0}kg × ${set.reps ?? 0}`;
  if (unit === 'min') return `${set.duration ?? 0} min`;
  if (unit === 'reps') return `${set.reps ?? 0} reps`;
  return '';
}

export function formatSetsSummary(sets, unit) {
  if (!sets?.length) return '—';
  return sets.map((s) => formatSet(s, unit)).join(', ');
}

/** Sessions for an exercise, sorted by date ascending. */
export function sortedByDate(sessions) {
  return [...sessions].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** 'up' | 'down' | 'flat' comparing the last two sessions' best values. */
export function computeTrend(sessions, unit) {
  const sorted = sortedByDate(sessions);
  if (sorted.length < 2) return 'flat';
  const last = sessionBestValue(sorted[sorted.length - 1], unit);
  const prev = sessionBestValue(sorted[sorted.length - 2], unit);
  if (last > prev) return 'up';
  if (last < prev) return 'down';
  return 'flat';
}

/** The session with the highest best-value (personal record), or null. */
export function findPR(sessions, unit) {
  if (!sessions.length) return null;
  let best = sessions[0];
  let bestVal = sessionBestValue(best, unit);
  for (const s of sessions) {
    const v = sessionBestValue(s, unit);
    if (v > bestVal) {
      best = s;
      bestVal = v;
    }
  }
  return best;
}

/** Current consecutive-day training streak, counting backward from today. */
export function computeStreak(sessions) {
  const dates = new Set(sessions.map((s) => s.date));
  let streak = 0;
  const cursor = new Date();
  if (!dates.has(toLocalDateStr(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dates.has(toLocalDateStr(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function toLocalDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
