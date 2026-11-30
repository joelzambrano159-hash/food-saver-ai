import { FoodItem } from '../types';

// Compara productos por su nombre normalizado (sin espacios extra ni mayúsculas) —
// así "Fresas Silvestres de Huelva (500g)" y "fresas silvestres de huelva (500g) "
// se reconocen como el MISMO producto, aunque tengan lotes y fechas de caducidad
// distintas. Es la clave de agrupación de todo este archivo.
export const normalizeProductName = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ');

export interface ProductGroup {
  key: string;
  name: string;
  category: FoodItem['category'];
  imageUrl: string;
  unit: string;
  totalStock: number;
  // Lotes del mismo producto, ordenados por fecha de caducidad ASCENDENTE (FEFO —
  // Primero en Vencer, Primero en Salir).
  lotes: FoodItem[];
  // Id del lote que debe venderse primero: el que vence antes ENTRE LOS QUE TODAVÍA
  // TIENEN STOCK (currentStock > 0). Si ese lote se agota, la prioridad pasa sola al
  // siguiente lote con stock disponible — nadie tiene que reasignarla a mano. null
  // si ya no queda ningún lote con stock.
  priorityLoteId: string | null;
}

export const groupItemsByProduct = (items: FoodItem[]): ProductGroup[] => {
  const map = new Map<string, FoodItem[]>();
  for (const item of items) {
    const key = normalizeProductName(item.name);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  }
  return Array.from(map.values()).map((lotesSinOrden) => {
    const lotes = [...lotesSinOrden].sort(
      (a, b) => new Date(a.expirationDate).getTime() - new Date(b.expirationDate).getTime()
    );
    const first = lotes[0];
    const conStock = lotes.find((l) => l.currentStock > 0);
    return {
      key: normalizeProductName(first.name),
      name: first.name,
      category: first.category,
      imageUrl: first.imageUrl,
      unit: first.unit,
      totalStock: lotes.reduce((sum, l) => sum + l.currentStock, 0),
      lotes,
      priorityLoteId: conStock ? conStock.id : null,
    };
  });
};

// Usado por "Registrar Nuevo Lote": si ya existe un producto con el mismo nombre, lo
// devuelve (el lote más reciente, como referencia) para poder avisar al usuario y
// prellenar categoría/unidad/imagen — en vez de que registre "un producto nuevo" sin
// darse cuenta de que en realidad ya lo tenía en el sistema.
export const findMatchingProduct = (items: FoodItem[], name: string): FoodItem | null => {
  const key = normalizeProductName(name);
  if (!key) return null;
  const matches = items.filter((i) => normalizeProductName(i.name) === key);
  if (matches.length === 0) return null;
  return [...matches].sort((a, b) => b.entryDate.localeCompare(a.entryDate))[0];
};
