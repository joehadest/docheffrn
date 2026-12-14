'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { LuBike, LuClock, LuRefreshCw } from 'react-icons/lu';
import { useAdminData } from '@/contexts/AdminDataContext';
import type { Pedido } from '@/types/cart';
import { FINANCE_TIME_ZONE } from '@/utils/financePeriod';
import {
  filterOperationOrders,
  isActiveOrder,
  ORDER_STATUSES,
} from '../orderOperations';
import { useAdminConfirm } from '../useAdminConfirm';
import {
  AdminButton,
  AdminToast,
  EmptyState,
  PageHeader,
  Pagination,
  SkeletonCardGrid,
  cn,
} from '../ui';
import { OrderFiltersBar, type OrderDateFilter } from './OrderFiltersBar';
import { OrderCard } from './OrderCard';
import { OrderBoard } from './OrderBoard';
import { OrderDetailModal } from './OrderDetailModal';
import { shareOrderSummary, STATUS_DISPLAY_TEXT } from './shareOrder';

const ORDERS_PER_PAGE = 12;

export function AdminOrdersView({
  onOpenDeliveries,
}: {
  onOpenDeliveries?: (orderId?: string) => void;
}) {
  const {
    orders,
    loading,
    refreshing,
    error,
    lastUpdated,
    refresh,
    updateOrder,
    removeOrderLocal,
  } = useAdminData();
  const { confirm, confirmationDialog } = useAdminConfirm();

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState<OrderDateFilter>('active');
  const [view, setView] = useState<'list' | 'board'>('list');
  const [listPage, setListPage] = useState(1);
  const [now, setNow] = useState(() => Date.now());
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'success' | 'error' } | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const selectedOrder = useMemo(
    () => (selectedOrderId ? orders.find((o) => o._id === selectedOrderId) || null : null),
    [orders, selectedOrderId]
  );

  const filteredOrders = useMemo(
    () =>
      filterOperationOrders(
        orders,
        {
          search: searchFilter,
          status: statusFilter,
          channel: channelFilter,
          period: dateFilter,
        },
        new Date(now)
      ),
    [orders, searchFilter, statusFilter, channelFilter, dateFilter, now]
  );

  const visibleStatuses = useMemo(
    () =>
      ORDER_STATUSES.filter((status) =>
        statusFilter
          ? status === statusFilter
          : (dateFilter === 'active' && status !== 'entregue' && status !== 'cancelado') ||
            filteredOrders.some((order) => order.status === status)
      ),
    [statusFilter, dateFilter, filteredOrders]
  );

  const pendingCount = useMemo(
    () => orders.filter((order) => order.status === 'pendente').length,
    [orders]
  );
  const activeCount = useMemo(() => orders.filter(isActiveOrder).length, [orders]);

  const pageCount = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE));
  const currentPage = Math.min(listPage, pageCount);
  const listOrders = useMemo(() => {
    const start = (currentPage - 1) * ORDERS_PER_PAGE;
    return [...filteredOrders]
      .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
      .slice(start, start + ORDERS_PER_PAGE);
  }, [filteredOrders, currentPage]);

  const hasFilters = Boolean(searchFilter || statusFilter || channelFilter || dateFilter !== 'active');

  const changeDateFilter = useCallback(
    (period: OrderDateFilter) => {
      setDateFilter(period);
      setListPage(1);
      if (period === 'active' && (statusFilter === 'entregue' || statusFilter === 'cancelado')) {
        setStatusFilter('');
      }
    },
    [statusFilter]
  );

  const clearFilters = useCallback(() => {
    setSearchFilter('');
    setStatusFilter('');
    setChannelFilter('');
    setDateFilter('active');
    setListPage(1);
  }, []);

  const handleAdvance = useCallback(
    async (order: Pedido, nextStatus: Pedido['status']) => {
      if (updatingStatus) return;
      try {
        setUpdatingStatus(order._id);
        await updateOrder(order._id, { status: nextStatus, expectedStatus: order.status });
        setToast({
          message: `Pedido #${order._id.slice(-6)}: ${STATUS_DISPLAY_TEXT[nextStatus]}`,
          tone: 'success',
        });
      } catch (err) {
        setToast({
          message: err instanceof Error ? err.message : 'Erro ao atualizar status do pedido.',
          tone: 'error',
        });
      } finally {
        setUpdatingStatus(null);
      }
    },
    [updatingStatus, updateOrder]
  );

  const handleCancelOrder = useCallback(
    async (order: Pedido) => {
      const ok = await confirm({
        title: 'Cancelar pedido?',
        message: `O pedido #${order._id.slice(-6)} ficará marcado como cancelado e continuará no histórico.`,
        confirmLabel: 'Cancelar pedido',
        destructive: true,
      });
      if (!ok) return;
      await handleAdvance(order, 'cancelado');
    },
    [confirm, handleAdvance]
  );

  const handleRemoveOrder = useCallback(
    async (id: string) => {
      const ok = await confirm({
        title: 'Remover pedido?',
        message: 'Este pedido será removido permanentemente do sistema. Deseja continuar?',
        confirmLabel: 'Remover pedido',
        destructive: true,
      });
      if (!ok) return;

      try {
        setUpdatingStatus(id);
        const res = await fetch(`/api/pedidos?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
        const data = await res.json();
        if (res.ok && data.success) {
          removeOrderLocal(id);
          setSelectedOrderId(null);
          setToast({ message: 'Pedido removido com sucesso.', tone: 'success' });
        } else {
          setToast({ message: data.message || 'Erro ao remover pedido.', tone: 'error' });
        }
      } catch {
        setToast({ message: 'Erro ao remover pedido. Tente novamente.', tone: 'error' });
      } finally {
        setUpdatingStatus(null);
      }
    },
    [confirm, removeOrderLocal]
  );

  const handleShare = useCallback(async (pedido: Pedido) => {
    const result = await shareOrderSummary(pedido);
    if (result.notice) {
      setToast({ message: result.notice, tone: result.ok ? 'info' : 'error' });
    }
  }, []);

  const handleSelectOrder = useCallback((pedido: Pedido) => {
    setSelectedOrderId(pedido._id);
  }, []);

  const handleNavigateDeliveries = useCallback(
    (orderId?: string) => {
      onOpenDeliveries?.(orderId);
    },
    [onOpenDeliveries]
  );

  const handlePageChange = useCallback((page: number) => {
    setListPage(page);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <div className="space-y-6">
      {confirmationDialog}

      <PageHeader
        eyebrow="Operação"
        title="Central de pedidos"
        description="Acompanhe a fila em tempo real, confira os detalhes e avance cada pedido."
      >
        {onOpenDeliveries && (
          <AdminButton variant="secondary" onClick={() => handleNavigateDeliveries()}>
            <LuBike className="h-4 w-4" aria-hidden="true" />
            Entregas
          </AdminButton>
        )}
        <AdminButton variant="secondary" disabled={refreshing} onClick={() => void refresh()}>
          <LuRefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} aria-hidden="true" />
          {refreshing ? 'Atualizando…' : 'Atualizar'}
        </AdminButton>
      </PageHeader>

      {/* Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121216] px-4 py-3 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-zinc-300">
            <strong className="text-white tabular-nums">{activeCount}</strong> em andamento
          </span>
          <span className="text-zinc-300">
            <strong className="text-amber-300 tabular-nums">{pendingCount}</strong> aguardando preparo
          </span>
        </div>
        <span className="text-xs text-zinc-500 tabular-nums">
          {lastUpdated
            ? `Atualizado às ${lastUpdated.toLocaleTimeString('pt-BR', {
                timeZone: FINANCE_TIME_ZONE,
                hour: '2-digit',
                minute: '2-digit',
              })}`
            : 'Aguardando atualização'}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          <p>{error}</p>
          <AdminButton size="sm" variant="secondary" onClick={() => void refresh()}>
            Tentar novamente
          </AdminButton>
        </div>
      )}

      <OrderFiltersBar
        dateFilter={dateFilter}
        view={view}
        searchFilter={searchFilter}
        channelFilter={channelFilter}
        statusFilter={statusFilter}
        hasFilters={hasFilters}
        onChangeDateFilter={changeDateFilter}
        onChangeView={setView}
        onChangeSearch={(value) => {
          setSearchFilter(value);
          setListPage(1);
        }}
        onChangeChannel={(value) => {
          setChannelFilter(value);
          setListPage(1);
        }}
        onChangeStatus={(status) => {
          setStatusFilter(status);
          setListPage(1);
          if (dateFilter === 'active' && (status === 'entregue' || status === 'cancelado')) {
            setDateFilter('all');
          }
        }}
        onClearFilters={clearFilters}
      />

      {/* Results header */}
      <div
        ref={resultsRef}
        className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400"
      >
        <p role="status">
          <strong className="text-zinc-100 tabular-nums">{filteredOrders.length}</strong>{' '}
          {filteredOrders.length === 1 ? 'pedido encontrado' : 'pedidos encontrados'}
        </p>
        {filteredOrders.length > 0 && (
          <p className="inline-flex items-center gap-1.5 text-zinc-500">
            <LuClock className="h-3.5 w-3.5" aria-hidden="true" />
            {view === 'board' ? 'Mais antigos primeiro em cada etapa' : 'Mais recentes primeiro'}
          </p>
        )}
      </div>

      {/* Main Content */}
      {loading ? (
        <SkeletonCardGrid count={6} />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          title="Nenhum pedido encontrado"
          description="Nenhum pedido corresponde aos filtros selecionados."
          action={
            hasFilters ? (
              <AdminButton variant="secondary" onClick={clearFilters}>
                Limpar filtros
              </AdminButton>
            ) : undefined
          }
        />
      ) : view === 'board' ? (
        <OrderBoard
          visibleStatuses={visibleStatuses}
          orders={filteredOrders}
          now={now}
          updatingStatus={updatingStatus}
          onSelect={handleSelectOrder}
          onAdvance={handleAdvance}
          onShare={handleShare}
          onOpenDeliveries={handleNavigateDeliveries}
        />
      ) : (
        <div className="space-y-4">
          <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {listOrders.map((order) => (
              <li key={order._id}>
                <OrderCard
                  pedido={order}
                  now={now}
                  updatingStatus={updatingStatus}
                  onSelect={handleSelectOrder}
                  onAdvance={handleAdvance}
                  onShare={handleShare}
                  onOpenDeliveries={handleNavigateDeliveries}
                />
              </li>
            ))}
          </ul>

          {pageCount > 1 && (
            <div className="rounded-2xl border border-white/[0.08] bg-[#121216]">
              <Pagination
                page={currentPage}
                totalPages={pageCount}
                totalItems={filteredOrders.length}
                pageSize={ORDERS_PER_PAGE}
                onPageChange={handlePageChange}
                itemLabel="pedidos"
              />
            </div>
          )}
        </div>
      )}

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <OrderDetailModal
            key={selectedOrder._id}
            pedido={selectedOrder}
            updatingStatus={updatingStatus}
            onClose={() => setSelectedOrderId(null)}
            onAdvance={handleAdvance}
            onCancel={handleCancelOrder}
            onRemove={handleRemoveOrder}
            onShare={handleShare}
            onOpenDeliveries={handleNavigateDeliveries}
          />
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <AdminToast
            key={toast.message}
            message={toast.message}
            tone={toast.tone}
            onDone={() => setToast(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
