import { generateJsonWithFallback } from '../utils/aiClient.js';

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
          provider: 'fast-path',
        });
      }
    }

    const today = new Date().toISOString().split('T')[0];
    const prompt = `Voice AI for "Smart Travel Insights" (India). User speaks Bengali, English, or Banglish.
Today: ${today}. Path: "${currentPath || '/'}". Buttons: ${JSON.stringify(availableButtons || [])}.
Return JSON: {"transcript":"...","reply":"friendly natural spoken reply in user's language (e.g. হ্যাঁ, আমি খুঁজে দিচ্ছি, এখানে আছে...)","actions":[...]}
Allowed actions:
- {"type":"navigate","path":"/"|"/plan"|"/trips"|"/bucketlist"|"/alerts"|"/safety"|"/privacy"|"/insights"|"/profile"|"/settings"|"/login"|"/register"}
- {"type":"fill_form","targetPath":"/plan","fields":{"origin":"City","destination":"City","travel_date":"YYYY-MM-DD","travel_mode":"car"|"train"|"flight"|"bike"|"ship","travellers":1,"budget":15000,"notes":"..."}} (only mentioned fields; transliterate Bengali city names to English)
- {"type":"explore_route","origin":"City","destination":"City"} (use whenever user asks to find hotels, transport, routes, distance, or costs between two places)
- {"type":"search","target":"trips"|"destinations","query":"..."}
- {"type":"click","label":"matching button/tab text"}
- {"type":"submit"}
${transcript ? `\nUser command: "${transcript}"` : ''}`;

    const { data: parsed, provider } = await generateJsonWithFallback({
      prompt,
      audioBase64,
      mimeType,
      maxOutputTokens: 256,
      temperature: 0.1,
    });

    res.json({
      transcript: parsed.transcript || transcript || '',
      reply: parsed.reply || 'Done.',
      actions: Array.isArray(parsed.actions) ? parsed.actions : [],
      provider,
    });
  } catch (error) {
    console.error('Error in processVoiceCommand:', error);
    res.status(error.statusCode || 500).json({ message: error.message || 'Failed to process voice command' });
  }
};
