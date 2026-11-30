/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  INITIAL_BRANCHES,
  INITIAL_ITEMS,
  MONTHLY_WASTE_STATS,
  AI_RECOMMENDATIONS
} from './data/mockData';
import {
  Branch,
  FoodItem,
  WasteStat,
  AiRecommendation,
  InventoryMovement
} from './types';
import { FinancialData } from './Utils/ratioCalculations';
import { buildMovement } from './Utils/inventoryMovements';
import { Header } from './components/Header';
import { Navigation, TabType } from './components/Navigation';
import { OverviewDashboard } from './components/OverviewDashboard';
import { InventoryManager } from './components/InventoryManager';
import { ExpirationAlerts } from './components/ExpirationAlerts';
import { FinancialAnalysis } from './components/FinancialAnalysis';
import { AiConsultant } from './components/AiConsultant';
import { EsgReports } from './components/EsgReports';
import { DiscountModal } from './components/DiscountModal';
import { NewBatchModal } from './components/NewBatchModal';
import { EditBatchModal } from './components/EditBatchModal';
import { SaleModal } from './components/SaleModal';
import { QrModal } from './components/QrModal';
import { InventoryReportModal } from './components/InventoryReportModal';
import { SplashScreen } from './components/SplashScreen';
import { AiNudge } from './components/AiNudge';
import { buildImpact } from './Utils/impactReport';
import { CheckCircle2, Sparkles, X } from 'lucide-react';

export default function App() {
  // Pantalla de carga corporativa al abrir la app (marca, lema y estado de carga).
  // Se desvanece sola; su duración se ajusta en components/SplashScreen.tsx.
  const [showSplash, setShowSplash] = useState(true);

  const [branches, setBranches] = useState<Branch[]>(INITIAL_BRANCHES);
  const [selectedBranch, setSelectedBranch] = useState<Branch>(INITIAL_BRANCHES[0]);
  const [items, setItems] = useState<FoodItem[]>(INITIAL_ITEMS);
  const [wasteStats, setWasteStats] = useState<WasteStat[]>(MONTHLY_WASTE_STATS);
  // Misma cifra que el Informe de Impacto: cuánto bajó el desperdicio mensual (meta ONU: 50%).
  const impact = useMemo(() => buildImpact(wasteStats), [wasteStats]);
  const [aiRecommendations, setAiRecommendations] = useState<AiRecommendation[]>(AI_RECOMMENDATIONS);

  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Modals state
  const [discountModalItem, setDiscountModalItem] = useState<FoodItem | null>(null);
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);

  const [isNewBatchModalOpen, setIsNewBatchModalOpen] = useState(false);

  const [qrItem, setQrItem] = useState<FoodItem | null>(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);

  // Lote que se está editando (ya registrado) — permite corregir stock, precio o
  // fecha sin tener que retirarlo y volver a registrarlo desde cero.
  const [editModalItem, setEditModalItem] = useState<FoodItem | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Lote al que se le está registrando una venta — resta del stock directamente,
  // sin pasar por "Editar Datos".
  const [saleModalItem, setSaleModalItem] = useState<FoodItem | null>(null);
  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false);

  // Registro de movimientos de inventario (kardex): cada ingreso, venta, ajuste, retiro
  // y cambio de precio queda con su fecha y hora exactas. Alimenta el reporte
  // descargable de "Inventario". INITIAL_ITEMS es la foto con la que arrancó la app.
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const movementSeq = useRef(0);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Estado de Resultados / Balance ingresado en "Finanzas".
  const [, setFinancialData] = useState<FinancialData | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Urgent expiry count
  const urgentCount = items.filter(
    (i) => i.status === 'proximo_vencer' || i.status === 'critico'
  ).length;

  // Handlers
  const recordMovement = (item: FoodItem, input: Parameters<typeof buildMovement>[2]) => {
    movementSeq.current += 1;
    const movement = buildMovement(movementSeq.current, item, input);
    setMovements((prev) => [...prev, movement]);
  };

  const handleApplyDiscount = (item: FoodItem) => {
    setDiscountModalItem(item);
    setIsDiscountModalOpen(true);
  };

  const handleConfirmDiscount = (item: FoodItem, discountPercent: number) => {
    const current = items.find((i) => i.id === item.id) ?? item;
    recordMovement(current, {
      kind: 'precio',
      concept: 'Descuento aplicado',
      delta: 0,
      stockBefore: current.currentStock,
      stockAfter: current.currentStock,
      note: `Descuento ${current.currentDiscount}% -> ${discountPercent}%`,
    });
    setItems((prev) =>
      prev.map((i) =>
        i.id === item.id
          ? { ...i, currentDiscount: discountPercent, status: 'salvado' }
          : i
      )
    );
    showToast(`Descuento del ${discountPercent}% aplicado con éxito a "${item.name}".`);
  };

  const handleAddBatch = (newItem: FoodItem) => {
    recordMovement(newItem, {
      kind: 'entrada',
      concept: 'Registro de nuevo lote',
      delta: newItem.currentStock,
      stockBefore: 0,
      stockAfter: newItem.currentStock,
    });
    setItems((prev) => [newItem, ...prev]);
    showToast(`Nuevo lote "${newItem.name}" registrado en el sistema.`);
  };

  const handlePrintQr = (item: FoodItem) => {
    setQrItem(item);
    setIsQrModalOpen(true);
  };

  const handleEditItem = (item: FoodItem) => {
    setEditModalItem(item);
    setIsEditModalOpen(true);
  };

  const handleConfirmEdit = (updated: FoodItem) => {
    const before = items.find((i) => i.id === updated.id);
    if (before) {
      if (before.currentStock !== updated.currentStock) {
        recordMovement(updated, {
          kind: 'ajuste',
          concept: 'Ajuste manual de stock (edición del lote)',
          delta: updated.currentStock - before.currentStock,
          stockBefore: before.currentStock,
          stockAfter: updated.currentStock,
        });
      }
      if (before.originalPrice !== updated.originalPrice || before.currentDiscount !== updated.currentDiscount) {
        recordMovement(updated, {
          kind: 'precio',
          concept: 'Cambio de precio / descuento (edición del lote)',
          delta: 0,
          stockBefore: updated.currentStock,
          stockAfter: updated.currentStock,
          note: `Precio S/ ${before.originalPrice.toFixed(2)} -> S/ ${updated.originalPrice.toFixed(2)}; descuento ${before.currentDiscount}% -> ${updated.currentDiscount}%`,
        });
      }
    }
    setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    showToast(`"${updated.name}" actualizado correctamente.`);
  };

  // Registra un lote NUEVO del mismo producto (mismo nombre/SKU) sin tocar el lote
  // que se estaba editando — así "casi se acaba este lote pero llegó stock nuevo"
  // no obliga a sobreescribir currentStock ni a pasar por "Registrar Lote" desde
  // cero. La prioridad de rotación (FEFO) la decide sola la fecha de caducidad.
  const handleAddStock = (baseItem: FoodItem, quantity: number, expirationDate: string) => {
    const skuPrefix = baseItem.category.slice(0, 3).toUpperCase();
    const newItem: FoodItem = {
      id: `item-${Date.now()}`,
      name: baseItem.name,
      category: baseItem.category,
      sku: baseItem.sku,
      branch: baseItem.branch,
      initialStock: quantity,
      currentStock: quantity,
      unit: baseItem.unit,
      entryDate: new Date().toISOString().split('T')[0],
      expirationDate,
      hoursUntilExpiry: 72,
      originalPrice: baseItem.originalPrice,
      currentDiscount: 0,
      status: 'optimo',
      imageUrl: baseItem.imageUrl,
      co2EquivalentKg: Number((quantity * 0.8).toFixed(1)),
      waterFootprintLiters: Math.round(quantity * 120),
      suggestedAction: 'Lote adicional del mismo producto — FoodSaver prioriza automáticamente el que vence primero',
      batchNumber: `LOTE-${new Date().getDate()}${new Date().getMonth() + 1}-${skuPrefix}`,
    };
    recordMovement(newItem, {
      kind: 'entrada',
      concept: 'Reposición de stock (lote adicional)',
      delta: quantity,
      stockBefore: 0,
      stockAfter: quantity,
      note: `Mismo producto que el lote ${baseItem.batchNumber}`,
    });
    setItems((prev) => [newItem, ...prev]);
    showToast(`Nuevo stock de "${baseItem.name}" registrado: ${quantity} ${baseItem.unit}.`);
  };

  const handleRegisterSale = (item: FoodItem) => {
    setSaleModalItem(item);
    setIsSaleModalOpen(true);
  };

  // Resta directamente del stock del lote — el stock baja "de forma normal", venta
  // por venta, sin que el usuario tenga que reescribir el número final a mano desde
  // "Editar Datos". Si llega a 0, el lote queda Agotado y la prioridad de rotación
  // pasa sola al siguiente lote del mismo producto.
  const handleConfirmSale = (item: FoodItem, quantity: number) => {
    const current = items.find((i) => i.id === item.id) ?? item;
    const sold = Math.min(quantity, current.currentStock);
    if (sold > 0) {
      recordMovement(current, {
        kind: 'salida',
        concept: 'Venta',
        delta: -sold,
        stockBefore: current.currentStock,
        stockAfter: current.currentStock - sold,
        discountPct: current.currentDiscount,
      });
    }
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, currentStock: Math.max(0, i.currentStock - quantity) } : i))
    );
    showToast(`Venta registrada: ${quantity} ${item.unit} de "${item.name}".`);
  };

  const handleExecuteAiAction = (rec: AiRecommendation) => {
    if (rec.actionType === 'discount') {
      const urgent = items.find((i) => i.status === 'proximo_vencer');
      if (urgent) {
        handleApplyDiscount(urgent);
      } else {
        setActiveTab('inventory');
      }
    } else if (rec.actionType === 'donation') {
      setActiveTab('alerts');
    } else {
      setActiveTab('ai-consultant');
    }
    showToast(`Ejecutando acción estratégica: "${rec.title}"`);
  };

  return (
    <div className="flex h-screen w-full font-sans bg-[#F3F7F1] text-[#1E293B] overflow-hidden">

      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

      {/* Aviso amistoso del asistente IA cuando hay algo urgente (una vez por sesión) */}
      <AiNudge
        items={items}
        enabled={!showSplash && activeTab !== 'ai-consultant'}
        onOpen={() => setActiveTab('ai-consultant')}
      />

      {/* Toast Notification Bar */}
      {toastMessage && (
        <div className="fixed top-24 right-8 z-50 bg-[#0C3620] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-green-800/60 flex items-center gap-3 animate-in slide-in-from-top-4">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-xs sm:text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Desktop Sleek Sidebar */}
      <div className="hidden md:flex h-full">
        <Navigation
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          urgentCount={urgentCount}
          reductionPct={impact.wasteReductionPct}
          goalPct={impact.goalPct}
        />
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div 
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" 
            onClick={() => setIsMobileMenuOpen(false)} 
          />
          <div className="relative z-10 w-64 bg-[#0C3620] h-full flex flex-col">
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1"
            >
              <X className="w-5 h-5" />
            </button>
            <Navigation
              activeTab={activeTab}
              onChangeTab={(tab) => {
                setActiveTab(tab);
                setIsMobileMenuOpen(false);
              }}
              urgentCount={urgentCount}
              reductionPct={impact.wasteReductionPct}
              goalPct={impact.goalPct}
            />
          </div>
        </div>
      )}

      {/* Main Workspace Column */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-[#F3F7F1]">
        
        {/* Sleek Top Header */}
        <Header
          branches={branches}
          selectedBranch={selectedBranch}
          onSelectBranch={setSelectedBranch}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          onOpenAiConsultant={() => setActiveTab('ai-consultant')}
          urgentCount={urgentCount}
          onViewUrgent={() => setActiveTab('alerts')}
          onToggleMobileMenu={() => setIsMobileMenuOpen(true)}
        />

        {/* Scrollable View Canvas */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'overview' && (
            <OverviewDashboard
              items={items}
              wasteStats={wasteStats}
              aiRecommendations={aiRecommendations}
              selectedBranch={selectedBranch}
              onNavigateToInventory={() => setActiveTab('inventory')}
              onApplyDiscount={handleApplyDiscount}
              onExecuteAiAction={handleExecuteAiAction}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryManager
              items={items}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              onOpenNewBatchModal={() => setIsNewBatchModalOpen(true)}
              onApplyDiscount={handleApplyDiscount}
              onPrintQr={handlePrintQr}
              onRemoveItem={(item) => {
                if (item.currentStock > 0) {
                  recordMovement(item, {
                    kind: 'salida',
                    concept: 'Retiro / baja del lote',
                    delta: -item.currentStock,
                    stockBefore: item.currentStock,
                    stockAfter: 0,
                    discountPct: item.currentDiscount,
                  });
                }
                setItems(items.filter(i => i.id !== item.id));
              }}
              onEditItem={handleEditItem}
              onRegisterSale={handleRegisterSale}
              onOpenReport={() => setIsReportModalOpen(true)}
            />
          )}

          {activeTab === 'alerts' && (
            <ExpirationAlerts
              items={items}
              onApplyDiscount={handleApplyDiscount}
              onPrintQr={handlePrintQr}
              onNavigateToInventory={() => setActiveTab('inventory')}
            />
          )}

          {activeTab === 'ai-consultant' && (
            <AiConsultant
              items={items}
              recommendations={aiRecommendations}
              onApplyRecommendation={handleExecuteAiAction}
              onApplyDiscount={handleApplyDiscount}
              onRegisterSale={handleRegisterSale}
              onEditItem={handleEditItem}
              onOpenNewBatchModal={() => setIsNewBatchModalOpen(true)}
              onNavigate={setActiveTab}
              onOpenReport={() => setIsReportModalOpen(true)}
              movementCount={movements.length}
              movements={movements}
            />
          )}

          {activeTab === 'finanzas' && (
            <FinancialAnalysis onDataChange={setFinancialData} />
          )}

          {activeTab === 'esg-reports' && (
            <EsgReports
              selectedBranch={selectedBranch}
              wasteStats={wasteStats}
            />
          )}
        </div>
      </main>

      {/* Modals */}
      <DiscountModal
        item={discountModalItem}
        isOpen={isDiscountModalOpen}
        onClose={() => setIsDiscountModalOpen(false)}
        onConfirm={handleConfirmDiscount}
      />

      <NewBatchModal
        isOpen={isNewBatchModalOpen}
        onClose={() => setIsNewBatchModalOpen(false)}
        onAddBatch={handleAddBatch}
        selectedBranchName={selectedBranch.name}
        items={items}
      />

      <EditBatchModal
        item={editModalItem}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleConfirmEdit}
        onAddStock={handleAddStock}
      />

      <SaleModal
        item={saleModalItem}
        isOpen={isSaleModalOpen}
        onClose={() => setIsSaleModalOpen(false)}
        onConfirmSale={handleConfirmSale}
      />

      <QrModal
        item={qrItem}
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
      />

      <InventoryReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        openingItems={INITIAL_ITEMS}
        currentItems={items}
        movements={movements}
        branches={branches}
      />

    </div>
  );
}

