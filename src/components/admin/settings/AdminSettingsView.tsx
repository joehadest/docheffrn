'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LuCircleCheck,
  LuCircleX,
  LuClock,
  LuSave,
  LuShoppingBag,
  LuTrendingUp,
} from 'react-icons/lu';
import { useAdminData } from '@/contexts/AdminDataContext';
import { buildAdminAnalytics } from '@/utils/adminAnalytics';
import { formatCurrency } from '@/utils/formatCurrency';
import { getRestaurantStatus, type BusinessHoursConfig } from '@/utils/timeUtils';
import { isThemeMode, type ThemeMode } from '@/lib/seasonalTheme';
import {
  AdminButton,
  PageHeader,
  SkeletonCardGrid,
  SkeletonKpiGrid,
  StatCard,
  StoreStatusBadge,
} from '../ui';
import { BusinessHoursCard } from './BusinessHoursCard';
import { DeliveryFeesCard, type DeliveryFeeItem } from './DeliveryFeesCard';
import { PaymentContactCard } from './PaymentContactCard';
import { SecurityPasswordCard } from './SecurityPasswordCard';
import { AppearanceCard } from './AppearanceCard';

const DEFAULT_HOURS: BusinessHoursConfig = {
  monday: { open: false, start: '18:00', end: '22:00' },
  tuesday: { open: false, start: '18:00', end: '22:00' },
  wednesday: { open: false, start: '18:00', end: '22:00' },
  thursday: { open: false, start: '18:00', end: '22:00' },
  friday: { open: false, start: '18:00', end: '22:00' },
  saturday: { open: false, start: '18:00', end: '22:00' },
  sunday: { open: false, start: '18:00', end: '22:00' },
};

export function AdminSettingsView() {
  const { orders, refreshStoreStatus } = useAdminData();
  const [seasonalTheme, setSeasonalTheme] = useState<ThemeMode>('off');
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [deliveryFees, setDeliveryFees] = useState<DeliveryFeeItem[]>([]);
  const [businessHours, setBusinessHours] = useState<BusinessHoursConfig>(DEFAULT_HOURS);
  const [pixKey, setPixKey] = useState('');
  const [pixKeyEnabled, setPixKeyEnabled] = useState(true);
  const [whatsappNumber, setWhatsAppNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const checkOpenStatus = useCallback(
    () => getRestaurantStatus(businessHours).isOpen,
    [businessHours]
  );

  const todayStats = useMemo(() => {
    const report = buildAdminAnalytics(orders, { type: 'preset', preset: 'today' });
    return {
      todayRevenue: report.revenue,
      todayOrders: report.orders.length,
      pendingOrders: orders.filter((p) => p.status === 'pendente').length,
    };
  }, [orders]);

  useEffect(() => {
    let active = true;
    async function fetchSettings() {
      setLoading(true);
      try {
        const res = await fetch('/api/settings', { cache: 'no-store' });
        const settingsData = await res.json();
        if (!res.ok || !settingsData.success || !settingsData.data) {
          throw new Error('Falha ao carregar');
        }
        if (!active) return;
        if (isThemeMode(settingsData.data.seasonalTheme)) {
          setSeasonalTheme(settingsData.data.seasonalTheme);
        }
        setBusinessHours(settingsData.data.businessHours || DEFAULT_HOURS);
        setDeliveryFees(settingsData.data.deliveryFees || []);
        setPixKey(settingsData.data.pixKey || '');
        setPixKeyEnabled(settingsData.data.pixKeyEnabled !== false);
        setWhatsAppNumber(settingsData.data.whatsappNumber || '5584987291269');
        setLoadError(false);
      } catch {
        if (!active) return;
        setLoadError(true);
        setSaveMessage({
          text: 'Não foi possível carregar as configurações. Recarregue a página para tentar novamente.',
          ok: false,
        });
      } finally {
        if (active) setLoading(false);
      }
    }
    void fetchSettings();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setIsOpen(checkOpenStatus());
    const interval = window.setInterval(() => setIsOpen(checkOpenStatus()), 60_000);
    return () => window.clearInterval(interval);
  }, [businessHours, checkOpenStatus]);

  const handleBusinessHoursChange = (
    day: keyof BusinessHoursConfig,
    field: 'open' | 'start' | 'end',
    value: string | boolean
  ) => {
    setBusinessHours((prev) => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  };

  const handleAddFee = (neighborhood: string, fee: number) => {
    setDeliveryFees((prev) => [...prev, { neighborhood, fee }]);
  };

  const handleRemoveFee = (index: number) => {
    setDeliveryFees((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveMessage(null);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessHours,
          deliveryFees,
          pixKey: pixKey.trim(),
          pixKeyEnabled,
          whatsappNumber,
        }),
      });
      const result = await res.json();
      const ok = res.ok && result.success === true;
      if (ok && result.data) {
        setPixKey(result.data.pixKey ?? '');
        setPixKeyEnabled(result.data.pixKeyEnabled !== false);
        setWhatsAppNumber(result.data.whatsappNumber ?? '');
        void refreshStoreStatus();
      }
      setSaveMessage({
        text: ok ? 'Configurações salvas com sucesso!' : result.message || 'Erro ao salvar.',
        ok,
      });
    } catch {
      setSaveMessage({ text: 'Erro de conexão ao salvar.', ok: false });
    } finally {
      setIsSaving(false);
      window.setTimeout(() => setSaveMessage(null), 4500);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sistema"
        title="Configurações"
        description="Defina horários de atendimento, taxas de entrega por bairro, dados de pagamento e senha de acesso."
      >
        <StoreStatusBadge isOpen={isOpen} />
      </PageHeader>

      {loading ? (
        <div className="space-y-5">
          <SkeletonKpiGrid count={3} />
          <SkeletonCardGrid count={2} cols="grid-cols-1 xl:grid-cols-2" />
        </div>
      ) : (
        <>
          {/* Resumo rápido */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Faturamento hoje"
              value={formatCurrency(todayStats.todayRevenue)}
              sub="pedidos concluídos hoje"
              tone="emerald"
              icon={<LuTrendingUp />}
            />
            <StatCard
              label="Pedidos hoje"
              value={todayStats.todayOrders}
              icon={<LuShoppingBag />}
            />
            <StatCard
              label="Novos pendentes"
              value={todayStats.pendingOrders}
              sub="aguardando atenção"
              tone={todayStats.pendingOrders > 0 ? 'amber' : 'default'}
              icon={<LuClock />}
            />
          </div>

          {/* Tema Sazonal / Aparência */}
          {!loadError && <AppearanceCard key={seasonalTheme} initial={seasonalTheme} />}

          {/* Configurações operacionais */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
            <BusinessHoursCard
              businessHours={businessHours}
              onChange={handleBusinessHoursChange}
            />

            <div className="space-y-5">
              <DeliveryFeesCard
                deliveryFees={deliveryFees}
                onAdd={handleAddFee}
                onRemove={handleRemoveFee}
              />
              <PaymentContactCard
                whatsappNumber={whatsappNumber}
                pixKey={pixKey}
                pixKeyEnabled={pixKeyEnabled}
                onChangeWhatsapp={setWhatsAppNumber}
                onChangePixKey={setPixKey}
                onChangePixKeyEnabled={setPixKeyEnabled}
              />
            </div>
          </div>

          {/* Barra sticky de salvamento */}
          <div className="sticky bottom-[76px] lg:bottom-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/[0.12] bg-[#141419]/95 p-3.5 sm:px-5 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.95)] backdrop-blur-xl">
            <div className="min-w-0">
              {saveMessage ? (
                <p
                  role={saveMessage.ok ? 'status' : 'alert'}
                  className={
                    saveMessage.ok
                      ? 'inline-flex items-center gap-2 text-sm font-medium text-emerald-300'
                      : 'inline-flex items-center gap-2 text-sm font-medium text-red-300'
                  }
                >
                  {saveMessage.ok ? (
                    <LuCircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <LuCircleX className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{saveMessage.text}</span>
                </p>
              ) : (
                <p className="text-xs text-zinc-400">
                  Alterações de horários, taxas, WhatsApp e PIX entram em vigor ao salvar.
                </p>
              )}
            </div>

            <AdminButton
              variant="primary"
              loading={isSaving}
              disabled={loadError}
              onClick={() => void handleSave()}
              className="w-full sm:w-auto sm:min-w-[180px]"
            >
              <LuSave className="h-4 w-4" aria-hidden="true" />
              {isSaving ? 'Salvando…' : 'Salvar alterações'}
            </AdminButton>
          </div>

          {/* Segurança / Alteração de Senha */}
          <SecurityPasswordCard />
        </>
      )}
    </div>
  );
}
