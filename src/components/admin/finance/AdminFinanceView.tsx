'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  LuCircleCheck,
  LuClock,
  LuDownload,
  LuPrinter,
  LuWallet,
} from 'react-icons/lu';
import { useAdminData } from '@/contexts/AdminDataContext';
import {
  channelLabel,
  csvDocument,
  formatAdminDate,
  paymentLabel,
  statusLabel,
} from '@/utils/adminAnalytics';
import {
  buildFinanceReport,
  financialOrderTotal,
  financePeriodLabel,
  FINANCE_TIME_ZONE,
} from '@/utils/financePeriod';
import { formatCurrency } from '@/utils/formatCurrency';
import { downloadCSV } from '../downloadCSV';
import FinancePeriodFilter from '../FinancePeriodFilter';
import { useAdminConfirm } from '../useAdminConfirm';
import AdminDataStatus from '../AdminDataStatus';
import {
  AdminButton,
  ChannelBadge,
  EmptyState,
  OrderStatusBadge,
  PageHeader,
  Pagination,
  SkeletonKpiGrid,
  SkeletonTable,
  StatCard,
  Surface,
} from '../ui';
import { FinanceOrderDetailModal } from './FinanceOrderDetailModal';

const PAGE_SIZE = 25;

const formatDate = (dateString: string) =>
  new Date(dateString).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: FINANCE_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
  });

export function AdminFinanceView() {
  const {
    orders,
    loading,
    error: loadError,
    financialPeriod: period,
    setFinancialPeriod,
    upsertOrder,
    refresh,
  } = useAdminData();
  const { confirm, confirmationDialog } = useAdminConfirm();

  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [finalizingId, setFinalizingId] = useState<string | null>(null);
  const [finalizingAll, setFinalizingAll] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const report = useMemo(() => buildFinanceReport(orders, period), [orders, period]);
  const periodPedidos = report.orders;
  const faturamentoTotal = report.revenue;
  const pedidosConcluidos = report.completed;
  const pedidosPendentesNoPeriodo = report.pendingOrders;
  const pedidosPendentes = pedidosPendentesNoPeriodo.length;
  const periodLabel = financePeriodLabel(period);

  const totalPages = Math.max(1, Math.ceil(periodPedidos.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedOrders = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return periodPedidos.slice(start, start + PAGE_SIZE);
  }, [periodPedidos, safePage]);

  const pedidoSelecionado = useMemo(
    () => (selectedOrderId ? orders.find((p) => p._id === selectedOrderId) || null : null),
    [orders, selectedOrderId]
  );

  const handleExportCSV = () => {
    const rows: (string | number)[][] = [
      ['Período', periodLabel],
      ['Faturamento concluído (R$)', faturamentoTotal.toFixed(2).replace('.', ',')],
      ['Pedidos concluídos', pedidosConcluidos],
      ['Pedidos pendentes', pedidosPendentes],
      [],
      ['Pedido', 'Data', 'Cliente', 'Modalidade', 'Status', 'Pagamento', 'Total (R$)'],
      ...periodPedidos.map((order) => [
        `#${order._id.slice(-6)}`,
        formatAdminDate(order.data, true),
        order.cliente?.nome || order.mesa || 'Não informado',
        channelLabel(order.tipoEntrega),
        statusLabel(order.status),
        paymentLabel(order.formaPagamento),
        financialOrderTotal(order).toFixed(2).replace('.', ','),
      ]),
    ];
    downloadCSV('financeiro.csv', csvDocument(rows));
  };

  const handleFinalizarPedido = async (pedidoId: string) => {
    try {
      setFinalizingId(pedidoId);
      setActionError(null);
      setSuccess(null);
      const res = await fetch(`/api/pedidos?id=${encodeURIComponent(pedidoId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'entregue' }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Erro ao finalizar pedido');
      const target = orders.find((p) => p._id === pedidoId);
      if (target) upsertOrder({ ...target, status: 'entregue' });
      setSuccess('Pedido finalizado com sucesso.');
      void refresh();
    } catch {
      setActionError('Erro ao finalizar pedido. Tente novamente.');
    } finally {
      setFinalizingId(null);
    }
  };

  const handleFinalizarTodos = async () => {
    const pendentes = pedidosPendentesNoPeriodo;
    if (pendentes.length === 0) return;

    const confirmado = await confirm({
      title: 'Finalizar pedidos do período?',
      message: `Finalizar ${pendentes.length} pedido(s) pendente(s) de "${periodLabel}"? Todos serão marcados como Entregue.`,
      confirmLabel: 'Finalizar pedidos',
    });
    if (!confirmado) return;

    setFinalizingAll(true);
    setSuccess(null);
    setActionError(null);

    const results = await Promise.allSettled(
      pendentes.map((p) =>
        fetch(`/api/pedidos?id=${encodeURIComponent(p._id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'entregue' }),
        }).then(async (res) => {
          const data = await res.json();
          if (!res.ok || !data.success) throw new Error();
          return p;
        })
      )
    );

    const succeeded = results
      .filter((r): r is PromiseFulfilledResult<(typeof pendentes)[number]> => r.status === 'fulfilled')
      .map((r) => r.value);

    succeeded.forEach((order) => upsertOrder({ ...order, status: 'entregue' }));

    const failedCount = pendentes.length - succeeded.length;
    if (failedCount > 0) {
      setActionError(
        `${failedCount} de ${pendentes.length} pedido(s) não puderam ser finalizados. Tente novamente.`
      );
    }
    if (succeeded.length > 0) {
      setSuccess(`${succeeded.length} pedido(s) finalizado(s) com sucesso.`);
      void refresh();
    }
    setFinalizingAll(false);
  };

  return (
    <div className="space-y-6">
      {confirmationDialog}

      <PageHeader
        eyebrow="Gestão · Finanças"
        title="Financeiro"
        description="Consulte o faturamento concluído, filtre por período, finalize pendências e exporte dados em CSV."
      >
        <AdminButton
          variant="secondary"
          disabled={periodPedidos.length === 0}
          onClick={handleExportCSV}
        >
          <LuDownload className="h-4 w-4" aria-hidden="true" />
          Exportar CSV
        </AdminButton>
      </PageHeader>

      <AdminDataStatus variant="bar" />

      {(actionError || loadError) && (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {actionError || loadError}
        </div>
      )}

      {success && (
        <p
          role="status"
          className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          {success}
        </p>
      )}

      <FinancePeriodFilter
        value={period}
        onChange={(next) => {
          setFinancialPeriod(next);
          setSuccess(null);
          setPage(1);
        }}
      />

      {loading ? (
        <div className="space-y-5">
          <SkeletonKpiGrid count={3} />
          <SkeletonTable rows={5} />
        </div>
      ) : (
        <>
          {/* Batch finalize banner */}
          {pedidosPendentesNoPeriodo.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3.5">
              <p className="text-sm text-amber-100">
                <strong className="font-bold text-white tabular-nums">
                  {pedidosPendentesNoPeriodo.length}
                </strong>{' '}
                {pedidosPendentesNoPeriodo.length === 1
                  ? 'pedido pendente em'
                  : 'pedidos pendentes em'}{' '}
                &ldquo;{periodLabel}&rdquo;
              </p>
              <AdminButton
                variant="primary"
                size="sm"
                loading={finalizingAll}
                onClick={() => void handleFinalizarTodos()}
                className="shrink-0"
              >
                Finalizar todos ({pedidosPendentesNoPeriodo.length})
              </AdminButton>
            </div>
          )}

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Faturamento concluído"
              value={faturamentoTotal.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
              sub="somente pedidos entregues no período"
              tone="emerald"
              icon={<LuWallet />}
            />
            <StatCard
              label="Pedidos concluídos"
              value={pedidosConcluidos}
              sub="contabilizados no faturamento"
              tone="emerald"
              icon={<LuCircleCheck />}
            />
            <StatCard
              label="Pedidos pendentes"
              value={pedidosPendentes}
              sub="ainda abertos neste período"
              tone={pedidosPendentes > 0 ? 'amber' : 'default'}
              icon={<LuClock />}
            />
          </div>

          {/* Orders List (Desktop Table + Mobile Cards) */}
          {periodPedidos.length === 0 ? (
            <EmptyState
              icon={<LuWallet />}
              title="Nenhum pedido encontrado neste período"
              description="Escolha outras datas ou limpe os filtros para visualizar todo o histórico."
            />
          ) : (
            <Surface padded={false} className="overflow-hidden">
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-500">
                      <th className="px-5 py-3.5">Pedido</th>
                      <th className="px-5 py-3.5">Cliente</th>
                      <th className="px-5 py-3.5">Modalidade</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Total</th>
                      <th className="px-5 py-3.5 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-sm">
                    {paginatedOrders.map((pedido) => {
                      const canFinalize =
                        pedido.status !== 'entregue' && pedido.status !== 'cancelado';
                      return (
                        <tr key={pedido._id} className="hover:bg-white/[0.025] transition-colors">
                          <td className="px-5 py-3.5">
                            <p className="font-mono font-bold text-white">
                              #{pedido._id.slice(-6)}
                            </p>
                            <p className="text-xs text-zinc-500 tabular-nums mt-0.5">
                              {formatDate(pedido.data)}
                            </p>
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-zinc-100">
                              {pedido.cliente?.nome || pedido.mesa || '—'}
                            </p>
                            <p className="text-xs text-zinc-500 mt-0.5">
                              {paymentLabel(pedido.formaPagamento)}
                            </p>
                          </td>
                          <td className="px-5 py-3.5">
                            <ChannelBadge channel={pedido.tipoEntrega} mesa={pedido.mesa} />
                          </td>
                          <td className="px-5 py-3.5">
                            <OrderStatusBadge status={pedido.status} />
                          </td>
                          <td className="px-5 py-3.5 text-right font-semibold text-white tabular-nums">
                            {formatCurrency(financialOrderTotal(pedido))}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-2">
                              <AdminButton
                                size="icon"
                                variant="ghost"
                                aria-label={`Imprimir pedido ${pedido._id.slice(-6)}`}
                                title="Imprimir comprovante"
                                onClick={() =>
                                  window.open(
                                    `/admin/print/${pedido._id}`,
                                    '_blank',
                                    'noopener,noreferrer'
                                  )
                                }
                              >
                                <LuPrinter className="h-4 w-4" aria-hidden="true" />
                              </AdminButton>
                              <AdminButton
                                size="sm"
                                variant="secondary"
                                onClick={() => setSelectedOrderId(pedido._id)}
                              >
                                Detalhes
                              </AdminButton>
                              {canFinalize && (
                                <AdminButton
                                  size="sm"
                                  variant="primary"
                                  loading={finalizingId === pedido._id}
                                  disabled={finalizingAll || Boolean(finalizingId)}
                                  onClick={() => void handleFinalizarPedido(pedido._id)}
                                >
                                  Finalizar
                                </AdminButton>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <ul className="md:hidden divide-y divide-white/[0.06]">
                {paginatedOrders.map((pedido) => {
                  const canFinalize = pedido.status !== 'entregue' && pedido.status !== 'cancelado';
                  return (
                    <li key={pedido._id} className="p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-white">
                          #{pedido._id.slice(-6)}
                        </span>
                        <OrderStatusBadge status={pedido.status} />
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-100 truncate">
                            {pedido.cliente?.nome || pedido.mesa || '—'}
                          </p>
                          <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                            {formatDate(pedido.data)} · {paymentLabel(pedido.formaPagamento)}
                          </p>
                        </div>
                        <strong className="font-display text-base font-bold text-white tabular-nums shrink-0">
                          {formatCurrency(financialOrderTotal(pedido))}
                        </strong>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <AdminButton
                          size="sm"
                          variant="secondary"
                          className="flex-1"
                          onClick={() => setSelectedOrderId(pedido._id)}
                        >
                          Ver detalhes
                        </AdminButton>
                        {canFinalize && (
                          <AdminButton
                            size="sm"
                            variant="primary"
                            className="flex-1"
                            loading={finalizingId === pedido._id}
                            disabled={finalizingAll || Boolean(finalizingId)}
                            onClick={() => void handleFinalizarPedido(pedido._id)}
                          >
                            Finalizar pedido
                          </AdminButton>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>

              <Pagination
                page={safePage}
                totalPages={totalPages}
                totalItems={periodPedidos.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
                itemLabel="pedidos"
              />
            </Surface>
          )}
        </>
      )}

      <AnimatePresence>
        {pedidoSelecionado && (
          <FinanceOrderDetailModal
            key={pedidoSelecionado._id}
            pedido={pedidoSelecionado}
            finalizing={finalizingId === pedidoSelecionado._id}
            disabled={finalizingAll || Boolean(finalizingId)}
            onClose={() => setSelectedOrderId(null)}
            onFinalize={(id) => void handleFinalizarPedido(id)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
