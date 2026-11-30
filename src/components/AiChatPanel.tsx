import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  Send,
  Mic,
  MicOff,
  RotateCcw,
  Copy,
  Check,
  Loader2,
  Clock,
  PackagePlus,
  Percent,
  Leaf,
  Lightbulb,
  LayoutDashboard,
  Wand2,
} from 'lucide-react';
import { FoodItem } from '../types';
import { Insight } from '../Utils/aiInsights';
import {
  answerLocal,
  AssistantReply,
  offlineFallback,
  ReplyAction,
  ReplyRow,
  STARTERS,
} from '../Utils/aiAssistant';
import { askClaude, checkServer, ServerStatus } from '../Utils/aiClient';

export interface AiChatHandle {
  /** "Preguntar a la IA" desde un aviso del panel de alertas. */
  askAbout: (insight: Insight) => void;
}

interface AiChatPanelProps {
  items: FoodItem[];
  insights: Insight[];
  movementCount: number;
  /** Datos en vivo que se envían a Claude como contexto. */
  buildContext: () => unknown;
  onAction: (action: ReplyAction) => void;
}

interface Msg {
  id: number;
  sender: 'user' | 'ai';
  text: string;
  time: string;
  rows?: ReplyRow[];
  actions?: ReplyAction[];
  followUps?: string[];
  source?: 'local' | 'claude' | 'offline';
  /** Pregunta original (para "Profundizar con Claude"). */
  question?: string;
  /** Se escribe letra a letra al aparecer. */
  animate?: boolean;
}

const nowTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const STARTER_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  summary: LayoutDashboard,
  expiry: Clock,
  restock: PackagePlus,
  discount: Percent,
  impact: Leaf,
  ideas: Lightbulb,
};

const PLACEHOLDERS = [
  '¿Cuánto queda de salmón?',
  '¿Qué descuento le pongo al pan?',
  '¿Qué vence mañana?',
  'Calcula el 18% de 250',
  '¿Qué hago con las fresas sobrantes?',
  '¿Cómo registro una venta?',
];

// ─── Texto enriquecido (negritas, listas) ─────────────────────────────────────

const inline = (s: string): React.ReactNode[] =>
  s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**') && p.length > 4) return <strong key={i} className="font-bold text-slate-900">{p.slice(2, -2)}</strong>;
    if (p.startsWith('`') && p.endsWith('`') && p.length > 2)
      return <code key={i} className="px-1 py-0.5 rounded bg-slate-200/70 text-[11px] font-mono">{p.slice(1, -1)}</code>;
    return <React.Fragment key={i}>{p}</React.Fragment>;
  });

const Rich: React.FC<{ text: string; user?: boolean }> = ({ text, user }) => {
  // Mientras se escribe, cierra negritas/códigos a medias para que no se vean los asteriscos.
  let t = text;
  if ((t.match(/\*\*/g) || []).length % 2) t += '**';
  if ((t.match(/`/g) || []).length % 2) t += '`';
  return (
    <div className="space-y-1">
      {t.split('\n').map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;
        const bullet = /^\s*[-•]\s+(.*)$/.exec(line);
        if (bullet)
          return (
            <div key={i} className="flex gap-2">
              <span className={`mt-[7px] w-1 h-1 rounded-full shrink-0 ${user ? 'bg-white/70' : 'bg-green-500'}`} />
              <span>{inline(bullet[1])}</span>
            </div>
          );
        const num = /^\s*(\d+)\.\s+(.*)$/.exec(line);
        if (num)
          return (
            <div key={i} className="flex gap-2">
              <span className="font-bold text-green-600 shrink-0 w-4">{num[1]}.</span>
              <span>{inline(num[2])}</span>
            </div>
          );
        return <div key={i}>{inline(line)}</div>;
      })}
    </div>
  );
};

// Escribe el texto poco a poco; un clic lo muestra completo.
const Typewriter: React.FC<{ text: string; onTick: () => void; onDone: () => void }> = ({ text, onTick, onDone }) => {
  const [n, setN] = useState(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const tickRef = useRef(onTick);
  tickRef.current = onTick;

  useEffect(() => {
    if (n >= text.length) {
      doneRef.current();
      return;
    }
    const step = Math.max(2, Math.ceil(text.length / 110));
    const t = setTimeout(() => {
      setN((v) => Math.min(text.length, v + step));
      tickRef.current();
    }, 16);
    return () => clearTimeout(t);
  }, [n, text]);

  return (
    <div onClick={() => setN(text.length)} className="cursor-default">
      <Rich text={text.slice(0, n)} />
    </div>
  );
};

const TONE: Record<NonNullable<ReplyRow['tone']>, string> = {
  good: 'text-emerald-600',
  warn: 'text-orange-500',
  bad: 'text-red-600',
  muted: 'text-slate-600',
};

const RowsList: React.FC<{ rows: ReplyRow[] }> = ({ rows }) => (
  <div className="mt-2.5 rounded-xl bg-white border border-slate-100 divide-y divide-slate-100 overflow-hidden">
    {rows.map((r, i) => (
      <div key={i} className="px-3 py-2">
        <div className="flex items-start justify-between gap-3">
          <span className="text-[11px] text-slate-500 leading-snug">{r.label}</span>
          {r.value && <span className={`text-[11px] font-bold text-right leading-snug tabular-nums ${TONE[r.tone ?? 'muted']}`}>{r.value}</span>}
        </div>
        {typeof r.bar === 'number' && (
          <div className="mt-1.5 h-1 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300" style={{ width: `${Math.max(2, Math.min(100, r.bar))}%` }} />
          </div>
        )}
      </div>
    ))}
  </div>
);

// ─── Panel ───────────────────────────────────────────────────────────────────

export const AiChatPanel = forwardRef<AiChatHandle, AiChatPanelProps>(
  ({ items, insights, movementCount, buildContext, onAction }, ref) => {
    const idRef = useRef(0);
    const nextId = () => ++idRef.current;

    const greeting = useMemo<Msg>(() => {
      const urgent = insights.filter((i) => i.severity === 'critical' || i.severity === 'warning');
      const text = urgent.length
        ? `¡Hola! Soy tu asistente de FoodSaver. Revisé tu inventario y hay **${urgent.length}** ${
            urgent.length === 1 ? 'cosa que merece' : 'cosas que merecen'
          } tu atención. Pregúntame lo que quieras: tu inventario, precios, descuentos, la app, cálculos… o toca una de estas opciones.`
        : '¡Hola! Soy tu asistente de FoodSaver. Tu inventario está en orden por ahora. Pregúntame lo que quieras: stock, precios, descuentos, la app, cálculos…';
      return { id: 0, sender: 'ai', text, time: nowTime(), source: 'local' };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const [messages, setMessages] = useState<Msg[]>([greeting]);
    const [typed, setTyped] = useState<Set<number>>(() => new Set([0]));
    const [input, setInput] = useState('');
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState<ServerStatus>('checking');
    const [placeholderIdx, setPlaceholderIdx] = useState(0);
    const [listening, setListening] = useState(false);
    const [copied, setCopied] = useState<number | null>(null);

    const cardRef = useRef<HTMLDivElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const recRef = useRef<any>(null);
    const messagesRef = useRef(messages);
    messagesRef.current = messages;

    const SpeechRec = typeof window !== 'undefined' ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : null;

    useEffect(() => {
      let alive = true;
      checkServer().then((s) => alive && setStatus(s));
      return () => {
        alive = false;
      };
    }, []);

    useEffect(() => {
      if (input || busy) return;
      const t = setInterval(() => setPlaceholderIdx((i) => (i + 1) % PLACEHOLDERS.length), 3500);
      return () => clearInterval(t);
    }, [input, busy]);

    const scrollDown = useCallback(() => {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }, []);

    useEffect(() => {
      // Con solo el saludo se muestra desde arriba; con conversación, siempre al último mensaje.
      if (messages.length === 1) {
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
      } else {
        scrollDown();
      }
    }, [messages, busy, typed, scrollDown]);

    const markTyped = useCallback((id: number) => setTyped((s) => (s.has(id) ? s : new Set(s).add(id))), []);

    const pushUser = (text: string) => setMessages((m) => [...m, { id: nextId(), sender: 'user', text, time: nowTime() }]);
    const pushAi = (reply: Partial<Msg> & { text: string }) =>
      setMessages((m) => [...m, { id: nextId(), sender: 'ai', time: nowTime(), animate: true, ...reply }]);

    const ctx = () => ({ items, insights, movementCount });

    const historyForClaude = () =>
      messagesRef.current
        .filter((m) => m.id !== 0)
        .slice(-10)
        .map((m) => ({ role: m.sender === 'user' ? ('user' as const) : ('assistant' as const), content: m.text }));

    const callClaude = async (text: string) => {
      const res = await askClaude(text, historyForClaude(), buildContext());
      if (res.reply) {
        pushAi({ text: res.reply, source: 'claude', followUps: ['¿Qué me recomiendas hacer hoy?'] });
      } else {
        const fb: AssistantReply = offlineFallback();
        const why = res.reachable ? `No pude consultar a Claude: ${res.error}` : '';
        pushAi({ ...fb, text: why ? `${why}\n\n${fb.text}` : fb.text, source: 'offline' });
        if (!res.reachable) setStatus('offline');
      }
    };

    const send = async (raw: string, forceClaude = false) => {
      const text = raw.trim();
      if (!text || busy) return;
      setInput('');
      pushUser(text);
      setBusy(true);
      try {
        const local = forceClaude ? { handled: false, text: '' } : answerLocal(text, ctx());
        if (local.handled) {
          await sleep(350 + Math.random() * 350);
          pushAi({ ...local, source: 'local', question: text });
        } else {
          const st = status === 'checking' ? await checkServer() : status;
          if (st === 'online') {
            await callClaude(text);
          } else {
            await sleep(400);
            if (st === 'nokey') {
              const fb = offlineFallback();
              pushAi({
                ...fb,
                text: fb.text.replace('Esa consulta es más abierta', 'El servidor de IA está encendido pero le falta la API key. Esa consulta es más abierta'),
                source: 'offline',
              });
            } else {
              pushAi({ ...offlineFallback(), source: 'offline' });
            }
          }
        }
      } finally {
        setBusy(false);
      }
    };

    const sendRef = useRef(send);
    sendRef.current = send;

    useImperativeHandle(ref, () => ({
      askAbout: (insight: Insight) => {
        cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        pushUser(insight.question);
        setBusy(true);
        setTimeout(() => {
          pushAi({
            text: insight.answer,
            source: 'local',
            actions: insight.actions.map((a) => ({ type: a.type, label: a.label, primary: a.primary, itemId: insight.itemId })),
            followUps: ['¿Qué más debería revisar hoy?'],
          });
          setBusy(false);
        }, 650);
      },
    }));

    const reset = () => {
      recRef.current?.stop?.();
      setMessages([{ ...greeting, time: nowTime() }]);
      setTyped(new Set([0]));
      setInput('');
      setBusy(false);
    };

    const copy = async (m: Msg) => {
      try {
        await navigator.clipboard.writeText(m.text.replace(/\*\*/g, ''));
        setCopied(m.id);
        setTimeout(() => setCopied(null), 1500);
      } catch {
        /* sin permiso de portapapeles */
      }
    };

    const toggleMic = () => {
      if (!SpeechRec) return;
      if (listening) {
        recRef.current?.stop?.();
        return;
      }
      try {
        const rec = new SpeechRec();
        rec.lang = 'es-PE';
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.onresult = (e: any) => {
          const said = e.results?.[0]?.[0]?.transcript;
          if (said) sendRef.current(said);
        };
        rec.onend = () => setListening(false);
        rec.onerror = () => setListening(false);
        recRef.current = rec;
        rec.start();
        setListening(true);
      } catch {
        setListening(false);
      }
    };

    const refreshStatus = async () => {
      setStatus('checking');
      setStatus(await checkServer(true));
    };

    const onlyGreeting = messages.length === 1;
    const lastAiId = [...messages].reverse().find((m) => m.sender === 'ai')?.id;
    const topInsights = insights.filter((i) => i.kind !== 'win').slice(0, 3);

    const pill =
      status === 'online'
        ? { dot: 'bg-emerald-500', text: 'Claude conectado', cls: 'bg-emerald-50 text-emerald-700 border-emerald-100', tip: 'El servidor de IA responde. Puedes preguntar cualquier tema.' }
        : status === 'nokey'
        ? { dot: 'bg-orange-400', text: 'Falta API key', cls: 'bg-orange-50 text-orange-700 border-orange-100', tip: 'El servidor está encendido pero no tiene ANTHROPIC_API_KEY en .env. Toca para reintentar.' }
        : status === 'checking'
        ? { dot: 'bg-slate-300 animate-pulse', text: 'Conectando…', cls: 'bg-slate-50 text-slate-500 border-slate-200', tip: 'Comprobando el servidor de IA' }
        : { dot: 'bg-slate-400', text: 'Modo local', cls: 'bg-slate-50 text-slate-600 border-slate-200', tip: 'Respondo con los datos de tu inventario sin conexión a Claude. Para consultas abiertas, enciende el servidor (npm.cmd run server). Toca para reintentar.' };

    return (
      <div
        ref={cardRef}
        className="lg:col-span-5 lg:sticky lg:top-4 self-start bg-white rounded-[2rem] p-5 sm:p-6 border border-slate-100 shadow-sm flex flex-col h-[680px]"
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-700 text-white flex items-center justify-center shadow-md shrink-0">
              <Sparkles className="w-[18px] h-[18px]" />
              <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${pill.dot}`} />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold font-heading text-sm text-slate-900 truncate">Asistente FoodSaver</h3>
              <p className="text-[11px] text-slate-400 truncate">Pregúntame sobre tu inventario o lo que necesites</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={refreshStatus}
              title={pill.tip}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer ${pill.cls}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${pill.dot}`} />
              {pill.text}
            </button>
            <button onClick={reset} title="Nueva conversación" className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Conversación */}
        <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto py-4 space-y-4 pr-1">
          {messages.map((m) => {
            const isUser = m.sender === 'user';
            const done = !m.animate || typed.has(m.id);
            return (
              <div key={m.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                <div className={`flex items-end gap-2 max-w-[92%] ${isUser ? 'flex-row-reverse' : ''}`}>
                  {!isUser && (
                    <div className="w-6 h-6 rounded-lg bg-green-600 text-white flex items-center justify-center shrink-0 mb-0.5">
                      <Sparkles className="w-3 h-3" />
                    </div>
                  )}
                  <div
                    className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                      isUser ? 'bg-green-600 text-white rounded-br-md shadow-xs' : 'bg-slate-50 text-slate-800 border border-slate-100 rounded-bl-md'
                    }`}
                  >
                    {isUser ? (
                      <Rich text={m.text} user />
                    ) : m.animate && !typed.has(m.id) ? (
                      <Typewriter text={m.text} onTick={scrollDown} onDone={() => markTyped(m.id)} />
                    ) : (
                      <Rich text={m.text} />
                    )}
                    {done && m.rows && m.rows.length > 0 && <RowsList rows={m.rows} />}
                  </div>
                </div>

                {done && !isUser && (
                  <div className="pl-8 mt-1.5 max-w-[92%] space-y-2 animate-in fade-in">
                    {m.actions && m.actions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {m.actions.map((a, i) => (
                          <button
                            key={a.type + a.label + i}
                            onClick={() => onAction(a)}
                            className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                              a.primary ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            }`}
                          >
                            {a.label}
                          </button>
                        ))}
                      </div>
                    )}
                    {m.id === lastAiId && m.followUps && m.followUps.length > 0 && !busy && (
                      <div className="flex flex-wrap gap-1.5">
                        {m.followUps.map((f) => (
                          <button
                            key={f}
                            onClick={() => send(f)}
                            className="px-2.5 py-1 rounded-full bg-green-50 hover:bg-green-100 text-green-700 border border-green-100 text-[11px] font-semibold cursor-pointer text-left"
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-3 text-[10px] text-slate-400">
                      <span>{m.time}</span>
                      {m.source === 'claude' && <span className="text-emerald-600 font-semibold">Claude</span>}
                      <button onClick={() => copy(m)} className="inline-flex items-center gap-1 hover:text-slate-600 cursor-pointer">
                        {copied === m.id ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
                        {copied === m.id ? 'Copiado' : 'Copiar'}
                      </button>
                      {status === 'online' && m.source === 'local' && m.question && m.id === lastAiId && !busy && (
                        <button onClick={() => send(m.question!, true)} className="inline-flex items-center gap-1 text-green-700 font-semibold hover:underline cursor-pointer">
                          <Wand2 className="w-3 h-3" /> Profundizar con Claude
                        </button>
                      )}
                    </div>
                  </div>
                )}
                {isUser && <span className="text-[10px] text-slate-400 mt-1 px-1">{m.time}</span>}
              </div>
            );
          })}

          {onlyGreeting && (
            <div className="space-y-3 animate-in fade-in">
              <div className="grid grid-cols-2 gap-2">
                {STARTERS.map((s) => {
                  const Icon = STARTER_ICON[s.key] ?? Sparkles;
                  return (
                    <button
                      key={s.key}
                      onClick={() => send(s.question)}
                      className="group text-left p-3 rounded-2xl border border-slate-100 bg-white hover:border-green-200 hover:bg-green-50/50 hover:shadow-sm transition-all cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-lg bg-green-50 text-green-600 group-hover:bg-green-100 flex items-center justify-center mb-1.5">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <p className="text-xs font-bold text-slate-800 leading-tight">{s.title}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{s.hint}</p>
                    </button>
                  );
                })}
              </div>
              {topInsights.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Hoy te sugiero revisar</p>
                  <div className="flex flex-wrap gap-1.5">
                    {topInsights.map((i) => (
                      <button
                        key={i.id}
                        onClick={() => {
                          pushUser(i.question);
                          setBusy(true);
                          setTimeout(() => {
                            pushAi({
                              text: i.answer,
                              source: 'local',
                              actions: i.actions.map((a) => ({ type: a.type, label: a.label, primary: a.primary, itemId: i.itemId })),
                              followUps: ['¿Qué más debería revisar hoy?'],
                            });
                            setBusy(false);
                          }, 600);
                        }}
                        title={i.question}
                        className="max-w-full truncate px-2.5 py-1 rounded-full bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-100 text-[11px] font-semibold cursor-pointer"
                      >
                        {i.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {busy && (
            <div className="flex items-end gap-2">
              <div className="w-6 h-6 rounded-lg bg-green-600 text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-3 h-3" />
              </div>
              <div className="px-3.5 py-3 rounded-2xl rounded-bl-md bg-slate-50 border border-slate-100 flex items-center gap-1">
                {[0, 1, 2].map((d) => (
                  <span key={d} className="w-1.5 h-1.5 rounded-full bg-green-500 animate-bounce" style={{ animationDelay: `${d * 140}ms` }} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Entrada */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="pt-3 border-t border-slate-100 shrink-0"
        >
          <div className="relative flex items-center gap-1.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? 'Te escucho…' : PLACEHOLDERS[placeholderIdx]}
              className="w-full bg-slate-50 text-xs text-slate-900 placeholder-slate-400 pl-4 pr-[5.25rem] py-3 rounded-xl border border-slate-200 focus:border-green-500 focus:outline-none"
            />
            <div className="absolute right-1.5 flex items-center gap-1">
              {SpeechRec && (
                <button
                  type="button"
                  onClick={toggleMic}
                  title={listening ? 'Detener' : 'Preguntar con la voz'}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors ${listening ? 'bg-red-50 text-red-600 animate-pulse' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
                >
                  {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
              )}
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="p-2 text-white bg-green-600 hover:bg-green-700 disabled:bg-slate-200 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer shadow-xs"
              >
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }
);
AiChatPanel.displayName = 'AiChatPanel';
