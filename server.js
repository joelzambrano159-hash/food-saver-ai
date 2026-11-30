/**
 * Servidor del Asesor Virtual con IA — FoodSaver AI (para usar en tu computador)
 *
 * Expone un endpoint backend que llama a la API de Claude (Anthropic) usando
 * la API key guardada en el servidor. Esto evita exponer la API key en el
 * navegador del cliente, algo que la API oficial de Anthropic desaconseja
 * expresamente (https://docs.claude.com).
 *
 * La lógica (prompt, validaciones, límites) está en server-lib/consultor.js y es la misma
 * que usa la función de Vercel (api/consultor.js) cuando la app está publicada.
 *
 * Cómo usarlo:
 *   1. npm install            (instala @anthropic-ai/sdk y el resto de deps)
 *   2. Copia .env.example a .env y agrega tu ANTHROPIC_API_KEY
 *      (consíguela en https://console.anthropic.com/settings/keys)
 *   3. npm run server         (levanta este servidor en el puerto 3001)
 *   4. npm run dev            (en otra terminal, levanta la app en :3000)
 */

import 'dotenv/config';
import express from 'express';
import { MODEL, createLimiter, healthInfo, limitsFromEnv, runConsultor } from './server-lib/consultor.js';

const app = express();
app.use(express.json({ limit: '2mb' }));

// CORS manual (sin dependencia extra): solo permite el origen del front-end local.
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', process.env.APP_ORIGIN || 'http://localhost:3000');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Protección básica del gasto: límite de consultas por minuto (por IP) y por día (total),
// para que nadie pueda agotar tu saldo de Anthropic si el servidor queda expuesto.
const limiter = createLimiter(limitsFromEnv());

app.post('/api/consultor', async (req, res) => {
  const blocked = limiter(req.ip);
  if (blocked) return res.status(blocked.status).json(blocked.json);
  const { status, json } = await runConsultor(req.body);
  res.status(status).json(json);
});

app.get('/api/health', (_req, res) => {
  res.json(healthInfo());
});

const PORT = process.env.PORT || 3001;
// Por defecto solo escucha en tu propio equipo (127.0.0.1). Para publicarlo en un servicio
// en la nube define HOST=0.0.0.0 y APP_ORIGIN con la dirección de tu app.
const HOST = process.env.HOST || '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`✅ Asesor Virtual con IA (Claude) escuchando en http://localhost:${PORT}`);
  console.log(`   Modelo: ${MODEL}`);
  console.log(`   API key configurada: ${process.env.ANTHROPIC_API_KEY ? 'sí' : 'NO (falta en .env)'}`);
});
