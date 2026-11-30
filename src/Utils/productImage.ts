import { ProductCategory } from '../types';

// Imagen automática de un producto: a partir del nombre (y la categoría) se arma una
// ilustración con un ícono de alimento sobre un fondo de color. No necesita internet,
// ni URL, ni subir nada — la foto propia queda solo para productos muy específicos.

interface Entry {
  emoji: string;
  label: string;
  keys: string[];
}

// Palabras clave en singular y sin tildes. Cada una se compara con las palabras del
// nombre ("Manzanas Fuji Ecológicas" → "manzana").
const ENTRIES: Entry[] = [
  // Frutas
  { emoji: '🥑', label: 'Palta', keys: ['palta', 'aguacate', 'avocado'] },
  { emoji: '🍓', label: 'Fresa', keys: ['fresa', 'frutilla'] },
  { emoji: '🍎', label: 'Manzana', keys: ['manzana'] },
  { emoji: '🍌', label: 'Plátano', keys: ['platano', 'banana', 'banano', 'guineo'] },
  { emoji: '🍊', label: 'Naranja', keys: ['naranja', 'mandarina', 'clementina', 'tangerina'] },
  { emoji: '🍋', label: 'Limón', keys: ['limon', 'lima'] },
  { emoji: '🍇', label: 'Uva', keys: ['uva'] },
  { emoji: '🍍', label: 'Piña', keys: ['pina', 'anana'] },
  { emoji: '🥭', label: 'Mango', keys: ['mango'] },
  { emoji: '🍉', label: 'Sandía', keys: ['sandia'] },
  { emoji: '🍈', label: 'Melón', keys: ['melon'] },
  { emoji: '🍑', label: 'Durazno', keys: ['durazno', 'melocoton', 'nectarina'] },
  { emoji: '🍐', label: 'Pera', keys: ['pera'] },
  { emoji: '🍒', label: 'Cereza', keys: ['cereza', 'guinda'] },
  { emoji: '🫐', label: 'Arándano', keys: ['arandano', 'mora', 'frambuesa', 'berries'] },
  { emoji: '🥥', label: 'Coco', keys: ['coco'] },
  { emoji: '🥝', label: 'Kiwi', keys: ['kiwi'] },
  // Verduras
  { emoji: '🍅', label: 'Tomate', keys: ['tomate'] },
  { emoji: '🧅', label: 'Cebolla', keys: ['cebolla'] },
  { emoji: '🥔', label: 'Papa', keys: ['papa', 'patata'] },
  { emoji: '🥕', label: 'Zanahoria', keys: ['zanahoria'] },
  { emoji: '🥬', label: 'Lechuga', keys: ['lechuga', 'espinaca', 'acelga', 'col', 'repollo', 'kale', 'rucula', 'apio'] },
  { emoji: '🥦', label: 'Brócoli', keys: ['brocoli', 'coliflor'] },
  { emoji: '🌶️', label: 'Ají', keys: ['aji', 'pimiento', 'rocoto', 'chile'] },
  { emoji: '🧄', label: 'Ajo', keys: ['ajo'] },
  { emoji: '🌽', label: 'Maíz', keys: ['maiz', 'choclo', 'elote'] },
  { emoji: '🍄', label: 'Champiñón', keys: ['champinon', 'hongo', 'seta'] },
  { emoji: '🥒', label: 'Pepino', keys: ['pepino', 'zucchini', 'zapallito'] },
  { emoji: '🎃', label: 'Zapallo', keys: ['zapallo', 'calabaza'] },
  { emoji: '🍠', label: 'Camote', keys: ['camote', 'batata', 'yuca'] },
  { emoji: '🍆', label: 'Berenjena', keys: ['berenjena'] },
  // Carnes, pescados y huevos
  { emoji: '🍗', label: 'Pollo', keys: ['pollo', 'gallina', 'pavo', 'pechuga', 'muslo', 'alita'] },
  { emoji: '🥩', label: 'Carne', keys: ['res', 'ternera', 'carne', 'lomo', 'bistec', 'solomillo', 'chuleta', 'cerdo', 'chancho', 'cordero', 'costilla', 'bife'] },
  { emoji: '🥓', label: 'Tocino', keys: ['tocino', 'bacon', 'jamon', 'panceta', 'chorizo'] },
  { emoji: '🌭', label: 'Salchicha', keys: ['salchicha', 'hotdog'] },
  { emoji: '🐟', label: 'Pescado', keys: ['pescado', 'salmon', 'trucha', 'atun', 'bonito', 'tilapia', 'merluza', 'lenguado', 'corvina'] },
  { emoji: '🍤', label: 'Mariscos', keys: ['camaron', 'langostino', 'marisco', 'pulpo', 'calamar', 'concha', 'mejillon'] },
  { emoji: '🥚', label: 'Huevo', keys: ['huevo'] },
  // Lácteos
  { emoji: '🥛', label: 'Leche', keys: ['leche', 'lacteo', 'crema', 'nata'] },
  { emoji: '🧀', label: 'Queso', keys: ['queso', 'mozzarella', 'cheddar', 'parmesano', 'requeson'] },
  { emoji: '🥣', label: 'Yogur', keys: ['yogurt', 'yogur', 'yoghurt', 'kefir'] },
  { emoji: '🧈', label: 'Mantequilla', keys: ['mantequilla', 'margarina', 'manteca'] },
  { emoji: '🍦', label: 'Helado', keys: ['helado', 'gelato'] },
  // Panadería
  { emoji: '🍞', label: 'Pan', keys: ['pan', 'baguette', 'tostada', 'pan de molde', 'ciabatta', 'bizcocho'] },
  { emoji: '🥐', label: 'Croissant', keys: ['croissant', 'cruasan', 'cachito', 'medialuna'] },
  { emoji: '🎂', label: 'Pastel', keys: ['torta', 'pastel', 'keke', 'queque', 'cupcake', 'brownie', 'tarta'] },
  { emoji: '🍩', label: 'Dona', keys: ['dona', 'donut', 'rosquilla'] },
  { emoji: '🍪', label: 'Galleta', keys: ['galleta', 'cookie', 'alfajor'] },
  { emoji: '🥟', label: 'Empanada', keys: ['empanada', 'pastelito', 'tequeno'] },
  // Platos preparados
  { emoji: '🍕', label: 'Pizza', keys: ['pizza'] },
  { emoji: '🍔', label: 'Hamburguesa', keys: ['burger', 'hamburguesa'] },
  { emoji: '🥪', label: 'Sándwich', keys: ['sandwich', 'sanguche', 'bocadillo', 'wrap'] },
  { emoji: '🥗', label: 'Ensalada', keys: ['ensalada', 'cesar', 'poke'] },
  { emoji: '🍲', label: 'Sopa', keys: ['sopa', 'caldo', 'guiso', 'estofado', 'lasana', 'lasagna'] },
  { emoji: '🍣', label: 'Sushi', keys: ['sushi', 'maki', 'nigiri', 'ceviche'] },
  { emoji: '🌮', label: 'Taco', keys: ['taco', 'burrito'] },
  // Despensa
  { emoji: '🍚', label: 'Arroz', keys: ['arroz'] },
  { emoji: '🍝', label: 'Pasta', keys: ['fideo', 'pasta', 'tallarin', 'espagueti', 'spaghetti', 'macarron'] },
  { emoji: '🫘', label: 'Menestra', keys: ['frejol', 'frijol', 'lenteja', 'garbanzo', 'pallar', 'menestra', 'haba'] },
  { emoji: '🌾', label: 'Granos', keys: ['harina', 'avena', 'cereal', 'quinua', 'trigo', 'cebada', 'granola', 'kiwicha'] },
  { emoji: '🍯', label: 'Miel', keys: ['miel', 'mermelada', 'manjar', 'azucar', 'jarabe'] },
  { emoji: '☕', label: 'Café', keys: ['cafe', 'te', 'infusion', 'manzanilla'] },
  { emoji: '🍫', label: 'Chocolate', keys: ['chocolate', 'cacao'] },
  { emoji: '🧃', label: 'Jugo', keys: ['jugo', 'nectar', 'refresco', 'gaseosa', 'bebida', 'limonada'] },
  { emoji: '💧', label: 'Agua', keys: ['agua'] },
  { emoji: '🫒', label: 'Aceite', keys: ['aceite', 'aceituna', 'oliva'] },
  { emoji: '🥜', label: 'Frutos secos', keys: ['mani', 'almendra', 'nuez', 'pistacho', 'castana', 'pasa', 'frutos'] },
  { emoji: '🧂', label: 'Sal', keys: ['sal', 'especia', 'condimento', 'pimienta', 'comino'] },
];

const CATEGORY_LOOK: Record<ProductCategory, { emoji: string; label: string; from: string; to: string }> = {
  'Frutas y Verduras': { emoji: '🥬', label: 'Frutas y verduras', from: '#dcfce7', to: '#86efac' },
  'Carnes y Pescados': { emoji: '🥩', label: 'Carnes y pescados', from: '#fee2e2', to: '#fca5a5' },
  'Lácteos y Derivados': { emoji: '🥛', label: 'Lácteos', from: '#dbeafe', to: '#93c5fd' },
  'Panadería y Pastelería': { emoji: '🍞', label: 'Panadería', from: '#fef3c7', to: '#fcd34d' },
  'Platos Preparados': { emoji: '🍱', label: 'Plato preparado', from: '#ffedd5', to: '#fdba74' },
  'Despensa y Granos': { emoji: '🌾', label: 'Despensa', from: '#f5f5f4', to: '#d6d3d1' },
};

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ñ/g, 'n');

// "mallas" → "malla", "panes" → "pan"
const variants = (word: string) => {
  const v = [word];
  if (word.endsWith('es') && word.length > 4) v.push(word.slice(0, -2));
  if (word.endsWith('s') && word.length > 3) v.push(word.slice(0, -1));
  return v;
};

export interface ImageSuggestion {
  /** Imagen lista para usar en <img src>. */
  src: string;
  emoji: string;
  /** Qué reconoció el sistema ("Fresa") o la categoría si no reconoció nada. */
  label: string;
  /** true si reconoció el producto por su nombre; false si usó solo la categoría. */
  recognized: boolean;
}

const makeTile = (emoji: string, from: string, to: string) => {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>` +
    `<radialGradient id="h" cx="0.5" cy="0.45" r="0.5"><stop offset="0" stop-color="#fff" stop-opacity="0.85"/>` +
    `<stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="600" height="600" fill="url(#g)"/>` +
    `<circle cx="300" cy="290" r="230" fill="url(#h)"/>` +
    `<text x="300" y="300" font-size="290" text-anchor="middle" dominant-baseline="central" ` +
    `font-family="'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif">${emoji}</text>` +
    `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

export const suggestImage = (name: string, category: ProductCategory): ImageSuggestion => {
  const look = CATEGORY_LOOK[category] ?? CATEGORY_LOOK['Despensa y Granos'];
  const words = normalize(name)
    .replace(/\([^)]*\)/g, ' ')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

  // Gana la palabra que aparece primero en el nombre ("Pan de queso" → pan).
  for (const w of words) {
    const vs = variants(w);
    const hit = ENTRIES.find((e) => e.keys.some((k) => vs.includes(k)));
    if (hit) return { src: makeTile(hit.emoji, look.from, look.to), emoji: hit.emoji, label: hit.label, recognized: true };
  }
  return { src: makeTile(look.emoji, look.from, look.to), emoji: look.emoji, label: look.label, recognized: false };
};

/** Lee una foto del equipo y la reduce (máx. 600 px) para guardarla liviana. */
export const fileToDataUrl = (file: File, maxSize = 600): Promise<string> =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('El archivo no es una imagen.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('No se pudo abrir la imagen.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

// ───────────────────────── Búsqueda de fotos por internet ─────────────────────────
// Busca el nombre del producto en Wikipedia (gratis, sin clave) y toma las fotos
// principales de los artículos que encuentra. Si no hay internet o no hay resultados,
// el formulario sigue usando el ícono automático de arriba.

export interface FoundPhoto {
  src: string;
  title: string;
}

// Quita lo que estorba en la búsqueda: lo que va entre paréntesis, pesos/medidas y
// adjetivos comerciales ("Premium", "Gourmet", "Ecológico"...).
const NOISE = new Set([
  'premium', 'gourmet', 'artesanal', 'artesanales', 'ecologico', 'ecologica', 'ecologicos', 'ecologicas',
  'organico', 'organica', 'organicos', 'organicas', 'fresco', 'fresca', 'frescos', 'frescas', 'natural',
  'naturales', 'extra', 'selecto', 'selecta', 'marca', 'pack', 'bolsa', 'malla', 'bandeja', 'caja', 'lata',
  'botella', 'paquete', 'unidad', 'unidades', 'kg', 'gr', 'g', 'ml', 'lt', 'l', 'x', 'de', 'del', 'la', 'el',
  'los', 'las', 'con', 'y', 'en', 'al', 'a', 'para', 'por', 'madurado', 'madurada', 'maduro', 'madura',
  'curado', 'curada', 'preparado', 'preparada', 'silvestre', 'silvestres',
]);

export const cleanProductQuery = (name: string): string => {
  const base = normalize(name)
    .replace(/\([^)]*\)/g, ' ')
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !/^\d/.test(w));
  const meaningful = base.filter((w) => !NOISE.has(w));
  // Hasta 3 palabras: lo más específico del nombre sin pasarse.
  return (meaningful.length ? meaningful : base).slice(0, 3).join(' ');
};

const cache = new Map<string, FoundPhoto[]>();

const searchWikipedia = async (query: string, signal?: AbortSignal): Promise<FoundPhoto[]> => {
  if (cache.has(query)) return cache.get(query)!;
  const url =
    'https://es.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search' +
    `&gsrsearch=${encodeURIComponent(query)}&gsrnamespace=0&gsrlimit=8` +
    '&prop=pageimages&piprop=thumbnail&pithumbsize=600';
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('search failed');
  const json = await res.json();
  const pages: any[] = Object.values(json?.query?.pages ?? {});
  pages.sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
  const out: FoundPhoto[] = [];
  const seen = new Set<string>();
  for (const p of pages) {
    const src: string | undefined = p?.thumbnail?.source;
    // Se descartan mapas, logos y banderas (suelen ser .svg) y fotos repetidas.
    if (!src || /\.svg/i.test(src) || seen.has(src)) continue;
    seen.add(src);
    out.push({ src, title: String(p.title) });
  }
  cache.set(query, out);
  return out;
};

/**
 * Busca fotos del producto. Prueba primero con el nombre limpio ("Queso de cabra") y,
 * si no hay nada, con la palabra reconocida ("Queso"). Devuelve [] si no encuentra.
 */
export const searchProductPhotos = async (
  name: string,
  recognizedLabel: string | null,
  signal?: AbortSignal
): Promise<FoundPhoto[]> => {
  const queries = [cleanProductQuery(name)];
  if (recognizedLabel && normalize(recognizedLabel) !== queries[0]) queries.push(normalize(recognizedLabel));
  for (const q of queries) {
    if (q.length < 3) continue;
    const found = await searchWikipedia(q, signal);
    if (found.length) return found;
  }
  return [];
};
