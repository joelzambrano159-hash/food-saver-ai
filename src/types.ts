export type ProductCategory = 
  | 'Frutas y Verduras'
  | 'Lácteos y Derivados'
  | 'Carnes y Pescados'
  | 'Panadería y Pastelería'
  | 'Platos Preparados'
  | 'Despensa y Granos';

export type UrgencyStatus = 'optimo' | 'proximo_vencer' | 'critico' | 'salvado' | 'desperdicio';

export interface FoodItem {
  id: string;
  name: string;
  category: ProductCategory;
  sku: string;
  branch: string;
  initialStock: number;
  currentStock: number;
  unit: string;
  entryDate: string;
  expirationDate: string;
  hoursUntilExpiry: number;
  originalPrice: number;
  currentDiscount: number; // percentage, e.g. 30
  status: UrgencyStatus;
  imageUrl: string;
  co2EquivalentKg: number;
  waterFootprintLiters: number;
  suggestedAction: string;
  batchNumber: string;
}

export interface WasteStat {
  month: string;
  salvadoKg: number;
  desperdicioKg: number;
  ahorroEuros: number;
  co2EvitadoKg: number;
}

export interface Branch {
  id: string;
  name: string;
  address: string;
  type: 'Supermercado' | 'Hipermercado' | 'Restaurante Gourmet' | 'Centro de Distribución';
  efficiencyRate: number; // e.g. 94.2%
}

export interface AiRecommendation {
  id: string;
  title: string;
  category: string;
  impact: 'Alto' | 'Medio' | 'Estratégico';
  estimatedSavings: string;
  co2Reduction: string;
  description: string;
  actionLabel: string;
  actionType: 'discount' | 'order_adjustment' | 'donation' | 'recipe';
}

// ─── Registro de movimientos de inventario (kardex) ───────────────────────────
// 'entrada' suma stock, 'salida' lo resta, 'ajuste' es una corrección manual (+/-),
// y 'precio' deja constancia de un cambio de precio/descuento sin mover stock.
export type MovementKind = 'entrada' | 'salida' | 'ajuste' | 'precio';

export interface InventoryMovement {
  id: string; // correlativo, ej. MOV-0007
  timestamp: string; // fecha y hora exactas del registro (ISO 8601)
  kind: MovementKind;
  concept: string;
  itemId: string;
  batchNumber: string;
  sku: string;
  productName: string;
  category: ProductCategory;
  branch: string;
  unit: string;
  quantity: number; // con signo: + entra, - sale, 0 si no cambia el stock
  stockBefore: number;
  stockAfter: number;
  unitPrice: number; // precio de lista (S/)
  discountPct: number; // descuento aplicado al valorizar (ventas)
  amount: number; // importe en S/
  note?: string;
}
