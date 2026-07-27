import { supabase } from './supabaseClient.js';

async function callProxy(path, body) {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error('Not signed in.');

  const response = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status}).`);
  }
  return data;
}

/**
 * Sends a meal photo (+ optional transcript) to Claude for nutritional analysis, via our
 * serverless proxy — the Anthropic key is shared and lives only on the server.
 * @param {{imageDataUrl: string, transcript?: string, estimatedWeight?: number}} params
 * @returns {Promise<object>} parsed analysis: { items, totalCalories, totalProtein, totalCarbs, totalFat, confidence, notes }
 */
export async function analyzeMealPhoto({ imageDataUrl, transcript, estimatedWeight }) {
  return callProxy('/api/analyze-meal', { imageDataUrl, transcript, estimatedWeight });
}

/**
 * Asks Claude to re-estimate one item's nutrition after the user edits its portion size,
 * via our serverless proxy.
 * @param {{item: {name: string, quantity: string, amount: number|string, calories: number, protein: number, carbs: number, fat: number}, newAmount: number}} params
 * @returns {Promise<{calories: number, protein: number, carbs: number, fat: number}>}
 */
export async function recalculateItemForAmount({ item, newAmount }) {
  return callProxy('/api/recalculate-item', { item, newAmount });
}
