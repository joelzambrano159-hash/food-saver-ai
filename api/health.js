// Función de Vercel: GET /api/health — le dice a la app si la IA (Claude) está disponible.
import { healthInfo } from '../server-lib/consultor.js';

export default function handler(_req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(healthInfo());
}
