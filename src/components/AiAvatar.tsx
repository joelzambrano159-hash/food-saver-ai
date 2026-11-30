import React, { useEffect, useId, useRef, useState } from 'react';
import type { AvatarMood } from '../Utils/aiBriefing';

interface AiAvatarProps {
  mood?: AvatarMood;
  /** true mientras "habla" (la boca se mueve). */
  talking?: boolean;
  size?: number;
  /** Ojos que siguen el cursor. */
  trackMouse?: boolean;
  className?: string;
}

// Savi: la mascota del asistente. Una hojita con carita — personaje original.
// Estados: normal (parpadea y flota), contento (saluda), alerta (se sacude y muestra "!").
const CSS = `
@keyframes savi-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
@keyframes savi-shadow { 0%,100% { transform: scale(1); opacity:.22 } 50% { transform: scale(.86); opacity:.14 } }
@keyframes savi-blink { 0%,92%,100% { transform: scaleY(1) } 95% { transform: scaleY(.08) } }
@keyframes savi-talk { 0%,100% { transform: scaleY(.35) } 50% { transform: scaleY(1) } }
@keyframes savi-sway { 0%,100% { transform: rotate(-5deg) } 50% { transform: rotate(6deg) } }
@keyframes savi-wave { 0%,100% { transform: rotate(0) } 25% { transform: rotate(-28deg) } 75% { transform: rotate(14deg) } }
@keyframes savi-shake { 0%,100% { transform: translateX(0) } 20% { transform: translateX(-3px) } 40% { transform: translateX(3px) } 60% { transform: translateX(-2px) } 80% { transform: translateX(2px) } }
@keyframes savi-pop { 0% { transform: scale(0); opacity:0 } 60% { transform: scale(1.25); opacity:1 } 100% { transform: scale(1); opacity:1 } }
@keyframes savi-twinkle { 0%,100% { opacity:.2; transform: scale(.6) } 50% { opacity:1; transform: scale(1) } }
.savi-float { animation: savi-float 3.6s ease-in-out infinite }
.savi-shadow { transform-origin: 100px 188px; animation: savi-shadow 3.6s ease-in-out infinite }
.savi-blink { transform-box: fill-box; transform-origin: center; animation: savi-blink 4.6s infinite }
.savi-talk { transform-box: fill-box; transform-origin: center; animation: savi-talk .34s ease-in-out infinite }
.savi-sway { transform-box: fill-box; transform-origin: 50% 100%; animation: savi-sway 3.2s ease-in-out infinite }
.savi-wave { transform-box: fill-box; transform-origin: 20% 80%; animation: savi-wave .9s ease-in-out infinite }
.savi-shake { animation: savi-shake .5s ease-in-out 2 }
.savi-pop { transform-box: fill-box; transform-origin: center; animation: savi-pop .35s ease-out both }
.savi-twinkle { transform-box: fill-box; transform-origin: center; animation: savi-twinkle 1.6s ease-in-out infinite }
@media (prefers-reduced-motion: reduce) {
  .savi-float,.savi-shadow,.savi-blink,.savi-talk,.savi-sway,.savi-wave,.savi-shake,.savi-twinkle { animation: none !important }
}
`;

export const AiAvatar: React.FC<AiAvatarProps> = ({ mood = 'idle', talking = false, size = 120, trackMouse = true, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  // Ids únicos: si hay varios Savi en pantalla (uno oculto por responsive) los degradados no se pisan.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [look, setLook] = useState({ x: 0, y: 0 });

  // Los ojos siguen al cursor (movimiento suave y acotado).
  useEffect(() => {
    if (!trackMouse) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const dist = Math.max(1, Math.hypot(dx, dy));
        const k = Math.min(1, dist / 220);
        setLook({ x: (dx / dist) * 4.5 * k, y: (dy / dist) * 3.5 * k });
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [trackMouse]);

  const alert = mood === 'alert';
  const happy = mood === 'happy';
  const body = ['#6FC58A', '#166238'];

  return (
    <div ref={ref} className={`inline-block ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <style>{CSS}</style>
      <svg viewBox="0 0 200 200" width={size} height={size} className={alert ? 'savi-shake' : ''} key={mood}>
        <defs>
          <linearGradient id={`sb${uid}`} x1="0" y1="0" x2="0.9" y2="1">
            <stop offset="0" stopColor={body[0]} />
            <stop offset="1" stopColor={body[1]} />
          </linearGradient>
          <linearGradient id={`sl${uid}`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#2B9270" />
            <stop offset="1" stopColor="#8FCA9F" />
          </linearGradient>
        </defs>

        <ellipse className="savi-shadow" cx="100" cy="188" rx="46" ry="7" fill="#0C3620" />

        <g className="savi-float">
          {/* hoja de la cabeza */}
          <g className="savi-sway">
            <path d="M100 58 C98 40 100 28 104 20" stroke="#166238" strokeWidth="5" strokeLinecap="round" fill="none" />
            <path d="M104 22 C130 4 160 14 164 40 C138 52 112 44 104 22 Z" fill={`url(#sl${uid})`} />
            <path d="M108 26 C124 26 144 32 158 40" stroke="#F0F7F1" strokeOpacity=".55" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <path d="M96 30 C78 16 54 24 50 44 C70 54 90 48 96 30 Z" fill="#49AF8D" />
          </g>

          {/* brazos */}
          <ellipse cx="34" cy="128" rx="13" ry="17" fill={body[1]} transform="rotate(18 34 128)" />
          <g className={happy ? 'savi-wave' : ''}>
            <ellipse cx="166" cy="128" rx="13" ry="17" fill={body[1]} transform={happy ? 'rotate(-35 166 128)' : 'rotate(-18 166 128)'} />
          </g>

          {/* cuerpo */}
          <rect x="30" y="56" width="140" height="124" rx="60" fill={`url(#sb${uid})`} />
          <ellipse cx="68" cy="78" rx="26" ry="10" fill="#fff" opacity=".22" transform="rotate(-22 68 78)" />

          {/* cara */}
          <rect x="48" y="86" width="104" height="74" rx="36" fill="#F0F7F1" />
          <ellipse cx="68" cy="134" rx="9" ry="5.5" fill="#F4A6A6" opacity=".55" />
          <ellipse cx="132" cy="134" rx="9" ry="5.5" fill="#F4A6A6" opacity=".55" />

          {/* ojos */}
          <g transform={`translate(${look.x} ${look.y})`}>
            {happy ? (
              <>
                <path d="M72 116 Q81 102 90 116" stroke="#0C3620" strokeWidth="5.5" strokeLinecap="round" fill="none" />
                <path d="M110 116 Q119 102 128 116" stroke="#0C3620" strokeWidth="5.5" strokeLinecap="round" fill="none" />
              </>
            ) : (
              <>
                <g className="savi-blink">
                  <ellipse cx="81" cy="112" rx={alert ? 9.5 : 7.5} ry={alert ? 12 : 10} fill="#0C3620" />
                  <circle cx="84" cy="107" r="3" fill="#fff" />
                </g>
                <g className="savi-blink">
                  <ellipse cx="119" cy="112" rx={alert ? 9.5 : 7.5} ry={alert ? 12 : 10} fill="#0C3620" />
                  <circle cx="122" cy="107" r="3" fill="#fff" />
                </g>
              </>
            )}
          </g>
          {alert && (
            <>
              <path d="M68 101 L91 92" stroke="#0C3620" strokeWidth="4" strokeLinecap="round" />
              <path d="M132 101 L109 92" stroke="#0C3620" strokeWidth="4" strokeLinecap="round" />
            </>
          )}

          {/* boca */}
          {talking ? (
            <ellipse className="savi-talk" cx="100" cy="140" rx="10" ry="8" fill="#0C3620" />
          ) : happy ? (
            <path d="M84 131 Q100 154 116 131 Z" fill="#0C3620" />
          ) : alert ? (
            <ellipse cx="100" cy="142" rx="6" ry="7.5" fill="#0C3620" />
          ) : (
            <path d="M86 135 Q100 147 114 135" stroke="#0C3620" strokeWidth="5" strokeLinecap="round" fill="none" />
          )}

          {/* detalles de estado */}
          {alert && (
            <g className="savi-pop">
              <circle cx="160" cy="54" r="17" fill="#DC2626" stroke="#fff" strokeWidth="4" />
              <rect x="157.5" y="43" width="5" height="12" rx="2.5" fill="#fff" />
              <circle cx="160" cy="62" r="3" fill="#fff" />
            </g>
          )}
          {happy && (
            <>
              <path className="savi-twinkle" d="M158 50 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill="#FBBF24" />
              <path className="savi-twinkle" style={{ animationDelay: '.5s' }} d="M36 62 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" fill="#FDE68A" />
            </>
          )}
        </g>
      </svg>
    </div>
  );
};
