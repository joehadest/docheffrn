'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  LuCircleCheck,
  LuCircleX,
  LuClock,
  LuSave,
  LuShoppingBag,
  LuTrendingUp,
} from 'react-icons/lu';
import { useAdminData } from '@/contexts/AdminDataContext';
import { useRestaurantStatus } from '@/hooks/useRestaurantStatus';
import { buildAdminAnalytics } from '@/utils/adminAnalytics';
import { formatCurrency } from '@/utils/formatCurrency';
import {
  getBusinessSlots,
  validateBusinessHours,
  weekdays,
  type BusinessHoursConfig,
  type BusinessSlot,
  type Weekday,
  type WeeklySchedule,
} from '@/utils/timeUtils';
import { isThemeMode, type ThemeMode } from '@/lib/seasonalTheme';
import {
  AdminButton,
  Badge,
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

function editorHours(hours?: BusinessHoursConfig): WeeklySchedule {
  const schedule = {} as WeeklySchedule;
  for (const key of weekdays) {
    const day = hours?.[key];
    const slots = getBusinessSlots(day);
    // Preserva valores iniciais para dias fechados sem horário cadastrado.
    const initial = day?.open ? { start: '', end: '' } : { start: '18:00', end: '22:00' };
    schedule[key] = { open: day?.open ?? false, slots: slots.length ? slots : [initial] };
  }
  return schedule;
}

export function AdminSettingsView() {
  const { orders, refreshStoreStatus } = useAdminData();
  const [seasonalTheme, setSeasonalTheme] = useState<ThemeMode>('off');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [deliveryFees, setDeliveryFees] = useState<DeliveryFeeItem[]>([]);
  const [businessHours, setBusinessHours] = useState<WeeklySchedule>(() => editorHours());
  const [copiedFrom, setCopiedFrom] = useState<Weekday | null>(null);
  const [pixKey, setPixKey] = useState('');
  const [pixKeyEnabled, setPixKeyEnabled] = useState(true);
  const [whatsappNumber, setWhatsAppNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const { isOpen, openingLabel } = useRestaurantStatus(businessHours);
  const hoursError = validateBusinessHours(businessHours);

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
        setBusinessHours(editorHours(settingsData.data.businessHours));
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

  const updateDay = (day: Weekday, changes: Partial<WeeklySchedule[Weekday]>) => {
    setCopiedFrom(null);
    setSaveMessage(null);
    setBusinessHours((prev) => ({ ...prev, [day]: { ...prev[day], ...changes } }));
  };

  const updateSlot = (day: Weekday, index: number, changes: Partial<BusinessSlot>) => {
    setCopiedFrom(null);
    setSaveMessage(null);
    setBusinessHours((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        slots: prev[day].slots.map((slot, i) => (i === index ? { ...slot, ...changes } : slot)),
      },
    }));
  };

  const copyHours = (day: Weekday) => {
    // Copia apenas as faixas. Os dias de folga continuam fechados.
    setBusinessHours((prev) => {
      const next = { ...prev };
      for (const key of weekdays) {
        next[key] = { ...prev[key], slots: prev[day].slots.map((slot) => ({ ...slot })) };
      }
      return next;
    });
    setSaveMessage(null);
    setCopiedFrom(day);
  };

  const handleAddFee = (neighborhood: string, fee: number) => {
    setDeliveryFees((prev) => [...prev, { neighborhood, fee }]);
  };

  const handleRemoveFee = (index: number) => {
    setDeliveryFees((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (hoursError) {
      setSaveMessage({ text: hoursError, ok: false });
      return;
    }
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
        if (result.data.businessHours) {
          setBusinessHours(editorHours(result.data.businessHours));
        }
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
        description="Defina turnos de atendimento (almoço e jantar), taxas de entrega por bairro, dados de pagamento e senha de acesso."
      >
        <div className="flex flex-wrap items-center gap-2">
          <StoreStatusBadge isOpen={isOpen} />
          {!isOpen && openingLabel && (
            <Badge tone="neutral" className="text-xs">
              {openingLabel}
            </Badge>
          )}
        </div>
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
              copiedFrom={copiedFrom}
              hoursError={hoursError}
              onUpdateDay={updateDay}
              onUpdateSlot={updateSlot}
              onCopyHours={copyHours}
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
              ) : hoursError ? (
                <p role="alert" className="text-xs font-medium text-amber-300">
                  {hoursError}
                </p>
              ) : (
                <p className="text-xs text-zinc-400">
                  Alterações de turnos, taxas, WhatsApp e PIX entram em vigor ao salvar.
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
