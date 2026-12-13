const FAST_NAV_RULES = [
  { pattern: /^(go\s*to\s*)?(home|হোম|হোমে\s*যাও)$/i, path: '/', reply: 'হোম পেজে যাচ্ছি।' },
  { pattern: /^(go\s*to\s*)?(plan(\s*a)?\s*trip|ট্রিপ\s*প্ল্যান|প্ল্যান\s*পেজে\s*যাও)$/i, path: '/plan', reply: 'ট্রিপ প্ল্যান পেজে যাচ্ছি।' },
  { pattern: /^(go\s*to\s*)?(my\s*trips|trips|আমার\s*ট্রিপ|ট্রিপস\s*দেখাও)$/i, path: '/trips', reply: 'My Trips পেজে যাচ্ছি।' },
  { pattern: /^(go\s*to\s*)?(bucket\s*list|বাকেট\s*লিস্ট)$/i, path: '/bucketlist', reply: 'Bucket List পেজে যাচ্ছি।' },
  { pattern: /^(go\s*to\s*)?(alerts?|অ্যালার্ট|অ্যালার্ট\s*দেখাও)$/i, path: '/alerts', reply: 'Alerts পেজে যাচ্ছি।' },
  { pattern: /^(go\s*to\s*)?(safety|sos|সেফটি)$/i, path: '/safety', reply: 'Safety পেজে যাচ্ছি।' },
  { pattern: /^(go\s*to\s*)?(privacy|প্রাইভেসি)$/i, path: '/privacy', reply: 'Privacy পেজে যাচ্ছি।' },
  { pattern: /^(go\s*to\s*)?(insights?|ইনসাইটস)$/i, path: '/insights', reply: 'Insights পেজে যাচ্ছি।' },
  { pattern: /^(go\s*to\s*)?(profile|প্রোফাইল)$/i, path: '/profile', reply: 'Profile পেজে যাচ্ছি।' },
  { pattern: /^(go\s*to\s*)?(settings?|সেটিংস)$/i, path: '/settings', reply: 'Settings পেজে যাচ্ছি।' },
];

// @desc    Parse natural-language voice/text command (Bengali/English/Banglish) into UI actions via Gemini
// @route   POST /api/ai/voice-command
// @access  Public (rate-limited)
export const processVoiceCommand = async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({ message: 'GEMINI_API_KEY is not configured on the server' });
    }

    const { transcript, audioBase64, mimeType, currentPath, availableButtons } = req.body;
    if (!transcript && !audioBase64) {
      return res.status(400).json({ message: 'Please provide transcript or audioBase64' });
    }

    if (transcript) {
      const clean = transcript.trim();
      const fastMatch = FAST_NAV_RULES.find((r) => r.pattern.test(clean));
      if (fastMatch) {
        return res.json({
          transcript: clean,
          reply: fastMatch.reply,
          actions: [{ type: 'navigate', path: fastMatch.path }],
        });
      }
    }

    const today = new Date().toISOString().split('T')[0];
    const systemInstruction = `Voice AI for "Smart Travel Insights" (India). User speaks Bengali, English, or Banglish.
Today: ${today}. Path: "${currentPath || '/'}". Buttons: ${JSON.stringify(availableButtons || [])}.
Return JSON: {"transcript":"...","reply":"short reply in user's language","actions":[...]}
Allowed actions:
- {"type":"navigate","path":"/"|"/plan"|"/trips"|"/bucketlist"|"/alerts"|"/safety"|"/privacy"|"/insights"|"/profile"|"/settings"|"/login"|"/register"}
- {"type":"fill_form","targetPath":"/plan","fields":{"origin":"City","destination":"City","travel_date":"YYYY-MM-DD","travel_mode":"car"|"train"|"flight"|"bike"|"ship","travellers":1,"budget":15000,"notes":"..."}} (only mentioned fields; transliterate Bengali city names to English)
- {"type":"search","target":"trips"|"destinations","query":"..."}
- {"type":"click","label":"matching button/tab text"}
- {"type":"submit"}`;

    const parts = [{ text: systemInstruction }];
    if (transcript) {
      parts.push({ text: `User command: "${transcript}"` });
    }
    if (audioBase64) {
      parts.push({
        inlineData: {
          mimeType: mimeType || 'audio/webm',
          data: audioBase64,
        },
      });
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
            maxOutputTokens: 256,
            thinkingConfig: { thinkingBudget: 0 },
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return res.status(502).json({ message: `Gemini API error (${geminiRes.status}): ${errText.slice(0, 200)}` });
    }

    const data = await geminiRes.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    res.json({
      transcript: parsed.transcript || transcript || '',
      reply: parsed.reply || 'Done.',
      actions: Array.isArray(parsed.actions) ? parsed.actions : [],
    });
  } catch (error) {
    console.error('Error in processVoiceCommand:', error);
    res.status(500).json({ message: 'Failed to process voice command' });
  }
};
