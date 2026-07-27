import { getDayKey, getISOWeekKey } from './dateUtils.js';

export function emptyDay() {
  return { label: '', exercises: [], rest: false };
}

/** Resolves the effective plan for a given Date: week override wins over template. Returns null if unset. */
export function getDayPlan(planning, date) {
  const weekKey = getISOWeekKey(date);
  const dayKey = getDayKey(date);
  const override = planning?.weekOverrides?.[weekKey]?.[dayKey];
  const templateDay = planning?.template?.[dayKey];
  return override ?? templateDay ?? null;
}
