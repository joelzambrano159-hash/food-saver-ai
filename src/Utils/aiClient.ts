// Comunicación con el servidor de IA (server.js → API de Claude).
// Prueba primero la ruta relativa "/api/..." (Vite la reenvía al servidor, así funciona
// también por ngrok o desde el celular) y, si no responde, http://localhost:3001.

export type ServerStatus = 'checking' | 'online' | 'nokey' | 'offline';

// Publicada en internet solo se usa la ruta relativa (función de Vercel); en local, también el servidor de tu equipo.
const BASES = (import.meta as any).env?.PROD ? [''] : ['', 'http://localhost:3001'];

interface ApiResult {
  status: number;
  json: any;
}

const tryFetch = async (path: string, init: RequestInit | undefined, timeoutMs: number): Promise<ApiResult | null> => {
  for (const base of BASES) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(base + path, { ...init, signal: ctrl.signal });
      const text = await res.text();
      let json: any = null;
      try {
        json = JSON.parse(text);
      } catch {
        json = null; // respuesta que no es del servidor de IA (p. ej. proxy sin destino)
      }
      if (json && typeof json === 'object') return { status: res.status, json };
    } catch {
      /* sin conexión: prueba la siguiente base */
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
};

let cached: Promise<ServerStatus> | null = null;

/** Consulta el estado del servidor de IA (se recuerda para no repetir la consulta). */
export const checkServer = (force = false): Promise<ServerStatus> => {
  if (!cached || force) {
    cached = tryFetch('/api/health', undefined, 2500).then((r) => {
      if (!r || r.status !== 200) return 'offline' as const;
      return r.json.hasApiKey ? ('online' as const) : ('nokey' as const);
    });
  }
  return cached;
};

export interface ClaudeResult {
  /** false si el servidor no está disponible (para usar el modo local). */
  reachable: boolean;
  reply?: string;
  error?: string;
}

export const askClaude = async (
  message: string,
  history: { role: 'user' | 'assistant'; content: string }[],
  context: unknown
): Promise<ClaudeResult> => {
  const r = await tryFetch(
    '/api/consultor',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history, context }),
    },
    45000
  );
  if (!r) return { reachable: false };
  if (r.status === 200 && typeof r.json.reply === 'string') return { reachable: true, reply: r.json.reply };
  return { reachable: true, error: r.json.error || 'Error del servidor de IA.' };
};
