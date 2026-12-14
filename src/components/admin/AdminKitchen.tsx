'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  LuChefHat,
  LuClock,
  LuPrinter,
  LuRefreshCw,
  LuUtensilsCrossed,
} from 'react-icons/lu';
import { useAdminData } from '@/contexts/AdminDataContext';
import type { Pedido } from '@/types/cart';
import { FINANCE_TIME_ZONE } from '@/utils/financePeriod';
import {
  matchesOrderSearch,
  ORDER_STATUS_LABELS,
  orderElapsedLabel,
} from './orderOperations';
import {
  AdminButton,
  AdminSelect,
  Badge,
  ChannelBadge,
  EmptyState,
  FieldLabel,
  PageHeader,
  SearchInput,
  SkeletonCardGrid,
  Surface,
  cn,
} from './ui';

const KITCHEN_STATUSES: Pedido['status'][] = ['pendente', 'preparando', 'pronto'];

const COLUMN_STYLES: Record<'pendente' | 'preparando' | 'pronto', { border: string; badge: string; dot: string }> = {
  pendente: {
    border: 'border-amber-500/25',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
  },
  preparando: {
    border: 'border-sky-500/25',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dot: 'bg-sky-400',
  },
  pronto: {
    border: 'border-emerald-500/25',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
};

export default function AdminKitchen() {
  const { orders, loading, refreshing, error, lastUpdated, refresh, updateOrder } = useAdminData();
  const [search, setSearch] = useState('');
  const [channel, setChannel] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const queue = useMemo(
    () =>
      orders
        .filter(
          (order) =>
            KITCHEN_STATUSES.includes(order.status) &&
            order.itens.length > 0 &&
            (!channel || channel === order.tipoEntrega) &&
            matchesOrderSearch(order, search)
        )
        .sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime()),
    [orders, channel, search]
  );

  const itemsToPrepare = useMemo(
    () =>
      queue
        .filter((order) => order.status !== 'pronto')
        .reduce((sum, order) => sum + order.itens.reduce((count, item) => count + item.quantidade, 0), 0),
    [queue]
  );

  const readyCount = useMemo(
    () => queue.filter((order) => order.status === 'pronto').length,
    [queue]
  );

  async function advance(order: Pedido) {
    if (updatingId) return;
    const status = order.status === 'pendente' ? 'preparando' : order.status === 'preparando' ? 'pronto' : null;
    if (!status) return;
    setUpdatingId(order._id);
    setActionError(null);
    setNotice('');
    try {
      await updateOrder(order._id, { status, expectedStatus: order.status });
      setNotice(`Pedido #${order._id.slice(-6)} marcado como ${status === 'preparando' ? 'em preparo' : 'pronto'}.`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Não foi possível atualizar o pedido. Tente novamente.'
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operação · KDS"
        title="Cozinha"
        description="Fila clara para preparar, conferir e liberar cada pedido. Os mais antigos aparecem primeiro."
      >
        <AdminButton variant="secondary" onClick={() => void refresh()} disabled={refreshing}>
          <LuRefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} aria-hidden="true" />
          {refreshing ? 'Atualizando…' : 'Atualizar'}
        </AdminButton>
      </PageHeader>

      {/* Resumo rápido da cozinha */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121216] px-4 py-3 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <span className="inline-flex items-center gap-2 text-zinc-300">
            <LuUtensilsCrossed className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <strong className="text-white tabular-nums">{itemsToPrepare}</strong> itens aguardando ou em preparo
          </span>
          <span className="inline-flex items-center gap-2 text-zinc-300">
            <LuChefHat className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <strong className="text-white tabular-nums">{readyCount}</strong>{' '}
            {readyCount === 1 ? 'pedido pronto' : 'pedidos prontos'}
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

      {(error || actionError) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          <p>{actionError || error}</p>
          <AdminButton size="sm" variant="secondary" disabled={refreshing} onClick={() => void refresh()}>
            Atualizar dados
          </AdminButton>
        </div>
      )}

      {notice && (
        <p
          role="status"
          className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          {notice}
        </p>
      )}

      {/* Filtros da cozinha */}
      <Surface>
        <fieldset className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end" aria-label="Filtros da cozinha">
          <div className="sm:col-span-7">
            <FieldLabel htmlFor="kitchen-search">Buscar pedido</FieldLabel>
            <SearchInput
              id="kitchen-search"
              value={search}
              onChange={setSearch}
              placeholder="Nome, telefone, número ou mesa"
            />
          </div>
          <div className={cn(search || channel ? 'sm:col-span-3' : 'sm:col-span-5')}>
            <FieldLabel htmlFor="kitchen-channel">Canal</FieldLabel>
            <AdminSelect
              id="kitchen-channel"
              value={channel}
              onChange={(event) => setChannel(event.target.value)}
            >
              <option value="">Todos os canais</option>
              <option value="entrega">Delivery</option>
              <option value="retirada">Retirada</option>
              <option value="local">Mesas</option>
            </AdminSelect>
          </div>
          {(search || channel) && (
            <div className="sm:col-span-2">
              <AdminButton
                variant="secondary"
                className="w-full"
                onClick={() => {
                  setSearch('');
                  setChannel('');
                }}
              >
                Limpar
              </AdminButton>
            </div>
          )}
        </fieldset>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-zinc-500">
          <LuClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          O tempo exibido começa na criação do pedido. Pedidos em aberto de dias anteriores continuam na fila.
        </p>
      </Surface>

      {/* Quadro KDS */}
      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : queue.length === 0 ? (
        <EmptyState
          icon={<LuChefHat />}
          title={search || channel ? 'Nenhum pedido encontrado' : 'Fila da cozinha em dia'}
          description={
            search || channel
              ? 'Nenhum pedido corresponde aos filtros selecionados.'
              : 'Novos pedidos com itens aparecerão automaticamente aqui.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {KITCHEN_STATUSES.map((status) => {
            const key = status as 'pendente' | 'preparando' | 'pronto';
            const columnOrders = queue.filter((order) => order.status === status);
            const style = COLUMN_STYLES[key];

            return (
              <section
                key={status}
                aria-labelledby={`kitchen-${status}`}
                className={cn(
                  'rounded-2xl border bg-[#101014] p-3.5 space-y-3',
                  style.border
                )}
              >
                <header className="flex items-center justify-between gap-2 px-1 pb-2 border-b border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <span className={cn('h-2 w-2 rounded-full', style.dot)} aria-hidden="true" />
                    <h2 id={`kitchen-${status}`} className="font-display text-sm font-bold text-white">
                      {ORDER_STATUS_LABELS[status]}
                    </h2>
                  </div>
                  <Badge className={cn('tabular-nums', style.badge)}>{columnOrders.length}</Badge>
                </header>

                {columnOrders.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/[0.07] py-8 text-center text-xs text-zinc-500">
                    Nenhum pedido nesta etapa.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {columnOrders.map((order) => {
                      const elapsedMin = Math.max(0, Math.floor((now - new Date(order.data).getTime()) / 60_000));
                      const isDelayed = order.status !== 'pronto' && elapsedMin >= 30;

                      return (
                        <li key={order._id}>
                          <article className="rounded-2xl border border-white/[0.08] bg-[#16161B] p-4 space-y-3 shadow-sm">
                            <div className="flex items-center justify-between gap-2">
                              <strong className="font-mono text-sm font-bold text-white">
                                #{order._id.slice(-6)}
                              </strong>
                              <ChannelBadge channel={order.tipoEntrega} mesa={order.mesa} />
                            </div>

                            <div>
                              <h3 className="text-sm font-semibold text-zinc-100">
                                {order.cliente?.nome || 'Cliente não informado'}
                              </h3>
                              <p
                                className={cn(
                                  'mt-1 inline-flex items-center gap-1.5 text-xs tabular-nums',
                                  isDelayed ? 'text-amber-300 font-semibold' : 'text-zinc-400'
                                )}
                              >
                                <LuClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                {orderElapsedLabel(order.data, now)}
                              </p>
                            </div>

                            {/* Itens do preparo */}
                            <ul className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.06] bg-[#101014] px-3 py-1">
                              {order.itens.map((item, index) => (
                                <li key={index} className="flex items-start gap-2.5 py-2.5 text-xs">
                                  <span className="inline-flex h-6 min-w-[26px] shrink-0 items-center justify-center rounded-md bg-red-500/15 px-1.5 font-mono text-xs font-bold text-red-300">
                                    {item.quantidade}×
                                  </span>
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <strong className="block text-sm font-semibold text-zinc-100 leading-snug">
                                      {item.nome}
                                    </strong>
                                    {item.size && <p className="text-zinc-400">Tamanho: {item.size}</p>}
                                    {item.flavors?.length ? (
                                      <p className="text-zinc-400">Sabores: {item.flavors.join(' / ')}</p>
                                    ) : null}
                                    {item.border && <p className="text-zinc-400">Borda: {item.border}</p>}
                                    {item.extras?.length ? (
                                      <p className="text-zinc-400">Adicionais: {item.extras.join(', ')}</p>
                                    ) : null}
                                    {item.observacao && (
                                      <p className="mt-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-amber-200 font-medium">
                                        Obs: {item.observacao}
                                      </p>
                                    )}
                                  </div>
                                </li>
                              ))}
                            </ul>

                            {order.observacoes && (
                              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">
                                <strong className="block text-[11px] uppercase tracking-wider text-amber-300 mb-0.5">
                                  Observação do pedido
                                </strong>
                                <p>{order.observacoes}</p>
                              </div>
                            )}

                            <div className="flex items-center gap-2 pt-1">
                              <AdminButton
                                variant="secondary"
                                size="icon"
                                aria-label={`Imprimir pedido ${order._id.slice(-6)}`}
                                title="Imprimir comanda"
                                onClick={() =>
                                  window.open(`/admin/print/${order._id}`, '_blank', 'noopener,noreferrer')
                                }
                              >
                                <LuPrinter className="h-4 w-4" aria-hidden="true" />
                              </AdminButton>

                              {order.status !== 'pronto' ? (
                                <AdminButton
                                  variant="primary"
                                  className="flex-1"
                                  disabled={!!updatingId}
                                  loading={updatingId === order._id}
                                  onClick={() => void advance(order)}
                                >
                                  {order.status === 'pendente' ? 'Iniciar preparo' : 'Marcar pronto'}
                                </AdminButton>
                              ) : (
                                <p className="flex-1 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 leading-snug">
                                  {order.tipoEntrega === 'local'
                                    ? 'Pronto para servir · feche em Mesas'
                                    : order.tipoEntrega === 'retirada'
                                    ? 'Aguardando retirada · finalize em Pedidos'
                                    : 'Aguardando expedição · veja Entregas'}
                                </p>
                              )}
                            </div>
                          </article>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
