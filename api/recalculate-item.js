import { checkRateLimit } from './_lib/rateLimit.js';
import { buildRecalculatePrompt, callClaude } from './_lib/anthropic.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rate = await checkRateLimit(req);
  if (!rate.allowed) {
    res.status(rate.status).json({ error: rate.message });
    return;
  }

  try {
    const { item, newAmount } = req.body || {};
    if (!item || newAmount === undefined) {
      res.status(400).json({ error: 'Missing item or newAmount.' });
      return;
    }
    const result = await callClaude([{ type: 'text', text: buildRecalculatePrompt(item, newAmount) }], 256);
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Recalculation failed.' });
  }
}
