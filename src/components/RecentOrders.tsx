'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LuBell,
  LuBike,
  LuChevronDown,
  LuChevronUp,
  LuCircleCheck,
  LuCircleX,
  LuClock,
  LuCreditCard,
  LuExternalLink,
  LuFlame,
  LuMapPin,
  LuPackage,
  LuPhone,
  LuReceipt,
  LuRefreshCw,
  LuShare2,
  LuShoppingBag,
  LuUpload,
  LuUser,
  LuUtensilsCrossed,
} from 'react-icons/lu';
import { fetchCurrentCheckoutSettings, pixPaymentLine } from '@/utils/checkoutSettings';
import { useSeason } from './Season';

interface Endereco {
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  referencePoint?: string;
}

interface PedidoItem {
  nome: string;
  quantidade: number;
  preco: number;
  observacao?: string;
  size?: string;
  border?: string;
  extras?: string[];
}

interface Cliente {
  nome?: string;
  telefone?: string;
}

type PedidoStatus = 'pendente' | 'preparando' | 'pronto' | 'em_entrega' | 'entregue' | 'cancelado';

interface Pedido {
  _id: string;
  itens: PedidoItem[];
  total: number;
  status: PedidoStatus;
  data: string;
  endereco?: {
    address?: Endereco;
    deliveryFee?: number;
    estimatedTime?: string;
  };
  cliente?: Cliente;
  observacoes?: string;
  formaPagamento?: string;
  troco?: string;
  tipoEntrega?: string;
  comprovante?: {
    url: string;
    uploadedAt: string;
  };
}

const DELIVERY_FLOW: PedidoStatus[] = ['pendente', 'preparando', 'pronto', 'em_entrega', 'entregue'];
const PICKUP_FLOW: PedidoStatus[] = ['pendente', 'preparando', 'pronto', 'entregue'];

const STATUS_META: Record<
  PedidoStatus,
  {
    label: string;
    shortLabel: string;
    badgeStyle: string;
    dotColor: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  pendente: {
    label: 'Recebido',
    shortLabel: 'Recebido',
    badgeStyle: 'bg-[#fef3c7] text-[#92400e] border-[#f59e0b]/45',
    dotColor: 'bg-[#d97706]',
    icon: LuClock,
  },
  preparando: {
    label: 'Em preparo',
    shortLabel: 'Preparo',
    badgeStyle: 'bg-[#e0f2fe] text-[#075985] border-[#38bdf8]/45',
    dotColor: 'bg-[#0284c7]',
    icon: LuFlame,
  },
  pronto: {
    label: 'Pronto',
    shortLabel: 'Pronto',
    badgeStyle: 'bg-[#d1fae5] text-[#065f46] border-[#34d399]/50',
    dotColor: 'bg-[#059669]',
    icon: LuPackage,
  },
  em_entrega: {
    label: 'Em entrega',
    shortLabel: 'Entrega',
    badgeStyle: 'bg-[#ede9fe] text-[#5b21b6] border-[#a78bfa]/50',
    dotColor: 'bg-[#7c3aed]',
    icon: LuBike,
  },
  entregue: {
    label: 'Entregue',
    shortLabel: 'Entregue',
    badgeStyle: 'bg-[#dcfce7] text-[#14532d] border-[#4ade80]/55',
    dotColor: 'bg-[#16a34a]',
    icon: LuCircleCheck,
  },
  cancelado: {
    label: 'Cancelado',
    shortLabel: 'Cancelado',
    badgeStyle: 'bg-[#fee2e2] text-[#991b1b] border-[#f87171]/55',
    dotColor: 'bg-[#dc2626]',
    icon: LuCircleX,
  },
};

const money = (n: number) =>
  Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatPhoneDisplay(raw: string) {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return raw;
}

function StatusTrack({
  status,
  tipoEntrega,
  isNatal,
}: {
  status: PedidoStatus;
  tipoEntrega?: string;
  isNatal: boolean;
}) {
  if (status === 'cancelado') {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-[#f87171]/50 bg-[#fef2f2] px-3.5 py-2.5 text-xs font-semibold text-[#991b1b]">
        <LuCircleX className="h-4 w-4 shrink-0" aria-hidden="true" />
        Este pedido foi cancelado
      </div>
    );
  }

  const isPickup = tipoEntrega === 'retirada';
  const flow = isPickup ? PICKUP_FLOW : DELIVERY_FLOW;
  const currentIdx = Math.max(0, flow.indexOf(status));

  return (
    <div className="rounded-xl border border-[var(--sf-line)] bg-[var(--sf-bg)] px-3 py-3.5 sm:px-4">
      <div className="flex items-start">
        {flow.map((step, idx) => {
          const done = idx <= currentIdx;
          const current = idx === currentIdx;
          const StepIcon = STATUS_META[step].icon;
          const stepLabel =
            isPickup && step === 'entregue' ? 'Retirado' : STATUS_META[step].shortLabel;

          return (
            <React.Fragment key={step}>
              <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
                <span
                  className={`relative flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border transition-all ${
                    done
                      ? isNatal
                        ? 'border-[#c99d42] bg-[#133829] text-[#fcf0d0] shadow-sm'
                        : 'border-[#bb3027] bg-[#bb3027] text-white shadow-sm'
                      : 'border-[var(--sf-line)] bg-[var(--sf-card)] text-[var(--sf-faint)]'
                  } ${
                    current
                      ? isNatal
                        ? 'ring-4 ring-[#c99d42]/30'
                        : 'ring-4 ring-[#bb3027]/20'
                      : ''
                  }`}
                >
                  <StepIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span
                  className={`truncate max-w-full text-[10px] sm:text-[11px] leading-tight ${
                    current
                      ? 'font-bold text-[var(--sf-ink)]'
                      : done
                      ? 'font-semibold text-[var(--sf-secondary)]'
                      : 'font-medium text-[var(--sf-faint)]'
                  }`}
                >
                  {stepLabel}
                </span>
              </div>

              {idx < flow.length - 1 && (
                <div className="mt-3.5 sm:mt-4 flex-1 px-0.5">
                  <div
                    className={`h-0.5 w-full rounded-full transition-colors ${
                      idx < currentIdx
                        ? isNatal
                          ? 'bg-[#c99d42]'
                          : 'bg-[#bb3027]'
                        : 'bg-[var(--sf-line)]'
                    }`}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

function OrdersSkeleton() {
  return (
    <div role="status" aria-label="Carregando seus pedidos" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {[0, 1].map((idx) => (
        <div
          key={idx}
          className="storefront-order-card p-5 space-y-4 animate-pulse"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-2">
              <div className="h-5 w-32 rounded-lg bg-[var(--sf-line)]" />
              <div className="h-3 w-24 rounded-md bg-[var(--sf-overlay)]" />
            </div>
            <div className="h-7 w-24 rounded-full bg-[var(--sf-line)]" />
          </div>
          <div className="h-16 w-full rounded-xl bg-[var(--sf-overlay)]" />
          <div className="grid grid-cols-2 gap-2.5">
            <div className="h-14 rounded-xl bg-[var(--sf-overlay)]" />
            <div className="h-14 rounded-xl bg-[var(--sf-overlay)]" />
          </div>
          <div className="h-12 rounded-xl bg-[var(--sf-overlay)]" />
        </div>
      ))}
    </div>
  );
}

export default function RecentOrders({ onGoMenu }: { onGoMenu?: () => void } = {}) {
  const isNatal = useSeason() === 'natal';
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [mensagemCompartilhamento, setMensagemCompartilhamento] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<number>(0);
  const [uploadingComprovante, setUploadingComprovante] = useState<string | null>(null);
  const [newOrderNotification, setNewOrderNotification] = useState<string | null>(null);
  const [savedPhone, setSavedPhone] = useState<string>('');
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [editingPhone, setEditingPhone] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'active'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const notifiedPedidosRef = useRef<Set<string>>(new Set());
  const previousIdsRef = useRef<Set<string>>(new Set());
  const lastUpdateRef = useRef<number>(0);

  const [statusUpdateCount] = useState<Record<string, number>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      return JSON.parse(localStorage.getItem('statusUpdateCounts') || '{}');
    } catch {
      return {};
    }
  });

  const UPDATE_INTERVAL = 30_000;

  const fetchPedidos = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && lastUpdateRef.current && now - lastUpdateRef.current < UPDATE_INTERVAL) return;

    try {
      if (lastUpdateRef.current === 0) setLoading(true);
      else setRefreshing(true);
      setError(null);

      const telefone = (localStorage.getItem('customerPhone') || '').trim();
      setSavedPhone(telefone);
      if (!telefone) {
        setPedidos([]);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const url = `/api/pedidos?telefone=${encodeURIComponent(telefone)}`;
      const response = await fetch(url, { cache: 'no-store' });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || 'Erro ao carregar pedidos');

      const telefoneClienteNormalizado = telefone.replace(/\D/g, '');
      const pedidosFiltrados = (data.data || []).filter((pedido: Pedido) => {
        const telefonePedido = pedido.cliente?.telefone || '';
        if (!telefonePedido) return false;
        const telefonePedidoNormalizado = telefonePedido.replace(/\D/g, '');
        return (
          telefoneClienteNormalizado === telefonePedidoNormalizado ||
          (telefoneClienteNormalizado.length >= 8 &&
            telefonePedidoNormalizado.includes(telefoneClienteNormalizado)) ||
          (telefonePedidoNormalizado.length >= 8 &&
            telefoneClienteNormalizado.includes(telefonePedidoNormalizado))
        );
      });

      const pedidosFormatados: Pedido[] = pedidosFiltrados.map((pedido: Pedido) => ({
        ...pedido,
        itens: pedido.itens || [],
        total: pedido.total || 0,
        status: (pedido.status || 'pendente') as PedidoStatus,
        data: pedido.data || new Date().toISOString(),
        cliente: pedido.cliente || { nome: '', telefone: '' },
        endereco: pedido.endereco || {
          address: { street: '', number: '', complement: '', neighborhood: '', referencePoint: '' },
          deliveryFee: 0,
          estimatedTime: '30-45 minutos',
        },
        formaPagamento: pedido.formaPagamento || '',
        observacoes: pedido.observacoes || '',
        tipoEntrega: pedido.tipoEntrega || 'entrega',
        comprovante: pedido.comprovante || undefined,
      }));

      if (previousIdsRef.current.size > 0) {
        const novos = pedidosFormatados.filter((p) => !previousIdsRef.current.has(p._id));
        if (novos.length > 0 && !notifiedPedidosRef.current.has(novos[0]._id)) {
          notifiedPedidosRef.current.add(novos[0]._id);
          setNewOrderNotification(`Novo pedido #${novos[0]._id.slice(-6)} recebido!`);
          window.setTimeout(() => setNewOrderNotification(null), 5000);
        }
      }
      previousIdsRef.current = new Set(pedidosFormatados.map((p) => p._id));

      setPedidos(pedidosFormatados);
      lastUpdateRef.current = now;
      setLastUpdate(now);
    } catch (err) {
      console.error('Erro ao carregar pedidos:', err);
      setError(err instanceof Error ? err.message : 'Erro ao carregar pedidos');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchPedidos(true);
    const interval = window.setInterval(() => void fetchPedidos(false), UPDATE_INTERVAL);
    const handleFocus = () => void fetchPedidos(true);
    const handleVisibility = () => {
      if (!document.hidden) void fetchPedidos(true);
    };
    const handleNewOrder = () => void fetchPedidos(true);

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pedido-salvo', handleNewOrder);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pedido-salvo', handleNewOrder);
    };
  }, [fetchPedidos]);

  const handleSavePhone = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = phoneInput.trim();
    if (cleaned.replace(/\D/g, '').length < 8) {
      setError('Informe um telefone válido com DDD para consultar seus pedidos.');
      return;
    }
    localStorage.setItem('customerPhone', cleaned);
    setSavedPhone(cleaned);
    setEditingPhone(false);
    setError(null);
    previousIdsRef.current = new Set();
    lastUpdateRef.current = 0;
    void fetchPedidos(true);
  };

  const handleUploadComprovante = async (pedidoId: string, file: File) => {
    try {
      setUploadingComprovante(pedidoId);
      setError(null);
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch(`/api/pedidos/${pedidoId}/comprovante`, {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || 'Erro ao enviar comprovante');

      setPedidos((prev) =>
        prev.map((pedido) =>
          pedido._id === pedidoId ? { ...pedido, comprovante: data.data } : pedido
        )
      );
      setMensagem('Comprovante enviado com sucesso!');
      window.setTimeout(() => setMensagem(null), 3500);
      void fetchPedidos(true);
    } catch (err) {
      console.error('Erro ao enviar comprovante:', err);
      setError(err instanceof Error ? err.message : 'Erro ao enviar comprovante');
    } finally {
      setUploadingComprovante(null);
    }
  };

  const pickComprovante = (pedidoId: string) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) void handleUploadComprovante(pedidoId, file);
    };
    input.click();
  };

  const handleCompartilharPedido = async (pedido: Pedido) => {
    try {
      const pixLine =
        pedido.formaPagamento?.toLowerCase() === 'pix'
          ? pixPaymentLine(await fetchCurrentCheckoutSettings(true))
          : '';
      const divider = '--------------------';
      const lines = [
        `*Do'Cheff - Pedido #${pedido._id.slice(-6)}*`,
        divider,
        `Data: ${new Date(pedido.data).toLocaleString('pt-BR')}`,
        `Status: ${STATUS_META[pedido.status].label}`,
        divider,
        `*Cliente*`,
        `Nome: ${pedido.cliente?.nome || 'Nao informado'}`,
        `Telefone: ${pedido.cliente?.telefone || 'Nao informado'}`,
        divider,
      ];

      if (pedido.tipoEntrega === 'entrega') {
        lines.push(
          `*Endereco*`,
          `${pedido.endereco?.address?.street || '-'}, N. ${pedido.endereco?.address?.number || '-'}`,
          ...(pedido.endereco?.address?.complement
            ? [`Compl: ${pedido.endereco.address.complement}`]
            : []),
          `Bairro: ${pedido.endereco?.address?.neighborhood || '-'}`,
          `Ref: ${pedido.endereco?.address?.referencePoint || '-'}`,
          divider
        );
      } else {
        lines.push(`*Entrega*`, `Retirada no Local`, divider);
      }

      lines.push(`*Itens*`);
      pedido.itens.forEach((item, i) => {
        lines.push(
          `${i + 1}) ${item.quantidade}x ${item.nome}${item.size ? ` (${item.size})` : ''}`,
          ...(item.border ? [`   Borda: ${item.border}`] : []),
          ...(item.extras?.length ? [`   Extras: ${item.extras.join(', ')}`] : []),
          ...(item.observacao ? [`   Obs: ${item.observacao}`] : []),
          `   R$ ${money(item.preco * item.quantidade)}`
        );
      });

      lines.push(
        divider,
        `Pagamento: ${pedido.formaPagamento?.toLowerCase() === 'pix' ? 'PIX' : pedido.formaPagamento || '-'}`,
        ...(pedido.formaPagamento?.toLowerCase() === 'pix' ? [pixLine] : []),
        `*TOTAL: R$ ${money(pedido.total)}*`
      );

      const pedidoText = lines.join('\n');

      if (navigator.share) {
        await navigator.share({
          title: `Pedido Do'Cheff #${pedido._id.slice(-6)}`,
          text: pedidoText,
        });
      } else {
        await navigator.clipboard.writeText(pedidoText);
        setMensagemCompartilhamento('Resumo do pedido copiado!');
        window.setTimeout(() => setMensagemCompartilhamento(null), 3000);
      }
    } catch (err) {
      console.error('Erro ao compartilhar pedido:', err);
      setMensagemCompartilhamento('Erro ao compartilhar');
      window.setTimeout(() => setMensagemCompartilhamento(null), 3000);
    }
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const formatPayment = (fp?: string) => {
    const v = (fp || '').toLowerCase();
    if (v === 'pix') return 'PIX';
    if (v === 'cartao' || v === 'cartão') return 'Cartão';
    if (v === 'dinheiro') return 'Dinheiro';
    return fp || '-';
  };

  const activePedidos = useMemo(
    () => pedidos.filter((p) => p.status !== 'entregue' && p.status !== 'cancelado'),
    [pedidos]
  );

  const visiblePedidos = useMemo(
    () => (filterMode === 'active' ? activePedidos : pedidos),
    [filterMode, activePedidos, pedidos]
  );

  const lastUpdateTime = lastUpdate
    ? new Date(lastUpdate).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <div className="space-y-5">
      {/* Barra de identificação de telefone + filtros + atualizar */}
      <div className="storefront-orders-toolbar">
        {savedPhone && !editingPhone ? (
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--sf-line)] bg-[var(--sf-bg)] text-[var(--sf-accent)]"
              aria-hidden="true"
            >
              <LuPhone className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--sf-faint)]">
                Telefone acompanhado
              </p>
              <p className="text-sm font-bold text-[var(--sf-ink)] tabular-nums">
                {formatPhoneDisplay(savedPhone)}
                {lastUpdateTime && (
                  <span className="ml-2 text-xs font-normal text-[var(--sf-muted)]">
                    · atualizado às {lastUpdateTime}
                  </span>
                )}
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSavePhone} className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <label className="storefront-search flex-1 !w-auto">
              <LuPhone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">Consultar pedidos por telefone</span>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="Digite seu WhatsApp com DDD (ex: 84 99999-9999)"
                autoComplete="tel"
              />
            </label>
            <div className="flex items-center gap-2">
              <button type="submit" className="storefront-primary !min-h-[44px] !py-2.5 !px-5 !gap-2 flex-1 sm:flex-initial">
                Buscar pedidos
              </button>
              {savedPhone && (
                <button
                  type="button"
                  onClick={() => setEditingPhone(false)}
                  className="storefront-orders-back !min-h-[44px] !px-4"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        )}

        {savedPhone && !editingPhone && (
          <div className="flex flex-wrap items-center gap-2">
            {pedidos.length > 1 && (
              <div
                role="group"
                aria-label="Filtrar seus pedidos"
                className="inline-flex rounded-full border border-[var(--sf-line)] bg-[var(--sf-tabs)] p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={filterMode === 'all'}
                  onClick={() => setFilterMode('all')}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    filterMode === 'all'
                      ? isNatal
                        ? 'bg-[#133829] text-[#fff7e2]'
                        : 'bg-[var(--sf-accent)] text-white'
                      : 'text-[var(--sf-muted)] hover:text-[var(--sf-ink)]'
                  }`}
                >
                  Todos ({pedidos.length})
                </button>
                <button
                  type="button"
                  aria-pressed={filterMode === 'active'}
                  onClick={() => setFilterMode('active')}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    filterMode === 'active'
                      ? isNatal
                        ? 'bg-[#133829] text-[#fff7e2]'
                        : 'bg-[var(--sf-accent)] text-white'
                      : 'text-[var(--sf-muted)] hover:text-[var(--sf-ink)]'
                  }`}
                >
                  Em andamento ({activePedidos.length})
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setPhoneInput(savedPhone);
                setEditingPhone(true);
              }}
              className="min-h-[40px] rounded-full border border-[var(--sf-line)] bg-[var(--sf-bg)] px-3.5 py-1.5 text-xs font-bold text-[var(--sf-secondary)] transition hover:border-[var(--sf-accent)] hover:text-[var(--sf-ink)]"
            >
              Trocar número
            </button>

            <button
              type="button"
              disabled={refreshing}
              onClick={() => void fetchPedidos(true)}
              aria-label="Atualizar status dos pedidos"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--sf-line)] bg-[var(--sf-bg)] px-3.5 py-1.5 text-xs font-bold text-[var(--sf-ink)] transition hover:border-[var(--sf-accent)] disabled:opacity-50"
            >
              <LuRefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{refreshing ? 'Atualizando…' : 'Atualizar'}</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#f87171]/55 bg-[#fef2f2] px-4 py-3.5 text-sm text-[#991b1b]"
        >
          <span>
            <strong className="font-bold">Ops:</strong> {error}
          </span>
          <button
            type="button"
            onClick={() => void fetchPedidos(true)}
            className="text-xs font-bold underline underline-offset-2"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {loading && pedidos.length === 0 ? (
        <OrdersSkeleton />
      ) : !savedPhone ? (
        <div className="storefront-order-card items-center px-6 py-14 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--sf-line)] bg-[var(--sf-bg)] text-[var(--sf-accent)]">
            <LuReceipt className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[var(--sf-ink)]">
            Nenhum pedido salvo neste navegador
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--sf-muted)] leading-relaxed">
            Digite seu WhatsApp acima para localizar pedidos anteriores ou faça um novo pedido pelo nosso cardápio.
          </p>
          {onGoMenu && (
            <button
              type="button"
              onClick={onGoMenu}
              className="storefront-primary mt-6 !gap-2.5"
            >
              <LuUtensilsCrossed className="h-4 w-4" aria-hidden="true" />
              Explorar cardápio
            </button>
          )}
        </div>
      ) : visiblePedidos.length === 0 ? (
        <div className="storefront-order-card items-center px-6 py-14 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--sf-line)] bg-[var(--sf-bg)] text-[var(--sf-accent)]">
            <LuShoppingBag className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[var(--sf-ink)]">
            {filterMode === 'active'
              ? 'Nenhum pedido em andamento'
              : 'Nenhum pedido encontrado para este telefone'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--sf-muted)] leading-relaxed">
            {filterMode === 'active'
              ? 'Todos os seus pedidos anteriores já foram finalizados.'
              : 'Assim que você finalizar um pedido no cardápio, o acompanhamento aparece aqui em tempo real.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {filterMode === 'active' ? (
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className="storefront-orders-back"
              >
                Ver todo o histórico
              </button>
            ) : (
              onGoMenu && (
                <button
                  type="button"
                  onClick={onGoMenu}
                  className="storefront-primary !gap-2.5"
                >
                  <LuUtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                  Ir para o cardápio
                </button>
              )
            )}
          </div>
        </div>
      ) : (
        <motion.div
          initial="hidden"
          animate="visible"
          variants={{
            hidden: { opacity: 0 },
            visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
          }}
          className="grid grid-cols-1 gap-5 lg:grid-cols-2"
        >
          {visiblePedidos.map((pedido) => {
            const expanded = expandedId === pedido._id || visiblePedidos.length === 1;
            const meta = STATUS_META[pedido.status] || STATUS_META.pendente;
            const updates = statusUpdateCount[pedido._id] || 0;
            const isActive = pedido.status !== 'entregue' && pedido.status !== 'cancelado';

            return (
              <motion.article
                key={pedido._id}
                id={`pedido-${pedido._id}`}
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  visible: { opacity: 1, y: 0 },
                }}
                className="storefront-order-card"
              >
                {/* Header do card */}
                <div className="flex items-start justify-between gap-3 border-b border-[var(--sf-line)] bg-[var(--sf-bg)]/60 px-4 py-4 sm:px-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sf-ink)]">
                        Pedido{' '}
                        <span className="font-mono text-[var(--sf-accent)]">
                          #{pedido._id.slice(-6)}
                        </span>
                      </h2>
                      {updates > 0 && (
                        <span className="rounded-full bg-[var(--sf-accent)] px-2 py-0.5 text-[10px] font-bold text-white">
                          {updates} novo{updates > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--sf-faint)] tabular-nums">
                      {formatDate(pedido.data)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${meta.badgeStyle}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${meta.dotColor} ${
                          isActive ? 'animate-pulse' : ''
                        }`}
                        aria-hidden="true"
                      />
                      {meta.label}
                    </span>

                    <button
                      type="button"
                      onClick={() => void handleCompartilharPedido(pedido)}
                      className="storefront-order-btn-icon"
                      aria-label="Compartilhar pedido"
                      title="Compartilhar / Copiar pedido"
                    >
                      <LuShare2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Corpo */}
                <div className="flex flex-1 flex-col space-y-4 px-4 py-4 sm:px-5">
                  <StatusTrack
                    status={pedido.status}
                    tipoEntrega={pedido.tipoEntrega}
                    isNatal={isNatal}
                  />

                  {/* Metadados do pedido */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
                    <div className="storefront-order-panel flex items-start gap-2.5 px-3.5 py-2.5">
                      <LuUser className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sf-faint)]" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--sf-faint)]">
                          Cliente
                        </p>
                        <p className="mt-0.5 truncate font-semibold text-[var(--sf-ink)]">
                          {pedido.cliente?.nome || 'Não informado'}
                        </p>
                      </div>
                    </div>

                    <div className="storefront-order-panel flex items-start gap-2.5 px-3.5 py-2.5">
                      <LuCreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sf-faint)]" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--sf-faint)]">
                          Pagamento
                        </p>
                        <p className="mt-0.5 font-semibold text-[var(--sf-ink)]">
                          {formatPayment(pedido.formaPagamento)}
                          {pedido.formaPagamento === 'dinheiro' && pedido.troco
                            ? ` · Troco p/ R$ ${pedido.troco}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <div className="storefront-order-panel sm:col-span-2 flex items-start gap-2.5 px-3.5 py-2.5">
                      <LuMapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sf-accent)]" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--sf-faint)]">
                          {pedido.tipoEntrega === 'retirada' ? 'Retirada' : 'Entrega'}
                        </p>
                        <p className="mt-0.5 font-medium text-[var(--sf-ink)] leading-snug">
                          {pedido.tipoEntrega === 'retirada'
                            ? 'Retirada no balcão do restaurante'
                            : `${pedido.endereco?.address?.street || '-'}, ${
                                pedido.endereco?.address?.number || '-'
                              }${
                                pedido.endereco?.address?.neighborhood
                                  ? ` · ${pedido.endereco.address.neighborhood}`
                                  : ''
                              }`}
                        </p>
                        {expanded && pedido.tipoEntrega === 'entrega' && pedido.endereco?.address && (
                          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[var(--sf-muted)]">
                            {pedido.endereco.address.complement && (
                              <span>Compl.: {pedido.endereco.address.complement}</span>
                            )}
                            {pedido.endereco.address.referencePoint && (
                              <span>Ref.: {pedido.endereco.address.referencePoint}</span>
                            )}
                            <span>Taxa: R$ {money(pedido.endereco.deliveryFee || 0)}</span>
                            <span>
                              Previsão: {pedido.endereco.estimatedTime || '30-45 minutos'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Itens */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : pedido._id)}
                      className="mb-2 flex w-full items-center justify-between text-left"
                    >
                      <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--sf-faint)]">
                        Itens do pedido ({pedido.itens.length})
                      </span>
                      {visiblePedidos.length > 1 && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--sf-accent)]">
                          {expanded ? (
                            <>
                              Recolher <LuChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </>
                          ) : (
                            <>
                              Ver detalhes <LuChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </>
                          )}
                        </span>
                      )}
                    </button>

                    <ul className="divide-y divide-[var(--sf-line)] rounded-xl border border-[var(--sf-line)] bg-[var(--sf-bg)] px-3.5">
                      {(expanded ? pedido.itens : pedido.itens.slice(0, 2)).map((item, index) => (
                        <li key={index} className="flex items-start justify-between gap-3 py-2.5">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[var(--sf-ink)]">
                              <span className="font-bold text-[var(--sf-accent)]">
                                {item.quantidade}×
                              </span>{' '}
                              {item.nome}
                              {item.size ? (
                                <span className="text-[var(--sf-muted)]"> ({item.size})</span>
                              ) : null}
                            </p>
                            {expanded &&
                              (item.border || (item.extras && item.extras.length > 0)) && (
                                <p className="mt-0.5 text-xs text-[var(--sf-muted)]">
                                  {[
                                    item.border && `Borda: ${item.border}`,
                                    item.extras?.length
                                      ? `Extras: ${item.extras.join(', ')}`
                                      : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </p>
                              )}
                            {expanded && item.observacao && (
                              <p className="mt-1 text-xs font-medium text-[#92400e]">
                                Obs.: {item.observacao}
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 text-sm font-bold text-[var(--sf-price)] tabular-nums">
                            R$ {money(item.preco * item.quantidade)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {!expanded && pedido.itens.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(pedido._id)}
                        className="mt-2 w-full text-center text-xs font-semibold text-[var(--sf-muted)] hover:text-[var(--sf-accent)]"
                      >
                        + {pedido.itens.length - 2}{' '}
                        {pedido.itens.length - 2 === 1 ? 'item oculto' : 'itens ocultos'} · tocar para expandir
                      </button>
                    )}
                  </div>

                  {pedido.observacoes && (
                    <div className="rounded-xl border border-[#f59e0b]/40 bg-[#fffbeb] px-3.5 py-2.5 text-xs text-[#92400e]">
                      <strong className="font-bold">Observações:</strong> {pedido.observacoes}
                    </div>
                  )}

                  {/* Comprovante PIX */}
                  {pedido.formaPagamento?.toLowerCase() === 'pix' && (
                    <div className="rounded-xl border border-[#16a34a]/30 bg-[#eef9f1] p-3.5">
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#166534]">
                        Comprovante PIX
                      </p>
                      {pedido.comprovante ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#14532d]">
                              <LuCircleCheck className="h-4 w-4 text-[#16a34a]" aria-hidden="true" />
                              Comprovante enviado
                            </p>
                            <p className="text-[11px] text-[#3f6249] tabular-nums mt-0.5">
                              {new Date(pedido.comprovante.uploadedAt).toLocaleString('pt-BR')}
                            </p>
                          </div>
                          <a
                            href={pedido.comprovante.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#16a34a]/35 bg-white px-3 py-1.5 text-xs font-bold text-[#166534] transition hover:bg-[#dcfce7]"
                          >
                            Ver comprovante
                            <LuExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <p className="text-xs text-[#2d5a3b]">
                            Envie a foto ou print do comprovante para agilizar a confirmação.
                          </p>
                          <button
                            type="button"
                            disabled={uploadingComprovante === pedido._id}
                            onClick={() => pickComprovante(pedido._id)}
                            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#16a34a] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#15803d] disabled:opacity-55"
                          >
                            <LuUpload className="h-4 w-4" aria-hidden="true" />
                            {uploadingComprovante === pedido._id
                              ? 'Enviando comprovante…'
                              : 'Enviar comprovante PIX'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Rodapé / Total */}
                  <div className="mt-auto flex items-center justify-between border-t border-[var(--sf-line)] pt-3.5">
                    <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--sf-muted)]">
                      Total do pedido
                    </span>
                    <span className="font-display text-xl font-bold text-[var(--sf-price)] tabular-nums">
                      R$ {money(pedido.total)}
                    </span>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      )}

      {/* Toasts */}
      <AnimatePresence>
        {(mensagem || mensagemCompartilhamento) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            role="status"
            className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-full border border-[#16a34a]/40 bg-[#143d29] px-5 py-2.5 text-sm font-semibold text-[#f3fff7] shadow-xl"
          >
            {mensagem || mensagemCompartilhamento}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {newOrderNotification && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            role="status"
            className="fixed left-4 right-4 top-20 z-[70] mx-auto max-w-md sm:left-auto sm:right-6"
          >
            <div className="flex items-center gap-3 rounded-2xl border border-[#c99d42]/50 bg-[#133829] px-4 py-3 text-[#fff8ea] shadow-xl">
              <LuBell className="h-5 w-5 shrink-0 text-[#f4d27c]" aria-hidden="true" />
              <p className="flex-1 text-sm font-semibold">{newOrderNotification}</p>
              <button
                type="button"
                onClick={() => setNewOrderNotification(null)}
                aria-label="Fechar aviso"
                className="flex h-7 w-7 items-center justify-center rounded-full text-white/75 hover:bg-white/10 hover:text-white"
              >
                ×
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
