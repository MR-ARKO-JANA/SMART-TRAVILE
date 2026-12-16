import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Sparkles, X, Send, Volume2, VolumeX, Loader2 } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';

const collectVisibleButtons = () => {
  const nodes = document.querySelectorAll('main button, main a, main [role="button"]');
  const labels = [];
  nodes.forEach((el) => {
    const text = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').trim().replace(/\s+/g, ' ');
    if (text && text.length <= 50 && !labels.includes(text)) {
      labels.push(text);
    }
  });
  return labels.slice(0, 30);
};

const unlockSpeech = () => {
  if (!window.speechSynthesis) return;
  try {
    window.speechSynthesis.resume();
    const u = new SpeechSynthesisUtterance('');
    u.volume = 0;
    window.speechSynthesis.speak(u);
  } catch {
    // Ignore in unsupported browsers
  }
};

const speakReply = (text, onStart, onEnd) => {
  if (!window.speechSynthesis || !text) return;
  try {
    window.speechSynthesis.cancel();
    window.speechSynthesis.resume();

    const voices = window.speechSynthesis.getVoices();
    const hasBengali = /[\u0980-\u09FF]/.test(text);
    const targetLang = hasBengali ? 'bn' : 'en';

    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(targetLang)) ||
      voices.find((v) => v.lang.toLowerCase().includes('in')) ||
      voices[0] ||
      null;

    const utter = new SpeechSynthesisUtterance(text);
    if (matchedVoice) {
      utter.voice = matchedVoice;
      utter.lang = matchedVoice.lang;
    } else {
      utter.lang = hasBengali ? 'bn-IN' : 'en-IN';
    }
    utter.rate = 1.0;
    utter.pitch = 1.0;
    utter.volume = 1.0;

    if (onStart) utter.onstart = onStart;
    if (onEnd) {
      utter.onend = onEnd;
      utter.onerror = onEnd;
    }

    window.speechSynthesis.speak(utter);
  } catch {
    if (onEnd) onEnd();
  }
};

const VoiceAssistant = () => {
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [lang, setLang] = useState('bn-IN');
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [liveText, setLiveText] = useState('');
  const [commandInput, setCommandInput] = useState('');
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');

  const location = useLocation();
  const navigate = useNavigate();
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const silenceTimerRef = useRef(null);
  const latestTranscriptRef = useRef('');

  useEffect(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try { mediaRecorderRef.current.stop(); } catch {}
      }
    };
  }, []);

  const executeActions = async (actions) => {
    for (const action of actions) {
      if (action.type === 'navigate' && action.path) {
        navigate(action.path);
        await new Promise((r) => setTimeout(r, 250));
      } else if (action.type === 'fill_form' && action.fields) {
        const target = action.targetPath || '/plan';
        sessionStorage.setItem('ai_pending_form', JSON.stringify(action.fields));
        if (location.pathname !== target) {
          navigate(target);
          await new Promise((r) => setTimeout(r, 250));
        }
        window.dispatchEvent(new CustomEvent('ai-fill-form', { detail: action.fields }));
      } else if (action.type === 'explore_route' && action.origin && action.destination) {
        const routePayload = { origin: action.origin, destination: action.destination };
        sessionStorage.setItem('ai_auto_explore', JSON.stringify(routePayload));
        if (location.pathname !== '/plan') {
          navigate('/plan');
          await new Promise((r) => setTimeout(r, 250));
        }
        window.dispatchEvent(new CustomEvent('ai-explore-route', { detail: routePayload }));
      } else if (action.type === 'search' && action.query) {
        if (action.target === 'destinations') {
          navigate(`/bucketlist?discover=${encodeURIComponent(action.query)}`);
        } else {
          navigate(`/trips?search=${encodeURIComponent(action.query)}`);
        }
        await new Promise((r) => setTimeout(r, 250));
      } else if (action.type === 'click' && action.label) {
        await new Promise((r) => setTimeout(r, 200));
        const targetLower = action.label.toLowerCase();
        const candidates = Array.from(document.querySelectorAll('main button, main a, main [role="button"]'));
        const match = candidates.find((el) => {
          const text = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').trim().toLowerCase();
          return text === targetLower || text.includes(targetLower);
        });
        if (match) match.click();
      } else if (action.type === 'submit') {
        await new Promise((r) => setTimeout(r, 150));
        const form = document.querySelector('main form');
        if (form) {
          if (typeof form.requestSubmit === 'function') form.requestSubmit();
          else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        }
      }
    }
  };

  const sendCommandToAI = async ({ transcript, audioBase64, mimeType }) => {
    setProcessing(true);
    setError('');
    try {
      const { data } = await api.post('/ai/voice-command', {
        transcript,
        audioBase64,
        mimeType,
        currentPath: location.pathname,
        availableButtons: collectVisibleButtons(),
      });

      if (data.transcript) setLiveText(data.transcript);
      setReply(data.reply || 'Done.');
      if (ttsEnabled && data.reply) {
        speakReply(
          data.reply,
          () => setSpeaking(true),
          () => setSpeaking(false)
        );
      }
      if (Array.isArray(data.actions) && data.actions.length > 0) {
        await executeActions(data.actions);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not process voice command.');
    } finally {
      setProcessing(false);
    }
  };

  const startAudioFallback = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = String(reader.result || '').split(',')[1];
          if (base64) sendCommandToAI({ audioBase64: base64, mimeType: blob.type });
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setListening(true);
      setLiveText('Listening (audio)... click mic again to send');
    } catch {
      setError('Microphone permission denied or unavailable. You can type your command below.');
    }
  };

  const toggleListening = () => {
    unlockSpeech();
    setOpen(true);
    setError('');

    if (listening) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try { mediaRecorderRef.current.stop(); } catch {}
      }
      setListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      startAudioFallback();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;

    let finalTranscript = '';
    latestTranscriptRef.current = '';

    const resetSilenceTimer = () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = setTimeout(() => {
        try { recognition.stop(); } catch {}
      }, 1800);
    };

    recognition.onstart = () => {
      setListening(true);
      setLiveText('');
      setReply('');
      resetSilenceTimer();
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += text + ' ';
        } else {
          interim += text;
        }
      }
      const combined = (finalTranscript + interim).trim();
      latestTranscriptRef.current = combined;
      setLiveText(combined);
      resetSilenceTimer();
    };

    recognition.onerror = (event) => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      setListening(false);
      if (event.error === 'not-allowed') {
        setError('Microphone permission denied. Please allow mic access or type below.');
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setError(`Speech error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      setListening(false);
      const clean = latestTranscriptRef.current.trim();
      latestTranscriptRef.current = '';
      if (clean) {
        setCommandInput(clean);
        sendCommandToAI({ transcript: clean });
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      startAudioFallback();
    }
  };

  const handleTextSubmit = (e) => {
    e.preventDefault();
    unlockSpeech();
    const clean = commandInput.trim();
    if (!clean || processing) return;
    setLiveText(clean);
    setCommandInput('');
    sendCommandToAI({ transcript: clean });
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="w-[340px] sm:w-[380px] bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span className="text-sm font-bold">Smart Travel Voice AI</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLang(lang === 'bn-IN' ? 'en-IN' : 'bn-IN')}
                className="px-2 py-0.5 bg-white/20 hover:bg-white/30 rounded-full text-[11px] font-bold transition"
                title="Switch speech recognition language"
              >
                {lang === 'bn-IN' ? 'বাংলা' : 'EN'}
              </button>
              <button
                type="button"
                onClick={() => setTtsEnabled(!ttsEnabled)}
                className="p-1 hover:bg-white/20 rounded-full transition"
                title={ttsEnabled ? 'Mute voice reply' : 'Enable voice reply'}
              >
                {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 hover:bg-white/20 rounded-full transition"
                aria-label="Close Voice AI"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-4 space-y-3 max-h-[260px] overflow-y-auto">
            {!liveText && !reply && !error && (
              <p className="text-xs text-text-muted leading-relaxed">
                Tap the mic or type in <strong>বাংলা / English</strong>:<br />
                • "কলকাতা থেকে গোয়া যাওয়ার ট্রেন ট্রিপ প্ল্যান করো"<br />
                • "Go to alerts and refresh live"<br />
                • "Discover Udaipur in bucket list"
              </p>
            )}

            {listening && (
              <div className="flex items-center gap-2 text-xs font-semibold text-purple-600">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></span>
                Listening ({lang === 'bn-IN' ? 'বাংলা' : 'English'})...
              </div>
            )}

            {liveText && (
              <div className="p-2.5 bg-gray-50 rounded-xl text-xs text-text-main">
                <span className="font-bold text-text-muted block mb-0.5">You:</span>
                {liveText}
              </div>
            )}

            {processing && (
              <div className="flex items-center gap-2 text-xs text-primary font-semibold">
                <Loader2 className="w-4 h-4 animate-spin" /> Understanding & executing...
              </div>
            )}

            {reply && (
              <div className="p-2.5 bg-blue-50 border border-blue-100 rounded-xl text-xs text-primary font-medium">
                <span className="font-bold block mb-0.5">
                  AI {speaking ? '🔊 Speaking...' : ''}:
                </span>
                {reply}
              </div>
            )}

            {error && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
                {error}
              </div>
            )}
          </div>

          {/* Text Command Input */}
          <form onSubmit={handleTextSubmit} className="p-3 border-t border-gray-100 flex items-center gap-2 bg-gray-50/50">
            <input
              id="voice-ai-input"
              name="voiceCommand"
              aria-label="Type a voice AI command"
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder={lang === 'bn-IN' ? 'বলুন বা লিখুন (বাংলা / English)...' : 'Speak or type command...'}
              className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={processing || !commandInput.trim()}
              aria-label="Send AI command"
              className="p-2 bg-primary hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Mic Trigger */}
      <div className="flex items-center gap-2">
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="px-3.5 py-2 bg-white text-text-main rounded-full shadow-lg border border-gray-100 text-xs font-bold hover:bg-gray-50 transition flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-600" /> Voice AI
          </button>
        )}
        <button
          type="button"
          onClick={toggleListening}
          aria-label={listening ? 'Stop voice command' : 'Start voice command'}
          className={`w-14 h-14 rounded-full shadow-xl flex items-center justify-center text-white transition-all ${
            listening
              ? 'bg-red-500 hover:bg-red-600 scale-110 ring-4 ring-red-200'
              : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:scale-105'
          }`}
        >
          {listening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
        </button>
      </div>
    </div>
  );
};

export default VoiceAssistant;
