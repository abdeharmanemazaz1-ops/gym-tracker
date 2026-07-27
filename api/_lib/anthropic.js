// Server-side only — this file must never be imported by frontend code.
// Model used for meal-photo analysis. Update this if Anthropic renames/retires the id.
const MODEL = 'claude-opus-4-5';
const API_URL = 'https://api.anthropic.com/v1/messages';

export function buildAnalyzePrompt(transcript, estimatedWeight) {
  const weightContext = estimatedWeight
    ? ` The user estimates the total plate weighs about ${estimatedWeight}g — use this to calibrate portion sizes.`
    : '';
  return `Analyze this meal photo and estimate nutritional content. Return ONLY valid JSON in this exact format: { "items": [{"name": string, "quantity": string, "calories": number, "protein": number, "carbs": number, "fat": number}], "totalCalories": number, "totalProtein": number, "totalCarbs": number, "totalFat": number, "confidence": "high"|"medium"|"low", "notes": string }. Additional context from user: ${transcript || 'none'}.${weightContext} Be realistic with portion sizes. All macros in grams.`;
}

export function buildRecalculatePrompt(item, newAmount) {
  return `You are helping adjust one item in a logged meal's nutrition breakdown. Original item: "${item.name}" (description: "${item.quantity}"), previously estimated at an amount of ${item.amount} for ${item.calories} kcal, ${item.protein}g protein, ${item.carbs}g carbs, ${item.fat}g fat. The user changed the amount to ${newAmount} (same unit as before). Recalculate realistic nutrition values for this food at the new amount using your knowledge of this specific food's nutritional density — do not just apply a simple linear scale if that would be unrealistic for this type of food. Return ONLY valid JSON in this exact format: { "calories": number, "protein": number, "carbs": number, "fat": number }. All macros in grams, calories in kcal.`;
}

export function extractJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON found in Claude response.');
  return JSON.parse(candidate.slice(start, end + 1));
}

/** Calls Claude with the shared server-side key (ANTHROPIC_API_KEY) and parses its JSON reply. */
export async function callClaude(content, maxTokens) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('Server is missing ANTHROPIC_API_KEY.');

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, messages: [{ role: 'user', content }] }),
  });

  if (!response.ok) {
    let detail = '';
    try {
      const errBody = await response.json();
      detail = errBody?.error?.message || JSON.stringify(errBody);
    } catch {
      detail = response.statusText;
    }
    throw new Error(`Anthropic API error (${response.status}): ${detail}`);
  }

  const data = await response.json();
  const text = data?.content?.find((block) => block.type === 'text')?.text || '';
  return extractJson(text);
}
