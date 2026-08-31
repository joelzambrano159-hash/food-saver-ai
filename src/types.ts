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

export interface CircularPartner {
  id: string;
  name: string;
  type: 'Banco de Alimentos' | 'Comedor Social' | 'Planta de Biogás' | 'Compostaje Comunitario';
  verified: boolean;
  distanceKm: number;
  contactPerson: string;
  phone: string;
  acceptedCategories: ProductCategory[];
  rating: number;
  totalReceivedKg: number;
  status: 'Disponible' | 'En Ruta' | 'Capacidad Llena';
  avatarUrl: string;
}

export interface DonationRecord {
  id: string;
  partnerName: string;
  partnerType: string;
  itemsSummary: string;
  totalKg: number;
  date: string;
  taxDeductionValue: number;
  co2SavedKg: number;
  status: 'Completado' | 'En tránsito' | 'Programado';
  certificateId: string;
}
