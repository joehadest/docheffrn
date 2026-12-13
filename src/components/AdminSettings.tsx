"use client";
import { useRouter } from 'next/navigation';
import { isThemeMode, themeModes, themeLabels, type ThemeMode } from '@/lib/seasonalTheme';
import { PageHeading, StatCard } from './admin/AdminUI';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRestaurantStatus } from '@/hooks/useRestaurantStatus';
import {
    dayNames, getBusinessSlots, maxSlots, validateBusinessHours, weekdays,
    type BusinessHoursConfig, type BusinessSlot, type Weekday, type WeeklySchedule,
} from '@/utils/timeUtils';
import { formatCurrency } from '@/utils/formatCurrency';
import {
    FaCopy, FaPalette, FaSave, FaTrash, FaPlus, FaClock,
    FaMotorcycle, FaQrcode, FaChartBar,
    FaShoppingBag, FaMoneyBillWave, FaExclamationTriangle,
} from 'react-icons/fa';

interface DeliveryFee { neighborhood: string; fee: number; }
interface Stats { todayOrders: number; todayRevenue: number; pendingOrders: number; }

/* ─── SettingsCard ─── */
function SettingsCard({
    title, icon, children,
}: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
    return (
        <section className="admin-settings-card">
            <div className="admin-settings-card-head">
                {icon && <span aria-hidden="true">{icon}</span>}
                <h2>{title}</h2>
            </div>
            <div className="admin-settings-card-body">{children}</div>
        </section>
    );
}

function AppearanceCard({ initial }: { initial: ThemeMode }) {
    const router = useRouter();
    const [mode, setMode] = useState(initial);
    const [saved, setSaved] = useState(initial);
    const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

    async function saveTheme() {
        setStatus('saving');
        try {
            const response = await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ seasonalTheme: mode }),
            });
            const result = await response.json();
            if (!response.ok || !result.success || result.data?.seasonalTheme !== mode) {
                setStatus('error');
                return;
            }
            setSaved(mode);
            setStatus('saved');
            router.refresh();
        } catch {
            setStatus('error');
        }
    }

    return (
        <SettingsCard title={themeLabels.title} icon={<FaPalette />}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <div className="flex-1">
                    <label className="form-label" htmlFor="seasonal-theme">{themeLabels.label}</label>
                    <select className="form-input w-full" id="seasonal-theme" aria-describedby="seasonal-help"
                        value={mode} disabled={status === 'saving'} onChange={event => {
                            if (isThemeMode(event.target.value)) setMode(event.target.value);
                            setStatus('idle');
                        }}>
                        {themeModes.map(key => <option key={key} value={key}>{themeLabels.options[key]}</option>)}
                    </select>
                </div>
                <button type="button" className="form-button-primary" onClick={saveTheme}
                    disabled={mode === saved || status === 'saving'}>
                    <FaSave aria-hidden="true" />{status === 'saving' ? themeLabels.saving : themeLabels.save}
                </button>
            </div>
            <p className="admin-help-text" id="seasonal-help">{themeLabels.help}</p>
            {status === 'error' && <p role="alert" className="text-red-400">{themeLabels.error}</p>}
            {status === 'saved' && <p role="status" className="text-green-400">{themeLabels.saved}</p>}
        </SettingsCard>
    );
}

function editorHours(hours?: BusinessHoursConfig): WeeklySchedule {
    const schedule = {} as WeeklySchedule;
    for (const key of weekdays) {
        const day = hours?.[key];
        const slots = getBusinessSlots(day);
        // Preserva os valores iniciais do editor para dias fechados sem horário.
        const initial = day?.open ? { start: '', end: '' } : { start: '18:00', end: '22:00' };
        schedule[key] = { open: day?.open ?? false, slots: slots.length ? slots : [initial] };
    }
    return schedule;
}

/* ─── Componente principal ─── */
export default function AdminSettings() {
    const [theme, setTheme] = useState<ThemeMode>('off');
    const [isSaving, setIsSaving] = useState(false);
    const [saveMessage, setSaveMessage] = useState<{ text: string; ok: boolean } | null>(null);
    const [deliveryFees, setDeliveryFees] = useState<DeliveryFee[]>([]);
    const [businessHours, setBusinessHours] = useState<WeeklySchedule>(() => editorHours());
    const { isOpen } = useRestaurantStatus(businessHours);
    const hoursError = validateBusinessHours(businessHours);
    const [copiedFrom, setCopiedFrom] = useState<Weekday | null>(null);
    const [newNeighborhood, setNewNeighborhood] = useState('');
    const [newFee, setNewFee] = useState('');
    const [pixKey, setPixKey] = useState('');
    const [pixKeyEnabled, setPixKeyEnabled] = useState(true);
    const [whatsappNumber, setWhatsAppNumber] = useState('');
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [stats, setStats] = useState<Stats>({ todayOrders: 0, todayRevenue: 0, pendingOrders: 0 });

    useEffect(() => {
        async function fetchAll() {
            setLoading(true);
            try {
                const [settingsRes, pedidosRes] = await Promise.all([
                    fetch('/api/settings'),
                    fetch('/api/pedidos'),
                ]);
                const settingsData = await settingsRes.json();
                if (!settingsRes.ok || !settingsData.success || !settingsData.data) throw new Error('Falha ao carregar');
                if (settingsData.success && settingsData.data) {
                    if (isThemeMode(settingsData.data.seasonalTheme)) setTheme(settingsData.data.seasonalTheme);
                    setBusinessHours(editorHours(settingsData.data.businessHours));
                    setDeliveryFees(settingsData.data.deliveryFees || []);
                    setPixKey(settingsData.data.pixKey || '');
                    setPixKeyEnabled(settingsData.data.pixKeyEnabled !== false);
                    setWhatsAppNumber(settingsData.data.whatsappNumber || '5584987291269');
                }
                const pedidosData = await pedidosRes.json();
                if (pedidosData.success && Array.isArray(pedidosData.data)) {
                    const todayStr = new Date().toLocaleDateString('pt-BR');
                    const todayOrders = pedidosData.data.filter(
                        (p: { data: string }) => new Date(p.data).toLocaleDateString('pt-BR') === todayStr
                    );
                    setStats({
                        todayOrders: todayOrders.length,
                        todayRevenue: todayOrders.reduce((sum: number, p: { total?: number }) => sum + (p.total || 0), 0),
                        pendingOrders: pedidosData.data.filter((p: { status: string }) => p.status === 'pendente').length,
                    });
                }
            } catch {
                setLoadError(true);
                setSaveMessage({ text: 'Não foi possível carregar as configurações. Recarregue a página para tentar novamente.', ok: false });
            } finally {
                setLoading(false);
            }
        }
        fetchAll();
    }, []);

    const handleAddFee = () => {
        const trimmed = newNeighborhood.trim();
        const fee = parseFloat(newFee);
        if (!trimmed || isNaN(fee) || fee < 0) return;
        setDeliveryFees(prev => [...prev, { neighborhood: trimmed, fee }]);
        setNewNeighborhood('');
        setNewFee('');
    };

    const handleRemoveFee = (index: number) =>
        setDeliveryFees(prev => prev.filter((_, i) => i !== index));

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
                body: JSON.stringify({ businessHours, deliveryFees, pixKey: pixKey.trim(), pixKeyEnabled, whatsappNumber }),
            });
            const result = await res.json();
            const ok = res.ok && result.success === true;
            if (ok && result.data) {
                setPixKey(result.data.pixKey ?? '');
                setPixKeyEnabled(result.data.pixKeyEnabled !== false);
                setWhatsAppNumber(result.data.whatsappNumber ?? '');
            }
            setSaveMessage({ text: ok ? 'Configurações salvas com sucesso!' : result.message || 'Erro ao salvar.', ok });
        } catch {
            setSaveMessage({ text: 'Erro de conexão.', ok: false });
        } finally {
            setIsSaving(false);
            setTimeout(() => setSaveMessage(null), 4000);
        }
    };

    function updateDay(day: Weekday, changes: Partial<WeeklySchedule[Weekday]>) {
        setCopiedFrom(null);
        setSaveMessage(null);
        setBusinessHours(prev => ({ ...prev, [day]: { ...prev[day], ...changes } }));
    }

    function updateSlot(day: Weekday, index: number, changes: Partial<BusinessSlot>) {
        updateDay(day, {
            slots: businessHours[day].slots.map((slot, i) => i === index ? { ...slot, ...changes } : slot),
        });
    }

    function copyHours(day: Weekday) {
        // Copia apenas as faixas. Os dias de folga continuam fechados.
        setBusinessHours(prev => {
            const next = { ...prev };
            for (const key of weekdays) {
                next[key] = { ...prev[key], slots: prev[day].slots.map(slot => ({ ...slot })) };
            }
            return next;
        });
        setSaveMessage(null);
        setCopiedFrom(day);
    }

    if (loading) return (
        <div role="status" className="flex items-center justify-center py-24 gap-3">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-red-500" />
            <span className="text-gray-500 text-sm">Carregando configurações...</span>
        </div>
    );

    return (
        <div className="admin-page space-y-6">

            {/* ── Cabeçalho ── */}
            <PageHeading title="Configurações" description="Defina os horários de atendimento, as taxas de entrega e os dados de pagamento.">
                <div className="admin-open-status inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border w-fit" data-open={isOpen}>
                    <span className="admin-open-status-dot w-2 h-2 rounded-full" />
                    {isOpen ? 'Aberto Agora' : 'Fechado Agora'}
                </div>
            </PageHeading>

            {/* ── Stats ── */}
            <div className="admin-stat-row grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard
                    label="Faturamento Hoje"
                    value={formatCurrency(stats.todayRevenue)}
                    color="text-green-400"
                    icon={<FaMoneyBillWave size={14} />}
                />
                <StatCard
                    label="Pedidos Hoje"
                    value={stats.todayOrders}
                    icon={<FaShoppingBag size={14} />}
                />
                <StatCard
                    label="Pendentes"
                    value={stats.pendingOrders}
                    sub="aguardando atenção"
                    color={stats.pendingOrders > 0 ? 'text-yellow-400' : 'text-gray-400'}
                    icon={<FaExclamationTriangle size={13} />}
                />
            </div>

            {!loadError && <AppearanceCard initial={theme} />}

            {/* ── Configurações principais ── */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

                {/* Horários */}
                <SettingsCard title="Horários de Funcionamento" icon={<FaClock size={12} />}>
                    <p className="admin-hours-hint">
                        Cadastre até três turnos por dia, em ordem. Só o último pode fechar no dia seguinte.
                    </p>
                    {weekdays.map(key => {
                        const { open, slots } = businessHours[key];
                        const label = dayNames[key];
                        const error = validateBusinessHours({ [key]: businessHours[key] });
                        return (
                            <div className={`admin-hours-row ${open ? 'is-open' : ''}`} key={key}>
                                <div className="admin-hours-day">
                                    <label>
                                        <input type="checkbox" checked={open} className="form-checkbox"
                                            onChange={e => updateDay(key, { open: e.target.checked })} />
                                        {label}
                                    </label>
                                    <span>{open ? `${slots.length} ${slots.length === 1 ? 'turno' : 'turnos'}` : 'Fechado'}</span>
                                </div>
                                {(open || error) && <>
                                    {slots.map((slot, index) => (
                                        <div className="admin-hours-times" key={index}>
                                            <label>
                                                Abertura
                                                <input type="time" className="form-input" value={slot.start}
                                                    aria-label={`${label}, turno ${index + 1}: abertura`}
                                                    onChange={e => updateSlot(key, index, { start: e.target.value })} />
                                            </label>
                                            <label>
                                                Fechamento
                                                <input type="time" className="form-input" value={slot.end}
                                                    aria-label={`${label}, turno ${index + 1}: fechamento`}
                                                    onChange={e => updateSlot(key, index, { end: e.target.value })} />
                                            </label>
                                            {slots.length > 1 && (
                                                <button type="button" className="admin-icon-button"
                                                    aria-label={`Remover turno ${index + 1} de ${label}`}
                                                    onClick={() => updateDay(key, { slots: slots.filter((_, i) => i !== index) })}>
                                                    <FaTrash aria-hidden="true" />
                                                </button>
                                            )}
                                            {index === slots.length - 1 && slot.end && slot.end < slot.start &&
                                                <small>Fecha no dia seguinte</small>}
                                        </div>
                                    ))}
                                    <div className="admin-hours-actions">
                                        {slots.length < maxSlots && (
                                            <button type="button" onClick={() => updateDay(key, {
                                                slots: [...slots, { start: '', end: '' }],
                                            })}>
                                                <FaPlus aria-hidden="true" /> Adicionar turno
                                            </button>
                                        )}
                                        <button type="button" disabled={!!error} onClick={() => copyHours(key)}>
                                            <FaCopy aria-hidden="true" /> Copiar para todos os dias
                                        </button>
                                    </div>
                                    {copiedFrom === key && <p role="status" className="admin-hours-hint">Horários copiados. Os dias fechados foram mantidos.</p>}
                                    {error && <p className="admin-hours-error" role="alert">{error}</p>}
                                </>}
                            </div>
                        );
                    })}
                    {hoursError && !weekdays.some(key => validateBusinessHours({ [key]: businessHours[key] })) &&
                        <p className="admin-hours-error" role="alert">{hoursError}</p>}
                </SettingsCard>

                {/* Coluna direita */}
                <div className="space-y-6">

                    {/* Taxas de entrega */}
                    <SettingsCard title="Taxas de Entrega" icon={<FaMotorcycle size={12} />}>
                        {/* Lista de taxas */}
                        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5 custom-scrollbar">
                            {deliveryFees.length === 0 ? (
                                <p className="text-xs text-gray-600 text-center py-4 rounded-xl border border-dashed border-white/[0.06]">
                                    Nenhuma taxa cadastrada
                                </p>
                            ) : (
                                <AnimatePresence initial={false}>
                                    {deliveryFees.map((fee, index) => (
                                        <motion.div
                                            key={`${fee.neighborhood}-${index}`}
                                            initial={{ opacity: 0, x: -8 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 8 }}
                                            transition={{ duration: 0.18 }}
                                            className="admin-fee-row"
                                        >
                                            <div className="admin-fee-name">
                                                <span className="truncate">{fee.neighborhood}</span>
                                            </div>
                                            <div className="flex items-center gap-3 shrink-0 ml-2">
                                                <span className="admin-fee-value">
                                                    {formatCurrency(fee.fee)}
                                                </span>
                                                <button
                                                    onClick={() => handleRemoveFee(index)}
                                                    className="admin-icon-button text-gray-400 hover:text-red-300"
                                                    aria-label={`Remover ${fee.neighborhood}`}
                                                >
                                                    <FaTrash size={10} />
                                                </button>
                                            </div>
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                            )}
                        </div>

                        {/* Formulário de adição */}
                        <div className="pt-3 border-t border-white/[0.06] space-y-2">
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={newNeighborhood}
                                    onChange={e => setNewNeighborhood(e.target.value)}
                                    aria-label="Nome do bairro" placeholder="Nome do bairro"
                                    className="form-input flex-1 min-w-0"
                                    onKeyDown={e => e.key === 'Enter' && handleAddFee()}
                                />
                                <div className="relative w-24 shrink-0">
                                    <span className="absolute inset-y-0 left-2.5 flex items-center text-gray-500 text-xs pointer-events-none select-none">R$</span>
                                    <input
                                        type="number"
                                        value={newFee}
                                        onChange={e => setNewFee(e.target.value)}
                                        aria-label="Taxa de entrega em reais" placeholder="0.00"
                                        className="form-input w-full"
                                        style={{ paddingLeft: '1.875rem' }}
                                        onKeyDown={e => e.key === 'Enter' && handleAddFee()}
                                        min="0"
                                        step="0.01"
                                    />
                                </div>
                            </div>
                            <button
                                onClick={handleAddFee}
                                disabled={!newNeighborhood.trim() || !newFee}
                                className="w-full form-button-secondary flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                <FaPlus size={10} /> Adicionar Taxa
                            </button>
                        </div>
                    </SettingsCard>

                    <SettingsCard title="WhatsApp de atendimento">
                        <div className="space-y-3">
                            <label htmlFor="admin-whatsapp" className="form-label">Número que recebe os pedidos</label>
                            <input id="admin-whatsapp" type="tel" autoComplete="tel" value={whatsappNumber}
                                onChange={event => setWhatsAppNumber(event.target.value)}
                                placeholder="55 84 98729-1269" className="form-input" />
                            <p className="text-xs text-gray-600 leading-relaxed">Informe o DDD e o telefone do restaurante. Este contato é independente da chave PIX.</p>
                        </div>
                    </SettingsCard>

                    {/* Chave PIX */}
                    <SettingsCard title="Chave PIX" icon={<FaQrcode size={12} />}>
                        <div className="space-y-3">
                            <label className="flex items-start gap-2.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={pixKeyEnabled}
                                    onChange={(e) => setPixKeyEnabled(e.target.checked)}
                                    className="form-checkbox shrink-0 mt-0.5"
                                />
                                <span className="text-sm font-semibold text-gray-200">
                                    Enviar chave PIX na mensagem do pedido
                                    <span className="block text-xs font-normal text-gray-500 leading-relaxed">
                                        Desmarque para cobrar o PIX na maquininha: o pedido mostra &quot;PIX&quot; e &quot;Pagamento na entrega&quot;, sem a chave.
                                    </span>
                                </span>
                            </label>
                            <div>
                                <label htmlFor="admin-pix" className="form-label">Chave para Recebimento</label>
                                <input
                                    type="text"
                                    id="admin-pix" value={pixKey}
                                    onChange={(e) => setPixKey(e.target.value)}
                                    placeholder="CPF, e-mail, telefone ou chave aleatória"
                                    className="form-input"
                                />
                            </div>
                            <p className="text-xs text-gray-600 leading-relaxed">
                                Essa chave é exibida nas mensagens de WhatsApp quando o cliente escolhe pagar via PIX.
                            </p>
                            {pixKeyEnabled && !pixKey.trim() && <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">Cadastre uma chave ou desmarque o envio da chave para disponibilizar o pagamento via PIX no cardápio.</p>}
                        </div>
                    </SettingsCard>

                </div>
            </div>

            {/* ── Rodapé / Ações ── */}
            <div className="admin-settings-save flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <motion.button
                    onClick={handleSave}
                    disabled={isSaving || loadError}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className="form-button-primary min-w-[160px] disabled:opacity-60 disabled:cursor-not-allowed gap-2"
                >
                    {isSaving ? (
                        <>
                            <span className="animate-spin h-4 w-4 border-b-2 border-white/60 rounded-full" />
                            Salvando...
                        </>
                    ) : (
                        <>
                            <FaSave size={13} />
                            Salvar Alterações
                        </>
                    )}
                </motion.button>

                <AnimatePresence>
                    {saveMessage && (
                        <motion.div
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -8 }}
                            transition={{ duration: 0.2 }}
                            role="status" className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium ${saveMessage.ok ? 'bg-green-950/60 border-green-800/50 text-green-300' : 'bg-red-950/60 border-red-800/50 text-red-300'}`}
                        >
                            {saveMessage.ok ? (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                            ) : (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            )}
                            {saveMessage.text}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

        </div>
    );
}
