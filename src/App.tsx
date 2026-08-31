/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  INITIAL_BRANCHES, 
  INITIAL_ITEMS, 
  MONTHLY_WASTE_STATS, 
  AI_RECOMMENDATIONS, 
  CIRCULAR_PARTNERS, 
  INITIAL_DONATIONS 
} from './data/mockData';
import { 
  Branch, 
  FoodItem, 
  WasteStat, 
  AiRecommendation, 
  CircularPartner, 
  DonationRecord 
} from './types';
import { Header } from './components/Header';
import { Navigation, TabType } from './components/Navigation';
import { OverviewDashboard } from './components/OverviewDashboard';
import { InventoryManager } from './components/InventoryManager';
import { AiConsultant } from './components/AiConsultant';
import { DonationNetwork } from './components/DonationNetwork';
import { EsgReports } from './components/EsgReports';
import { DiscountModal } from './components/DiscountModal';
import { DonationModal } from './components/DonationModal';
import { NewBatchModal } from './components/NewBatchModal';
import { CertificateModal } from './components/CertificateModal';
import { QrModal } from './components/QrModal';
import { CheckCircle2, Sparkles, X } from 'lucide-react';

export default function App() {
  const [branches, setBranches] = useState<Branch[]>(INITIAL_BRANCHES);
  const [selectedBranch, setSelectedBranch] = useState<Branch>(INITIAL_BRANCHES[0]);
  const [items, setItems] = useState<FoodItem[]>(INITIAL_ITEMS);
  const [wasteStats, setWasteStats] = useState<WasteStat[]>(MONTHLY_WASTE_STATS);
  const [aiRecommendations, setAiRecommendations] = useState<AiRecommendation[]>(AI_RECOMMENDATIONS);
  const [partners, setPartners] = useState<CircularPartner[]>(CIRCULAR_PARTNERS);
  const [donations, setDonations] = useState<DonationRecord[]>(INITIAL_DONATIONS);

  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Modals state
  const [discountModalItem, setDiscountModalItem] = useState<FoodItem | null>(null);
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);

  const [donationModalItem, setDonationModalItem] = useState<FoodItem | null>(null);
  const [donationModalPartner, setDonationModalPartner] = useState<CircularPartner | null>(null);
  const [isDonationModalOpen, setIsDonationModalOpen] = useState(false);

  const [isNewBatchModalOpen, setIsNewBatchModalOpen] = useState(false);

  const [certificateItem, setCertificateItem] = useState<DonationRecord | null>(null);
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState(false);

  const [qrItem, setQrItem] = useState<FoodItem | null>(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Urgent expiry count
  const urgentCount = items.filter(
    (i) => i.status === 'proximo_vencer' || i.status === 'critico'
  ).length;

  // Handlers
  const handleApplyDiscount = (item: FoodItem) => {
    setDiscountModalItem(item);
    setIsDiscountModalOpen(true);
  };

  const handleConfirmDiscount = (item: FoodItem, discountPercent: number) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === item.id
          ? { ...i, currentDiscount: discountPercent, status: 'salvado' }
          : i
      )
    );
    showToast(`Descuento del ${discountPercent}% aplicado con éxito a "${item.name}".`);
  };

  const handleOpenDonateItem = (item: FoodItem) => {
    setDonationModalItem(item);
    setDonationModalPartner(partners[0]);
    setIsDonationModalOpen(true);
  };

  const handleScheduleDispatchFromPartner = (partner: CircularPartner) => {
    setDonationModalItem(null);
    setDonationModalPartner(partner);
    setIsDonationModalOpen(true);
  };

  const handleConfirmDonation = (
    item: FoodItem | null,
    partner: CircularPartner,
    quantityKg: number
  ) => {
    const newDonation: DonationRecord = {
      id: `DON-2026-${Math.floor(100 + Math.random() * 900)}`,
      partnerName: partner.name,
      partnerType: partner.type,
      itemsSummary: item ? `${item.name} (${quantityKg} ${item.unit})` : `Lote consolidado de excedentes (${quantityKg} kg)`,
      totalKg: quantityKg,
      date: `${new Date().toISOString().split('T')[0]} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      taxDeductionValue: Number((quantityKg * 3.4).toFixed(2)),
      co2SavedKg: Number((quantityKg * 2.2).toFixed(1)),
      status: 'Completado',
      certificateId: `CERT-ESG-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    };

    setDonations((prev) => [newDonation, ...prev]);

    if (item) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id
            ? {
                ...i,
                currentStock: Math.max(0, i.currentStock - quantityKg),
                status: 'salvado',
              }
            : i
        )
      );
    }

    showToast(`Donación de ${quantityKg} kg programada con ${partner.name}.`);
  };

  const handleAddBatch = (newItem: FoodItem) => {
    setItems((prev) => [newItem, ...prev]);
    showToast(`Nuevo lote "${newItem.name}" registrado en el sistema.`);
  };

  const handleViewCertificate = (don: DonationRecord) => {
    setCertificateItem(don);
    setIsCertificateModalOpen(true);
  };

  const handlePrintQr = (item: FoodItem) => {
    setQrItem(item);
    setIsQrModalOpen(true);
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
      setActiveTab('donations');
    } else {
      setActiveTab('ai-consultant');
    }
    showToast(`Ejecutando acción estratégica: "${rec.title}"`);
  };

  return (
    <div className="flex h-screen w-full font-sans bg-[#F8FAFC] text-[#1E293B] overflow-hidden">
      
      {/* Toast Notification Bar */}
      {toastMessage && (
        <div className="fixed top-24 right-8 z-50 bg-[#0F172A] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-in slide-in-from-top-4">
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
        />
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div 
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" 
            onClick={() => setIsMobileMenuOpen(false)} 
          />
          <div className="relative z-10 w-64 bg-[#0F172A] h-full flex flex-col">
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
            />
          </div>
        </div>
      )}

      {/* Main Workspace Column */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-[#F8FAFC]">
        
        {/* Sleek Top Header */}
        <Header
          branches={branches}
          selectedBranch={selectedBranch}
          onSelectBranch={setSelectedBranch}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          onOpenAiConsultant={() => setActiveTab('ai-consultant')}
          urgentCount={urgentCount}
          onViewUrgent={() => setActiveTab('inventory')}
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
              onDonateItem={handleOpenDonateItem}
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
              onDonateItem={handleOpenDonateItem}
              onPrintQr={handlePrintQr}
              onRemoveItem={(item) => {
                setItems(items.filter(i => i.id !== item.id));
              }}
            />
          )}

          {activeTab === 'ai-consultant' && (
            <AiConsultant
              items={items}
              recommendations={aiRecommendations}
              onApplyRecommendation={handleExecuteAiAction}
            />
          )}

          {activeTab === 'donations' && (
            <DonationNetwork
              partners={partners}
              donations={donations}
              items={items}
              onScheduleDispatch={handleScheduleDispatchFromPartner}
              onViewCertificate={handleViewCertificate}
            />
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

      <DonationModal
        item={donationModalItem}
        partner={donationModalPartner}
        partners={partners}
        isOpen={isDonationModalOpen}
        onClose={() => setIsDonationModalOpen(false)}
        onConfirmDonation={handleConfirmDonation}
      />

      <NewBatchModal
        isOpen={isNewBatchModalOpen}
        onClose={() => setIsNewBatchModalOpen(false)}
        onAddBatch={handleAddBatch}
        selectedBranchName={selectedBranch.name}
      />

      <CertificateModal
        donation={certificateItem}
        isOpen={isCertificateModalOpen}
        onClose={() => setIsCertificateModalOpen(false)}
      />

      <QrModal
        item={qrItem}
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
      />

    </div>
  );
}

