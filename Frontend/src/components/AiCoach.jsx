import { useState, useRef, useEffect } from 'react';
import { useApi } from '../hooks/useApi.js';
import {
  Sparkles, X, Send, Bot, User, Loader2, Dumbbell, AlertTriangle, RotateCcw
} from 'lucide-react';

const PROMPTS_BY_LANG = {
  en: [
    'Which food should I eat after my workout?',
    'Analyze my progress today',
    'Build a 4-day muscle gain plan',
    'How can I lose belly fat safely?',
  ],
  hi: [
    'वर्कआउट के बाद कौन सा खाना खाऊं?',
    'आज की मेरी फिटनेस प्रोग्रेस बताएं',
    'मसल गेन के लिए 4-दिन का प्लान बनाएं',
    'वजन कम करने के लिए बेस्ट डाइट टिप्स दें',
  ],
};

const WELCOME_BY_LANG = {
  en: 'Hey! I’m Fitness_Stage AI ⚡ Powered by Gemini and connected to your live fitness data. Ask me anything about workouts, post-workout meals, or your daily goals!',
  hi: 'नमस्ते! मैं Fitness_Stage AI हूँ ⚡ मैं आपके फिटनेस डेटा से जुड़ा हूँ। मुझसे वर्कआउट, डाइट, या अपने डेली गोल्स के बारे में कोई भी सवाल पूछें!',
};

export default function AiCoach() {
  const api = useApi();
  const [open, setOpen]       = useState(false);
  const [lang, setLang]       = useState('en'); // 'en' | 'hi'
  const [input, setInput]     = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', text: WELCOME_BY_LANG.en },
  ]);

  const bottomRef = useRef(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  function switchLanguage(nextLang) {
    if (nextLang === lang) return;
    setLang(nextLang);
    setMessages(prev => [
      ...prev,
      { role: 'assistant', text: WELCOME_BY_LANG[nextLang] },
    ]);
  }

  function clearChat() {
    setMessages([{ role: 'assistant', text: WELCOME_BY_LANG[lang] }]);
  }

  async function sendQuery(customText) {
    const query = (customText ?? input).trim();
    if (!query || sending) return;

    const nextMessages = [...messages, { role: 'user', text: query }];
    setMessages(nextMessages);
    if (!customText) setInput('');
    setSending(true);

    try {
      const data = await api.post('/ai/chat', {
        message: query,
        language: lang,
        history: nextMessages.filter(m => !m.isError).slice(-8),
      });

      if (!data?.reply) {
        throw new Error('Server returned an empty AI reply.');
      }

      setMessages(prev => [
        ...prev,
        { role: 'assistant', text: data.reply },
      ]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          isError: true,
          text: `⚠️ ${err?.message || 'Unable to reach Fitness_Stage AI backend.'}\n\nMake sure your backend server was restarted after adding GEMINI_API_KEY to server/.env.`,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendQuery();
    }
  }

  return (
    <>
      {/* ── Floating AI Trigger Button ── */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-label="Open Fitness_Stage AI Coach"
        className={`fixed right-4 bottom-24 md:right-7 md:bottom-7 z-40 group flex items-center gap-2.5 rounded-2xl p-3.5 md:px-4 md:py-3 font-semibold text-sm transition-all duration-300 shadow-2xl ${
          open
            ? 'bg-slate-800 text-slate-200 border border-slate-700'
            : 'bg-gradient-to-tr from-emerald-500 via-teal-400 to-sky-500 text-slate-950 shadow-emerald-500/30 hover:scale-105 active:scale-95'
        }`}
      >
        {open ? (
          <X size={20} />
        ) : (
          <>
            <span className="relative flex items-center justify-center">
              <span className="absolute inset-0 rounded-full bg-white/40 animate-ping opacity-40" />
              <Sparkles size={20} className="fill-slate-950 relative" />
            </span>
            <span className="hidden md:inline font-bold tracking-tight">Ask AI</span>
          </>
        )}
      </button>

      {/* ── Frosted Glass AI Chat Drawer ── */}
      {open && (
        <div className="fixed inset-x-3 bottom-40 md:inset-x-auto md:right-7 md:bottom-22 md:w-[410px] z-50 animate-page-enter">
          <div className="bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 rounded-3xl shadow-2xl shadow-black/60 overflow-hidden flex flex-col max-h-[72vh] md:max-h-[560px]">
            {/* Header with Language Switcher & Reset */}
            <div className="px-4 py-3 bg-gradient-to-r from-emerald-500/15 via-slate-900 to-sky-500/15 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-sky-500 flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
                  <Sparkles size={17} className="text-slate-950 fill-slate-950" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-white leading-none">Fitness_Stage AI</h3>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                    {lang === 'hi' ? 'लाइव हिंदी फिटनेस कोच' : 'Live Gemini Fitness Coach'}
                  </p>
                </div>
              </div>

              {/* EN / हिंदी Toggle + Reset + Close */}
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="flex items-center bg-slate-950/90 border border-slate-800 rounded-xl p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => switchLanguage('en')}
                    className={`px-2 py-1 rounded-lg transition-colors ${
                      lang === 'en'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => switchLanguage('hi')}
                    className={`px-2 py-1 rounded-lg transition-colors ${
                      lang === 'hi'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    हिंदी
                  </button>
                </div>

                <button
                  type="button"
                  onClick={clearChat}
                  title="New conversation"
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <RotateCcw size={14} />
                </button>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Message Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={idx}
                    className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}
                  >
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border ${
                        isUser
                          ? 'bg-sky-500/15 border-sky-500/30 text-sky-400'
                          : msg.isError
                          ? 'bg-red-500/15 border-red-500/30 text-red-400'
                          : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                      }`}
                    >
                      {isUser ? <User size={13} /> : msg.isError ? <AlertTriangle size={13} /> : <Bot size={14} />}
                    </div>

                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line max-w-[82%] ${
                        isUser
                          ? 'bg-gradient-to-r from-sky-500 to-blue-500 text-slate-950 font-medium rounded-tr-sm'
                          : msg.isError
                          ? 'bg-red-950/50 border border-red-500/30 text-red-200 rounded-tl-sm'
                          : 'bg-slate-800/90 border border-slate-700/60 text-slate-200 rounded-tl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}

              {sending && (
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                    <Loader2 size={13} className="animate-spin" />
                  </div>
                  <div className="bg-slate-800/90 border border-slate-700/60 rounded-2xl rounded-tl-sm px-3.5 py-2 text-xs text-slate-400">
                    {lang === 'hi' ? 'AI जवाब लिख रहा है…' : 'Generating personalized answer…'}
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-4 pb-2 flex gap-1.5 overflow-x-auto">
              {PROMPTS_BY_LANG[lang].map(prompt => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendQuery(prompt)}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-emerald-500/15 border border-slate-700/70 hover:border-emerald-500/30 text-[11px] text-slate-300 hover:text-emerald-300 transition-colors"
                >
                  <Dumbbell size={11} className="text-emerald-400" />
                  <span>{prompt}</span>
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <div className="p-3 border-t border-slate-800 bg-slate-950/60">
              <div className="flex items-center gap-2 bg-slate-900 border border-slate-700/80 focus-within:border-emerald-500/60 rounded-2xl px-3 py-1.5 transition-colors">
                <input
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    lang === 'hi'
                      ? 'वर्कआउट, डाइट या गोल्स के बारे में पूछें…'
                      : 'Ask any fitness, diet, or workout question…'
                  }
                  className="flex-1 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none py-1"
                />
                <button
                  type="button"
                  onClick={() => sendQuery()}
                  disabled={!input.trim() || sending}
                  aria-label="Send message"
                  className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95"
                >
                  <Send size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}