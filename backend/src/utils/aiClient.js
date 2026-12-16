/**
 * Calls Google Gemini as primary AI provider and automatically falls back
 * to OpenAI (gpt-4o-mini) when Gemini quota/tokens run out or fail.
 */
export const generateJsonWithFallback = async ({
  prompt,
  audioBase64,
  mimeType,
  maxOutputTokens = 512,
  temperature = 0.1,
}) => {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!geminiKey && !openaiKey) {
    const err = new Error('Neither GEMINI_API_KEY nor OPENAI_API_KEY is configured on the server');
    err.statusCode = 503;
    throw err;
  }

  let lastError = null;

  // 1. Primary: Google Gemini
  if (geminiKey) {
    try {
      const parts = [{ text: prompt }];
      if (audioBase64) {
        parts.push({
          inlineData: {
            mimeType: mimeType || 'audio/webm',
            data: audioBase64,
          },
        });
      }

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature,
              maxOutputTokens,
              thinkingConfig: { thinkingBudget: 0 },
            },
          }),
        }
      );

      if (geminiRes.ok) {
        const data = await geminiRes.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        return { data: JSON.parse(rawText), provider: 'gemini' };
      }

      const errText = await geminiRes.text();
      lastError = new Error(`Gemini API error (${geminiRes.status}): ${errText.slice(0, 200)}`);
      lastError.statusCode = geminiRes.status === 429 ? 429 : 502;
      console.warn('⚠️ Gemini failed, checking OpenAI fallback:', lastError.message);
    } catch (err) {
      lastError = err;
      console.warn('⚠️ Gemini request error, checking OpenAI fallback:', err.message);
    }
  }

  // 2. Fallback: OpenAI Chat Completions (JSON mode)
  if (openaiKey) {
    const openaiModel = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: openaiModel,
        temperature,
        max_tokens: maxOutputTokens,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You are a helpful travel assistant. Always respond with valid JSON only.' },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (openaiRes.ok) {
      const data = await openaiRes.json();
      const rawText = data.choices?.[0]?.message?.content || '{}';
      return { data: JSON.parse(rawText), provider: 'openai' };
    }

    const errText = await openaiRes.text();
    const openaiErr = new Error(`OpenAI API error (${openaiRes.status}): ${errText.slice(0, 200)}`);
    openaiErr.statusCode = openaiRes.status === 429 ? 429 : 502;
    throw openaiErr;
  }

  throw lastError || new Error('AI request failed');
};
