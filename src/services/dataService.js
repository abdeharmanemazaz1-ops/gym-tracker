import { supabase } from './supabaseClient.js';
import { notifyDataChanged } from '../hooks/useAppData.js';

export const DEFAULT_SETTINGS = {
  name: 'Athlete',
  weightUnit: 'kg',
  dailyCalorieGoal: 2200,
  dailyProteinGoal: 150,
  dailyCarbsGoal: 250,
  dailyFatGoal: 70,
};

export const DEFAULT_PLANNING = {
  template: { mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null },
  weekOverrides: {},
};

async function getUserId() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const id = data.session?.user?.id;
  if (!id) throw new Error('Not signed in.');
  return id;
}

function checkError(error) {
  if (error) throw new Error(error.message || 'Something went wrong talking to the server.');
}

// ---------- Exercises ----------
const exerciseFromRow = (r) => ({ id: r.id, name: r.name, category: r.category, unit: r.unit, createdAt: r.created_at });

export async function getExercises() {
  const { data, error } = await supabase.from('exercises').select('*').order('created_at', { ascending: true });
  checkError(error);
  return (data || []).map(exerciseFromRow);
}
export async function addExercise({ name, category, unit }) {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from('exercises')
    .insert({ user_id: userId, name, category, unit })
    .select()
    .single();
  checkError(error);
  notifyDataChanged('exercises');
  return exerciseFromRow(data);
}
export async function updateExercise(id, updates) {
  const patch = {};
  if (updates.name !== undefined) patch.name = updates.name;
  if (updates.category !== undefined) patch.category = updates.category;
  if (updates.unit !== undefined) patch.unit = updates.unit;
  const { error } = await supabase.from('exercises').update(patch).eq('id', id);
  checkError(error);
  notifyDataChanged('exercises');
}
export async function deleteExercise(id) {
  const { error } = await supabase.from('exercises').delete().eq('id', id);
  checkError(error);
  notifyDataChanged('exercises');
  notifyDataChanged('sessions');
}

// ---------- Sessions ----------
const sessionFromRow = (r) => ({
  id: r.id,
  exerciseId: r.exercise_id,
  date: r.date,
  sets: r.sets || [],
  notes: r.notes || '',
  energy: r.energy || undefined,
});

export async function getSessions() {
  const { data, error } = await supabase.from('sessions').select('*').order('date', { ascending: true });
  checkError(error);
  return (data || []).map(sessionFromRow);
}
export async function getSessionsByExercise(exerciseId) {
  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .eq('exercise_id', exerciseId)
    .order('date', { ascending: true });
  checkError(error);
  return (data || []).map(sessionFromRow);
}
export async function addSession({ exerciseId, date, sets, notes }) {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from('sessions')
    .insert({ user_id: userId, exercise_id: exerciseId, date, sets, notes: notes || '' })
    .select()
    .single();
  checkError(error);
  notifyDataChanged('sessions');
  return sessionFromRow(data);
}
export async function updateSession(id, updates) {
  const patch = {};
  if (updates.sets !== undefined) patch.sets = updates.sets;
  if (updates.notes !== undefined) patch.notes = updates.notes;
  if (updates.energy !== undefined) patch.energy = updates.energy;
  if (updates.date !== undefined) patch.date = updates.date;
  const { error } = await supabase.from('sessions').update(patch).eq('id', id);
  checkError(error);
  notifyDataChanged('sessions');
}
export async function deleteSession(id) {
  const { error } = await supabase.from('sessions').delete().eq('id', id);
  checkError(error);
  notifyDataChanged('sessions');
}

// ---------- Goals ----------
// Note: the goals table has no column for the old "goal type" chip (Weight Loss / Muscle
// Gain / …) or per-week achieved-history — titles are free text, and a goal is simply
// completed or not.
const goalFromRow = (r) => ({
  id: r.id,
  type: r.type,
  title: r.title,
  description: r.description || '',
  target: r.target !== null ? Number(r.target) : 0,
  targetUnit: r.target_unit || '',
  current: r.current_value !== null ? Number(r.current_value) : 0,
  deadline: r.deadline,
  exerciseId: r.exercise_id,
  completed: !!r.completed,
});

export async function getGoals() {
  const { data, error } = await supabase.from('goals').select('*').order('created_at', { ascending: true });
  checkError(error);
  return (data || []).map(goalFromRow);
}
export async function addGoal(goal) {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from('goals')
    .insert({
      user_id: userId,
      type: goal.type,
      title: goal.title,
      description: goal.description || '',
      target: goal.target ?? null,
      target_unit: goal.targetUnit || null,
      current_value: goal.current ?? 0,
      deadline: goal.deadline || null,
      exercise_id: goal.exerciseId || null,
      completed: !!goal.completed,
    })
    .select()
    .single();
  checkError(error);
  notifyDataChanged('goals');
  return goalFromRow(data);
}
export async function updateGoal(id, updates) {
  const patch = {};
  if (updates.title !== undefined) patch.title = updates.title;
  if (updates.description !== undefined) patch.description = updates.description;
  if (updates.target !== undefined) patch.target = updates.target;
  if (updates.targetUnit !== undefined) patch.target_unit = updates.targetUnit;
  if (updates.current !== undefined) patch.current_value = updates.current;
  if (updates.deadline !== undefined) patch.deadline = updates.deadline;
  if (updates.completed !== undefined) patch.completed = updates.completed;
  const { error } = await supabase.from('goals').update(patch).eq('id', id);
  checkError(error);
  notifyDataChanged('goals');
}
export async function deleteGoal(id) {
  const { error } = await supabase.from('goals').delete().eq('id', id);
  checkError(error);
  notifyDataChanged('goals');
}

// ---------- Planning (single row per user) ----------
export async function getPlanning() {
  const userId = await getUserId();
  const { data, error } = await supabase.from('planning').select('*').eq('user_id', userId).maybeSingle();
  checkError(error);
  if (!data) return DEFAULT_PLANNING;
  return { template: data.template || DEFAULT_PLANNING.template, weekOverrides: data.week_overrides || {} };
}
export async function updatePlanning(planning) {
  const userId = await getUserId();
  const payload = { template: planning.template, week_overrides: planning.weekOverrides, updated_at: new Date().toISOString() };
  // No unique constraint on planning.user_id, so upsert-by-onConflict isn't available here —
  // check for an existing row explicitly instead (same pattern as logWeight).
  const { data: existing, error: selectError } = await supabase
    .from('planning')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();
  checkError(selectError);

  if (existing) {
    const { error } = await supabase.from('planning').update(payload).eq('id', existing.id);
    checkError(error);
  } else {
    const { error } = await supabase.from('planning').insert({ user_id: userId, ...payload });
    checkError(error);
  }
  notifyDataChanged('planning');
}

// ---------- Calorie log ----------
const mealFromRow = (r) => ({
  id: r.id,
  date: r.date,
  dishName: r.dish_name || '',
  photoPath: r.photo_url,
  aiAnalysis: r.ai_analysis,
  manualNotes: r.manual_notes || '',
  userAudioNote: r.audio_note || '',
  estimatedWeight: r.estimated_weight_g,
});

export async function getCalorieLog() {
  const { data, error } = await supabase.from('calorie_log').select('*').order('created_at', { ascending: true });
  checkError(error);
  return (data || []).map(mealFromRow);
}
export async function addMealLog(meal) {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from('calorie_log')
    .insert({
      user_id: userId,
      date: meal.date,
      dish_name: meal.dishName,
      photo_url: meal.photoPath,
      ai_analysis: meal.aiAnalysis,
      manual_notes: meal.manualNotes || '',
      audio_note: meal.userAudioNote || '',
      estimated_weight_g: meal.estimatedWeight || null,
    })
    .select()
    .single();
  checkError(error);
  notifyDataChanged('calorie_log');
  return mealFromRow(data);
}
export async function deleteMealLog(id) {
  const { error } = await supabase.from('calorie_log').delete().eq('id', id);
  checkError(error);
  notifyDataChanged('calorie_log');
}

// ---------- Saved meals (library) ----------
const savedMealFromRow = (r) => ({
  id: r.id,
  dishName: r.name,
  photoPath: r.photo_url,
  aiAnalysis: r.nutritional_data?.aiAnalysis,
  estimatedWeight: r.nutritional_data?.estimatedWeight,
});

export async function getSavedMeals() {
  const { data, error } = await supabase.from('saved_meals').select('*').order('created_at', { ascending: true });
  checkError(error);
  return (data || []).map(savedMealFromRow);
}
export async function addSavedMeal(meal) {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from('saved_meals')
    .insert({
      user_id: userId,
      name: meal.dishName,
      photo_url: meal.photoPath,
      nutritional_data: { aiAnalysis: meal.aiAnalysis, estimatedWeight: meal.estimatedWeight },
    })
    .select()
    .single();
  checkError(error);
  notifyDataChanged('saved_meals');
  return savedMealFromRow(data);
}
export async function deleteSavedMeal(id) {
  const { error } = await supabase.from('saved_meals').delete().eq('id', id);
  checkError(error);
  notifyDataChanged('saved_meals');
}

// ---------- Body weight log ----------
export async function getWeightLog() {
  const { data, error } = await supabase.from('weight_log').select('*').order('date', { ascending: true });
  checkError(error);
  return (data || []).map((r) => ({ id: r.id, date: r.date, weight: Number(r.weight) }));
}
/** Upserts today's (or given date's) weight entry. */
export async function logWeight(date, weight) {
  const userId = await getUserId();
  const { data: existing } = await supabase
    .from('weight_log')
    .select('id')
    .eq('user_id', userId)
    .eq('date', date)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from('weight_log').update({ weight }).eq('id', existing.id);
    checkError(error);
  } else {
    const { error } = await supabase.from('weight_log').insert({ user_id: userId, date, weight });
    checkError(error);
  }
  notifyDataChanged('weight_log');
}

// ---------- Settings (single row per user) ----------
const settingsFromRow = (r) => ({
  name: r.display_name || DEFAULT_SETTINGS.name,
  weightUnit: r.weight_unit || 'kg',
  dailyCalorieGoal: r.daily_calorie_goal ?? DEFAULT_SETTINGS.dailyCalorieGoal,
  dailyProteinGoal: r.protein_goal ?? DEFAULT_SETTINGS.dailyProteinGoal,
  dailyCarbsGoal: r.carbs_goal ?? DEFAULT_SETTINGS.dailyCarbsGoal,
  dailyFatGoal: r.fat_goal ?? DEFAULT_SETTINGS.dailyFatGoal,
  lastCheckInWeek: r.last_checkin_week || null,
});

export async function getSettings() {
  const userId = await getUserId();
  const { data, error } = await supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle();
  checkError(error);
  if (!data) return DEFAULT_SETTINGS;
  return settingsFromRow(data);
}
export async function updateSettings(updates) {
  const userId = await getUserId();
  const patch = { user_id: userId, updated_at: new Date().toISOString() };
  if (updates.name !== undefined) patch.display_name = updates.name;
  if (updates.weightUnit !== undefined) patch.weight_unit = updates.weightUnit;
  if (updates.dailyCalorieGoal !== undefined) patch.daily_calorie_goal = updates.dailyCalorieGoal;
  if (updates.dailyProteinGoal !== undefined) patch.protein_goal = updates.dailyProteinGoal;
  if (updates.dailyCarbsGoal !== undefined) patch.carbs_goal = updates.dailyCarbsGoal;
  if (updates.dailyFatGoal !== undefined) patch.fat_goal = updates.dailyFatGoal;
  if (updates.lastCheckInWeek !== undefined) patch.last_checkin_week = updates.lastCheckInWeek;

  const { data, error } = await supabase.from('user_settings').upsert(patch, { onConflict: 'user_id' }).select().single();
  checkError(error);
  notifyDataChanged('user_settings');
  return settingsFromRow(data);
}

// ---------- Weekly goal check-in ----------
export async function getLastCheckInWeek() {
  const settings = await getSettings();
  return settings.lastCheckInWeek;
}
export async function setLastCheckInWeek(weekKey) {
  await updateSettings({ lastCheckInWeek: weekKey });
}

// ---------- Export / clear (per signed-in account) ----------
export async function exportAllData() {
  const [exercises, sessions, goals, planning, calorieLog, savedMeals, weightLog, settings] = await Promise.all([
    getExercises(),
    getSessions(),
    getGoals(),
    getPlanning(),
    getCalorieLog(),
    getSavedMeals(),
    getWeightLog(),
    getSettings(),
  ]);
  const data = {
    exercises,
    sessions,
    goals,
    planning,
    calorieLog,
    savedMeals,
    weightLog,
    settings,
    exportedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `athletetrack-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Deletes every row this account owns across all tables. The account itself is untouched. */
export async function clearAllData() {
  const userId = await getUserId();
  const tables = ['sessions', 'goals', 'calorie_log', 'saved_meals', 'weight_log', 'exercises', 'planning', 'user_settings'];
  for (const table of tables) {
    const { error } = await supabase.from(table).delete().eq('user_id', userId);
    checkError(error);
  }
  tables.forEach(notifyDataChanged);
}
