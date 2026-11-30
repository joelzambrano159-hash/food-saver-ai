// Función de Vercel: POST /api/consultor  (el chat de IA de la app publicada en internet).
// Misma lógica que server.js; la API key vive en las variables de entorno de Vercel, nunca en el navegador.
import { createLimiter, limitsFromEnv, runConsultor } from '../server-lib/consultor.js';

const limiter = createLimiter(limitsFromEnv());

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método no permitido.' });
  }
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  const blocked = limiter(ip);
  if (blocked) return res.status(blocked.status).json(blocked.json);

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Pedido no válido.' });
    }
  }
  const { status, json } = await runConsultor(body);
  return res.status(status).json(json);
}
