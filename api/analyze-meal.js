import { checkRateLimit } from './_lib/rateLimit.js';
import { buildAnalyzePrompt, callClaude } from './_lib/anthropic.js';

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
    const { imageDataUrl, transcript, estimatedWeight } = req.body || {};
    const match = typeof imageDataUrl === 'string' && imageDataUrl.match(/^data:(image\/[a-zA-Z]+);base64,(.*)$/);
    if (!match) {
      res.status(400).json({ error: 'Invalid image data.' });
      return;
    }
    const [, mediaType, base64Data] = match;

    const result = await callClaude(
      [
        { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64Data } },
        { type: 'text', text: buildAnalyzePrompt(transcript, estimatedWeight) },
      ],
      1024
    );
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Analysis failed.' });
  }
}
