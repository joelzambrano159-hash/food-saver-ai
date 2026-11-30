import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Leaf, Sparkles } from 'lucide-react';

// ─── Ajustes rápidos ────────────────────────────────────────────────────────
const STEPS = [
  'Iniciando plataforma',
  'Cargando inventario y lotes',
  'Sincronizando alertas de vencimiento',
  'Preparando panel de impacto ESG',
];
const STEP_MS = 850; // duración de cada paso
const TOTAL_MS = STEP_MS * STEPS.length; // duración total de la carga (~3.4 s)
const FADE_MS = 600; // desvanecimiento final

interface SplashScreenProps {
  // Se llama cuando el splash terminó de desvanecerse y ya puede desmontarse.
  onFinish: () => void;
}

// Pantalla de carga corporativa: marca, lema, barra de progreso y estado de la
// carga. Termina sola; Esc / Enter la saltan.
export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [step, setStep] = useState(0);
  const [leaving, setLeaving] = useState(false);

  // onFinish en un ref para que un re-render de App no reinicie los timers.
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const skip = useCallback(() => setLeaving(true), []);

  // Avanza el texto de estado; tras el último paso empieza el fade-out.
  useEffect(() => {
    if (leaving) return;
    const t = setTimeout(() => {
      if (step >= STEPS.length - 1) setLeaving(true);
      else setStep((s) => s + 1);
    }, STEP_MS);
    return () => clearTimeout(t);
  }, [step, leaving]);

  // Al terminar el fade-out, avisa a App para desmontar el splash.
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => onFinishRef.current(), FADE_MS);
    return () => clearTimeout(t);
  }, [leaving]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') skip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [skip]);

  return (
    <div
      role="status"
      aria-label="Cargando FoodSaver AI"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden text-white ${
        leaving ? 'pointer-events-none' : ''
      }`}
      style={{
        background: 'linear-gradient(160deg, #04170f 0%, #0A2E1C 48%, #0C3620 100%)',
        opacity: leaving ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease-out`,
      }}
    >
      <style>{`
        @keyframes fs-fill { from { width: 0%; } to { width: 100%; } }
        @keyframes fs-fade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fs-glow { 0%, 100% { opacity: .55; transform: scale(1); } 50% { opacity: .85; transform: scale(1.06); } }
      `}</style>

      {/* Cuadrícula sutil que se desvanece hacia los bordes */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          WebkitMaskImage: 'radial-gradient(ellipse at center, #000 20%, transparent 72%)',
          maskImage: 'radial-gradient(ellipse at center, #000 20%, transparent 72%)',
        }}
      />

      {/* Resplandor detrás de la marca */}
      <div
        aria-hidden
        className="absolute h-[34rem] w-[34rem] rounded-full bg-emerald-500/20 blur-3xl"
        style={{ animation: 'fs-glow 4.5s ease-in-out infinite' }}
      />

      {/* Marca */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="relative flex h-20 w-20 items-center justify-center rounded-[1.4rem] bg-gradient-to-br from-emerald-400 to-green-700 shadow-2xl shadow-black/50 ring-1 ring-white/25">
          <Leaf className="h-10 w-10 text-white" strokeWidth={2} />
          <div className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0A2E1C] bg-[#0C3620] ring-1 ring-emerald-300/40">
            <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
          </div>
        </div>

        <h1 className="mt-7 font-heading text-[2rem] font-semibold tracking-tight sm:text-4xl">
          FoodSaver <span className="font-extrabold text-emerald-300">AI</span>
        </h1>

        <div className="mt-4 h-px w-20 bg-gradient-to-r from-transparent via-emerald-300/60 to-transparent" />

        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.34em] text-emerald-100/65 sm:text-xs">
          Gestión Circular de Alimentos
        </p>

        {/* Progreso */}
        <div className="mt-12 w-64 sm:w-72">
          <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-200"
              style={{ animation: `fs-fill ${TOTAL_MS}ms cubic-bezier(.4, 0, .2, 1) forwards` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-white/55">
            <span key={step} style={{ animation: 'fs-fade 350ms ease-out both' }}>
              {STEPS[step]}…
            </span>
            <span className="tabular-nums text-white/40">
              {String(step + 1).padStart(2, '0')} / {String(STEPS.length).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>

      {/* Pie corporativo */}
      <div className="absolute bottom-7 z-10 px-6 text-center">
        <p className="text-[11px] tracking-wide text-white/40">
          Plataforma de sostenibilidad y reducción de desperdicio alimentario
        </p>
        <p className="mt-1 text-[10px] tracking-[0.2em] text-white/25">© 2026 FOODSAVER AI</p>
      </div>
    </div>
  );
};
