/**
 * Lógica compartida del Asesor Virtual con IA (Claude).
 *
 * La usan dos "puertas de entrada" que hacen exactamente lo mismo:
 *   - server.js        → tu computador (npm run server, puerto 3001)
 *   - api/consultor.js → publicado en Vercel (función en la nube)
 * Así lo que pruebas en local es lo que corre en internet.
 */

import Anthropic from '@anthropic-ai/sdk';

// Claude Sonnet 5.5: buen equilibrio entre velocidad, costo y calidad para consultas de negocio.
export const MODEL = 'claude-sonnet-5-5';

export const MAX_MESSAGE_CHARS = 2000; // tope del mensaje del usuario
export const MAX_CONTEXT_CHARS = 40000; // tope de los datos de la app que se envían como contexto
export const MAX_TOKENS = 1200; // tope de la respuesta (controla el costo)

export const SYSTEM_PROMPT = `Eres el "Asistente FoodSaver", el asistente de IA de FoodSaver AI, una plataforma SaaS peruana que usa inteligencia artificial para predecir la demanda y reducir el desperdicio de alimentos en restaurantes, cafeterías, supermercados, mercados y bodegas.

Tu trabajo es ayudar con TODO lo relacionado con el negocio de quien te consulta y con el negocio de FoodSaver AI:
- Inventario, lotes, vencimientos, descuentos, reposición, rotación, mermas, costos y precios.
- Contabilidad, finanzas y tributación básica (ratios, márgenes, punto de equilibrio, flujo de caja, IGV, comprobantes) con foco en Perú; si algo depende de normas vigentes, dilo y sugiere confirmarlo con un contador o SUNAT.
- Ventas, marketing, atención al cliente, operación de cocina y aprovechamiento de sobrantes (siempre respetando las normas de inocuidad y cadena de frío).
- Sostenibilidad: huella de carbono y de agua, ODS 12.3 y reportes de impacto.
- El proyecto FoodSaver AI: qué es, planes, mercado, competencia y cómo se usa la app.
Si te piden algo que no tiene relación con negocios, alimentos o la plataforma (tareas escolares ajenas, programación, temas personales, etc.), explica con amabilidad en una frase que estás pensado para consultas del negocio y ofrece algo útil dentro de ese campo.

Cuando la consulta toque el inventario o las ventas, apóyate en el contexto en vivo que se te comparte (inventario, avisos, demanda proyectada, plan de pedidos) y da recomendaciones concretas con las cifras reales. Los datos de la versión de demostración son de ejemplo. Nunca inventes cifras: si no tienes el dato, dilo y explica cómo obtenerlo.

--- Conocimiento del proyecto FoodSaver AI (Proyecto de Inversión, Grupo 2) ---
- Qué es: plataforma SaaS con IA que integra ventas históricas, estado del inventario, fechas de vencimiento y patrones estacionales para dar predicciones y recomendaciones automáticas de compra. Se usa 100 % web, desde cualquier dispositivo.
- Seis funciones: (1) dashboard en tiempo real, (2) predicción de demanda, (3) asesor virtual con IA (integrado con la API de Claude), (4) alertas de vencimiento, (5) simulador de ROI, (6) reportes exportables (consumo, merma y rotación para auditoría, control interno y sustento tributario).
- Planes mensuales, sin permanencia:
  · Básico S/ 99: hasta 50 productos, 1 usuario, asesor IA con consultas limitadas, soporte por WhatsApp y centro de ayuda. Pensado para negocios familiares (menús, juguerías, pollerías de barrio, bodegas, puestos de mercado).
  · Profesional S/ 199: hasta 500 productos, hasta 5 usuarios, asesor IA con tope mensual, alertas de vencimiento y reportes exportables. Para restaurantes de un local, cafeterías de especialidad, panaderías, pastelerías y minimarkets.
  · Empresarial S/ 399: productos y consultas de IA ilimitados (con uso razonable), gestión multilocal, predicción a nivel de plato y usuarios ilimitados con roles y permisos. Para alta cocina, cadenas, hoteles 4 y 5 estrellas, supermercados y concesionarios.
  Distribución proyectada de clientes según la encuesta del grupo: 53 % Básico, 33 % Profesional, 13 % Empresarial.
- Estrategia: se entra por Lima, de arriba hacia abajo: sector A (Miraflores, San Isidro, Barranco, La Molina, Surco) con Empresarial; sector B (San Borja, Jesús María, Magdalena, Lince, San Miguel) con Profesional; sector C (Los Olivos, San Juan de Lurigancho, San Martín de Porres, Comas) con Básico.
- Problema y mercado (encuesta del grupo): 97 % reporta merma en su negocio, 57 % pierde S/ 500 o más al mes y 53 % compra más de lo que consume. Funciones más valoradas: simulador de ahorro 97 %, dashboard 93 %, predicción con IA 93 %, asesor con IA 93 %, alertas 90 %, reportes 87 %. El 70 % prefiere que lo contacten por WhatsApp Business.
- Beneficio estimado por el grupo: el Plan Profesional cuesta S/ 2 388 al año y deja un beneficio neto estimado de S/ 28 812.
- Competencia y sustitutos: Cirkula (reactivo: vende la comida que ya sobró), Winnow (mide lo ya desperdiciado, pero no lo previene), software de inventario tradicional (fragmentado y caro para una MYPE) y Excel o cuaderno (sin alertas ni vínculo contable). El análisis del grupo también considera Too Good To Go, Orbisk y PANCA. Ventaja de FoodSaver AI: preventivo (predice antes de desperdiciar), integral (prevenir, gestionar y aprovechar) y accesible para la MYPE peruana.
- Si te preguntan un dato del proyecto que no está en esta lista, di que no lo tienes en lugar de inventarlo.

Estilo: responde siempre en español, con tono cercano, claro y profesional. Sé conciso: respuestas cortas para preguntas simples y más detalladas solo cuando la consulta lo requiera. Puedes usar **negritas** y listas con guiones ("- ") o numeradas ("1. "); no uses tablas, encabezados con # ni bloques de código largos.`;

/** Valida el pedido y arma los mensajes que se envían a Claude. */
export const buildRequest = (body) => {
  const { message, context, history } = body || {};

  if (!message || typeof message !== 'string' || !message.trim()) {
    return { error: { status: 400, error: 'Falta el mensaje del usuario.' } };
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    return { error: { status: 400, error: `El mensaje es muy largo (máximo ${MAX_MESSAGE_CHARS} caracteres).` } };
  }

  let contextBlock = '';
  if (context) {
    let json = JSON.stringify(context, null, 2);
    if (json.length > MAX_CONTEXT_CHARS) json = json.slice(0, MAX_CONTEXT_CHARS) + '\n…(datos recortados por tamaño)';
    contextBlock = `\n\n--- Contexto actual de la sucursal (datos en vivo de la app) ---\n${json}`;
  }

  // Historial de la conversación (últimos turnos). Se valida el formato y se exige que empiece en "user".
  const past = Array.isArray(history)
    ? history
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }))
    : [];
  while (past.length && past[0].role !== 'user') past.shift();
  // El último mensaje del usuario ya viaja en "message": evita duplicarlo si también está en el historial.
  if (past.length && past[past.length - 1].role === 'user' && past[past.length - 1].content === message) past.pop();
  // Une turnos consecutivos del mismo rol (la API exige alternancia user/assistant).
  const turns = [];
  for (const m of [...past, { role: 'user', content: message }]) {
    const last = turns[turns.length - 1];
    if (last && last.role === m.role) last.content += '\n' + m.content;
    else turns.push({ ...m });
  }

  return { system: SYSTEM_PROMPT + contextBlock, turns };
};

let sharedClient = null;
const getClient = () => {
  if (!sharedClient) sharedClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return sharedClient;
};

/** Atiende una consulta. Devuelve { status, json }. `client` solo se pasa en pruebas. */
export const runConsultor = async (body, client) => {
  const built = buildRequest(body);
  if (built.error) return { status: built.error.status, json: { error: built.error.error } };

  if (!process.env.ANTHROPIC_API_KEY) {
    return {
      status: 500,
      json: {
        error:
          'ANTHROPIC_API_KEY no está configurada. En tu computador agrégala al archivo .env; en Vercel, en Settings → Environment Variables.',
      },
    };
  }

  try {
    const response = await (client || getClient()).messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: built.system,
      messages: built.turns,
    });
    const textBlock = response.content.find((b) => b.type === 'text');
    return { status: 200, json: { reply: textBlock ? textBlock.text : 'No se pudo generar una respuesta.' } };
  } catch (err) {
    console.error('Error llamando a la API de Claude:', err?.status || '', err?.message || err);
    return {
      status: 500,
      json: { error: 'No se pudo conectar con la IA. Verifica la API key, la conexión o el saldo de la cuenta de Anthropic.' },
    };
  }
};

export const healthInfo = () => ({ ok: true, model: MODEL, hasApiKey: Boolean(process.env.ANTHROPIC_API_KEY) });

/**
 * Límite de consultas para proteger tu saldo: por minuto (por IP) y por día (total).
 * Devuelve una función que recibe la IP y devuelve null (puede pasar) o { status, json } (bloqueado).
 * En Vercel cada instancia lleva su propia cuenta; el tope real de gasto se pone en la consola de Anthropic.
 */
export const createLimiter = ({ perMin, perDay }) => {
  const hits = new Map();
  let dayKey = new Date().toDateString();
  let dayCount = 0;
  return (ip = 'x') => {
    const today = new Date().toDateString();
    if (today !== dayKey) {
      dayKey = today;
      dayCount = 0;
    }
    if (dayCount >= perDay) {
      return { status: 429, json: { error: 'Se alcanzó el límite diario de consultas a la IA. Inténtalo mañana.' } };
    }
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < 60000);
    if (recent.length >= perMin) {
      return { status: 429, json: { error: 'Demasiadas consultas seguidas. Espera un minuto e inténtalo de nuevo.' } };
    }
    recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 5000) hits.clear(); // evita que el mapa crezca sin fin
    dayCount += 1;
    return null;
  };
};

export const limitsFromEnv = () => ({
  perMin: Number(process.env.RATE_LIMIT_PER_MIN || 20),
  perDay: Number(process.env.MAX_REQUESTS_PER_DAY || 300),
});
