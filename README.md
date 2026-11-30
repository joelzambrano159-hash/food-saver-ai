# FoodSaver AI

Plataforma web para **reducir el desperdicio de alimentos** en supermercados, restaurantes y centros de distribución.
Controla el inventario por lotes, avisa qué está por vencer, sugiere descuentos y donaciones, analiza las finanzas
y genera un informe de impacto alineado con el **ODS 12.3** de la ONU (reducir a la mitad el desperdicio de comida).

> Es un **prototipo de demostración**: los datos son de ejemplo y se reinician al recargar la página (no hay base de datos
> ni inicio de sesión). No cargues datos reales de un negocio.

## Qué incluye

- **Analytics & Resumen** — panel con kilos rescatados, valor recuperado, CO₂ evitado y lotes por vencer.
- **Inventario & Lotes** — registro de lotes (con imagen automática por nombre), ventas, descuentos, edición, QR y
  **reporte descargable de movimientos** (PDF y Excel, con fecha y hora de cada entrada y salida).
- **Alertas de Vencimiento** — lotes críticos con acciones de un clic.
- **Consultor Predictivo** — Savi (avatar del asistente) con la situación del negocio y novedades en vivo, avisos
  inteligentes, predicción de demanda, plan de pedidos y un chat que responde sobre el inventario y la plataforma.
- **Finanzas** — estados financieros, importación desde Excel y 8 ratios con su interpretación.
- **Informes ESG & ODS** — Informe de Impacto en lenguaje simple (comida, clima, agua, dinero) con PDF de una página.

## Cómo ejecutarlo

Requisitos: [Node.js](https://nodejs.org) 18 o superior.

```bash
npm install
npm run dev        # abre http://localhost:3000
```

En Windows PowerShell, si `npm` da error de permisos, usa `npm.cmd` (por ejemplo `npm.cmd run dev`).

### Chat con IA real (opcional)

Sin configurar nada, el chat funciona en **modo local** (responde sobre tu inventario, la plataforma y cálculos).
Para que además conteste preguntas abiertas con Claude:

1. Copia `.env.example` a `.env` y escribe tu `ANTHROPIC_API_KEY`
   (se obtiene en <https://console.anthropic.com/settings/keys>).
2. En otra terminal ejecuta `npm run server` (puerto 3001). La app lo detecta sola.

El servidor escucha solo en tu equipo, limita las consultas por minuto y por día, y **nunca debe subirse con la clave
dentro del código**. El archivo `.env` está excluido de git.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo (puerto 3000) |
| `npm run server` | Servidor del asistente con IA (puerto 3001), solo para tu computador |
| `npm run build` | Genera la versión de producción en `dist/` |
| `npm run preview` | Prueba la versión de producción |
| `npm run lint` | Revisa los tipos con TypeScript |

## Publicarlo como demo

La parte visual es una app estática. En **Vercel** (recomendado): conecta el repositorio de GitHub, elige el proyecto y
deja **Build command** `npm run build` y **Output directory** `dist` (Vercel detecta Vite solo). En Netlify o Cloudflare Pages
también funciona la parte visual. En la versión publicada, el chat responde en **modo local** hasta que actives la IA.

### Activar Claude en la versión publicada (Vercel)

El proyecto ya incluye las funciones `api/consultor.js` y `api/health.js`, que Vercel publica junto con la app. La clave nunca viaja al navegador:

1. En <https://console.anthropic.com/settings/limits> define un **tope de gasto mensual** (es tu protección real si alguien abusa del chat).
2. En Vercel: tu proyecto → **Settings → Environment Variables** → agrega `ANTHROPIC_API_KEY` con tu clave (para *Production*).
3. Vuelve a desplegar (**Deployments → Redeploy**). El letrero del chat pasa de «IA en modo local» a «Claude conectado».

Opcional, en las mismas variables: `RATE_LIMIT_PER_MIN` (por defecto 20 consultas por minuto por visitante) y `MAX_REQUESTS_PER_DAY` (por defecto 300 al día).
Las funciones y `server.js` comparten la misma lógica (`server-lib/consultor.js`), donde también está el conocimiento del negocio que usa el asistente.

## Tecnologías

React 19 · Vite 6 · TypeScript · Tailwind CSS 4 · Recharts · lucide-react · Express + SDK de Anthropic (servidor opcional).
