import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Bot, Check, CheckCircle2, Copy, ExternalLink, Key, Loader2, Send, X } from 'lucide-react';
import {
  getSavedGeminiApiKey,
  getSavedGeminiModel,
  saveGeminiApiKey,
  sendGeminiCoachTurn,
  type CoachChatMessage,
} from '../../pythagoras/viceCityGeminiClient';
import { GEMINI_APP_URL } from '../../pythagoras/viceCityPromptBuilder';

interface KiCoachChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  missionLabel: string;
  systemPrompt: string;
}

const SOLVED_TAG = '[GEKNACKT]';

/**
 * Renders lightweight inline **bold** markdown cleanly without raw asterisks.
 */
function renderFormattedChatText(text: string): React.ReactNode {
  const cleaned = text.replace(/\[GEKNACKT\]/g, '').trim();
  const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} style={{ color: '#00F0FF', fontWeight: 900 }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const KiCoachChatModal: React.FC<KiCoachChatModalProps> = ({
  isOpen,
  onClose,
  missionLabel,
  systemPrompt,
}) => {
  const [apiKey, setApiKey] = useState<string>(() => getSavedGeminiApiKey());
  const [keyDraft, setKeyDraft] = useState<string>(() => getSavedGeminiApiKey());
  const [messages, setMessages] = useState<CoachChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedFallback, setCopiedFallback] = useState(false);
  const [isTaskSolved, setIsTaskSolved] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const initializedForPromptRef = useRef<string | null>(null);

  const callCoach = useCallback(
    async (nextMessages: CoachChatMessage[], activeKey: string) => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const res = await sendGeminiCoachTurn({
          apiKey: activeKey,
          model: getSavedGeminiModel(),
          systemInstruction: systemPrompt,
          messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
        });
        const solvedNow = res.replyText.includes(SOLVED_TAG);
        if (solvedNow) {
          setIsTaskSolved(true);
        }
        const reply: CoachChatMessage = {
          id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          role: 'model',
          text: res.replyText,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, reply]);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unbekannter Fehler beim KI-Coach.');
      } finally {
        setIsLoading(false);
      }
    },
    [systemPrompt]
  );

  // Sync key & auto-start first Socratic question when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const latestKey = getSavedGeminiApiKey();
    setApiKey(latestKey);
    setKeyDraft(latestKey);

    if (latestKey && initializedForPromptRef.current !== systemPrompt) {
      initializedForPromptRef.current = systemPrompt;
      setMessages([]);
      setIsTaskSolved(false);
      void callCoach([], latestKey);
    }
  }, [isOpen, systemPrompt, callCoach]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [messages, isLoading]);

  useEffect(() => {
    if (isOpen && apiKey && !isLoading) {
      inputRef.current?.focus();
    }
  }, [isOpen, apiKey, isLoading]);

  if (!isOpen) return null;

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = keyDraft.trim();
    if (!clean) return;
    saveGeminiApiKey(clean);
    setApiKey(clean);
    initializedForPromptRef.current = systemPrompt;
    setMessages([]);
    void callCoach([], clean);
  };

  const handleSend = (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || isLoading || !apiKey) return;
    const userMsg: CoachChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput('');
    void callCoach(next, apiKey);
  };

  const handleCopyFallback = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(systemPrompt);
      }
    } catch {
      // ignore
    }
    setCopiedFallback(true);
    window.open(GEMINI_APP_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      role="dialog"
      aria-label="In-Game KI-Coach Chat"
      data-testid="ki-coach-chat-modal"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        backgroundColor: 'rgba(2, 6, 23, 0.78)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(620px, 100%)',
          maxHeight: '86vh',
          backgroundColor: '#0B0E22',
          border: '1.5px solid rgba(0, 240, 255, 0.45)',
          borderRadius: '20px',
          color: '#F8FAFC',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '0.95rem 1.2rem',
            borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            backgroundColor: 'rgba(15, 20, 46, 0.95)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '10px',
                backgroundColor: 'rgba(0, 240, 255, 0.16)',
                border: '1px solid #00F0FF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Bot size={20} color="#00F0FF" />
            </div>
            <div>
              <div style={{ fontSize: '0.96rem', fontWeight: 900, color: '#FFFFFF' }}>
                Rico KI-Coach <span style={{ color: '#00F0FF', fontSize: '0.76rem' }}>· LIVE</span>
              </div>
              <div style={{ fontSize: '0.76rem', color: '#94A3B8' }}>{missionLabel}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <button
              type="button"
              onClick={handleCopyFallback}
              className="vice-btn-ghost"
              style={{
                padding: '0.35rem 0.65rem',
                fontSize: '0.74rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
              title="Prompt kopieren & in Gemini-App öffnen"
            >
              {copiedFallback ? <Check size={13} color="#00E676" /> : <Copy size={13} />}
              Gemini App
              <ExternalLink size={11} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Chat schließen"
              style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 4 }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Body: API Key Setup OR Live Chat */}
        {!apiKey ? (
          <div style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#00F0FF', fontWeight: 800, fontSize: '0.92rem' }}>
              <Key size={17} />
              Einmalig Gemini API-Key aktivieren (kostenlos über Google AI Studio)
            </div>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#CBD5E1', lineHeight: 1.5 }}>
              Der Key bleibt ausschließlich lokal in diesem Browser gespeichert und aktiviert den direkten 1-zu-1 Chat im Spiel.
            </p>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: '#00F0FF',
                fontSize: '0.84rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                width: 'fit-content',
              }}
            >
              Kostenlosen Key bei Google AI Studio erstellen
              <ExternalLink size={13} />
            </a>

            <form onSubmit={handleSaveKey} style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
              <input
                type="password"
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
                placeholder="AIza..."
                aria-label="Gemini API-Key"
                style={{
                  flex: '1 1 240px',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '10px',
                  border: '1.5px solid rgba(0, 240, 255, 0.45)',
                  backgroundColor: '#060814',
                  color: '#FFFFFF',
                  fontSize: '0.92rem',
                }}
              />
              <button
                type="submit"
                disabled={!keyDraft.trim()}
                className="vice-btn-cyan"
                style={{ padding: '0.65rem 1.1rem', fontSize: '0.88rem' }}
              >
                Speichern & Chat starten
              </button>
            </form>

            <div style={{ borderTop: '1px solid rgba(148, 163, 184, 0.2)', paddingTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#94A3B8' }}>
                Kein Key zur Hand? Nutze einfach die Gemini-App:
              </span>
              <button
                type="button"
                onClick={handleCopyFallback}
                className="vice-btn-ghost"
                style={{ padding: '0.5rem 0.85rem', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Copy size={14} />
                Prompt kopieren & Gemini öffnen
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Chat Thread */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '1rem 1.2rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
                minHeight: 240,
              }}
            >
              {messages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '86%',
                    padding: '0.75rem 0.95rem',
                    borderRadius: m.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                    backgroundColor:
                      m.role === 'user' ? 'rgba(255, 46, 147, 0.22)' : 'rgba(18, 24, 54, 0.95)',
                    border:
                      m.role === 'user'
                        ? '1px solid rgba(255, 46, 147, 0.5)'
                        : '1px solid rgba(0, 240, 255, 0.3)',
                    color: '#F8FAFC',
                    fontSize: '0.92rem',
                    lineHeight: 1.5,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {renderFormattedChatText(m.text)}
                </div>
              ))}

              {isLoading && (
                <div
                  style={{
                    alignSelf: 'flex-start',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.6rem 0.9rem',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(18, 24, 54, 0.8)',
                    color: '#00F0FF',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                  }}
                >
                  <Loader2 size={15} />
                  Rico denkt kurz nach...
                </div>
              )}

              {errorMsg && (
                <div
                  style={{
                    padding: '0.75rem 0.95rem',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(255, 184, 0, 0.14)',
                    border: '1px solid rgba(255, 184, 0, 0.5)',
                    color: '#FDE68A',
                    fontSize: '0.84rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.45rem',
                  }}
                >
                  <span>{errorMsg}</span>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => void callCoach(messages, apiKey)}
                      className="vice-btn-ghost"
                      style={{ padding: '0.35rem 0.7rem', fontSize: '0.76rem' }}
                    >
                      Nochmal versuchen
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        saveGeminiApiKey('');
                        setApiKey('');
                      }}
                      className="vice-btn-ghost"
                      style={{ padding: '0.35rem 0.7rem', fontSize: '0.76rem' }}
                    >
                      API-Key ändern
                    </button>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Auto-Finish Banner when Rico signals [GEKNACKT] */}
            {isTaskSolved && (
              <div
                data-testid="ki-coach-solved-banner"
                style={{
                  margin: '0 1.1rem 0.4rem',
                  padding: '0.75rem 1rem',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(0, 230, 118, 0.14)',
                  border: '1.5px solid #00E676',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.6rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#00E676', fontWeight: 800, fontSize: '0.88rem' }}>
                  <CheckCircle2 size={18} />
                  Aufgabe geknackt! Du kannst das Ergebnis jetzt eintragen.
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="vice-btn-cyan"
                  style={{
                    padding: '0.5rem 0.95rem',
                    fontSize: '0.84rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  Zurück zur Aufgabe
                  <ArrowRight size={15} />
                </button>
              </div>
            )}

            {/* Message Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              style={{
                padding: '0.75rem 1.1rem 1rem',
                borderTop: '1px solid rgba(148, 163, 184, 0.14)',
                display: 'flex',
                gap: '0.55rem',
              }}
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                disabled={isLoading}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Deine Antwort oder Frage..."
                aria-label="Nachricht an den KI-Coach"
                style={{
                  flex: 1,
                  padding: '0.68rem 0.9rem',
                  borderRadius: '12px',
                  border: '1.5px solid rgba(0, 240, 255, 0.4)',
                  backgroundColor: '#060814',
                  color: '#FFFFFF',
                  fontSize: '0.94rem',
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="vice-btn-cyan"
                style={{
                  padding: '0.68rem 1.05rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                <Send size={15} />
                Senden
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
