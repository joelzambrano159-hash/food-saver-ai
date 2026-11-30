import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { AiAvatar } from './AiAvatar';
import { FoodItem } from '../types';
import { buildInsights, isUrgent, loadDismissed } from '../Utils/aiInsights';

interface AiNudgeProps {
  items: FoodItem[];
  /** false mientras carga el splash o cuando ya estás en la pantalla del Consultor. */
  enabled: boolean;
  onOpen: () => void;
}

// Aviso amistoso del asistente: aparece una vez por sesión, poco después de entrar,
// si hay algo urgente (por ejemplo lotes por vencer), con acceso directo al Consultor IA.
export const AiNudge: React.FC<AiNudgeProps> = ({ items, enabled, onOpen }) => {
  const [visible, setVisible] = useState(false);
  const shown = useRef(false);

  const urgent = useMemo(() => {
    const d = loadDismissed();
    return buildInsights(items).filter((i) => isUrgent(i) && !d.snoozed.includes(i.id) && !d.done.includes(i.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, enabled]);

  useEffect(() => {
    if (!enabled) {
      setVisible(false);
      return;
    }
    if (shown.current || urgent.length === 0) return;
    const t = setTimeout(() => {
      shown.current = true;
      setVisible(true);
    }, 2500);
    return () => clearTimeout(t);
  }, [enabled, urgent.length]);

  if (!visible || urgent.length === 0) return null;
  const top = urgent[0];

  return (
    <div className="fixed bottom-6 right-4 sm:right-6 z-40 w-[calc(100vw-2rem)] max-w-sm animate-in slide-in-from-bottom-4 fade-in">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl shadow-slate-900/15 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <AiAvatar mood="alert" size={56} className="shrink-0 -mt-1" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-900">Hola, soy Savi, tu asistente</p>
            <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
              {urgent.length === 1
                ? `Hay algo que conviene revisar: ${top.title}.`
                : `Hay ${urgent.length} cosas que conviene revisar hoy. La más urgente: ${top.title}.`}
            </p>
            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={() => {
                  setVisible(false);
                  onOpen();
                }}
                className="px-3.5 py-1.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-semibold cursor-pointer shadow-xs shadow-green-500/20"
              >
                Revisar con la IA
              </button>
              <button
                onClick={() => setVisible(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                Más tarde
              </button>
            </div>
          </div>
          <button
            onClick={() => setVisible(false)}
            aria-label="Cerrar"
            className="p-1 rounded-lg text-slate-300 hover:text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
