'use client';

import React from 'react';
import type { Pedido } from '@/types/cart';
import { ORDER_STATUS_LABELS } from '../orderOperations';
import { Badge, cn } from '../ui';
import { OrderCard } from './OrderCard';

const DOT_BY_STATUS: Record<Pedido['status'], string> = {
  pendente: 'bg-amber-400',
  preparando: 'bg-sky-400',
  pronto: 'bg-emerald-400',
  em_entrega: 'bg-violet-400',
  entregue: 'bg-emerald-500',
  cancelado: 'bg-rose-400',
};

export function OrderBoard({
  visibleStatuses,
  orders,
  now,
  updatingStatus,
  onSelect,
  onAdvance,
  onShare,
  onOpenDeliveries,
}: {
  visibleStatuses: Pedido['status'][];
  orders: Pedido[];
  now: number;
  updatingStatus: string | null;
  onSelect: (pedido: Pedido) => void;
  onAdvance: (pedido: Pedido, next: Pedido['status']) => void;
  onShare: (pedido: Pedido) => void;
  onOpenDeliveries: (orderId: string) => void;
}) {
  return (
    <div
      role="region"
      aria-label="Pedidos organizados por status"
      className={cn(
        'grid gap-4 items-start',
        visibleStatuses.length === 1
          ? 'grid-cols-1 max-w-2xl'
          : visibleStatuses.length === 2
          ? 'grid-cols-1 md:grid-cols-2'
          : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'
      )}
    >
      {visibleStatuses.map((status) => {
        const columnOrders = orders
          .filter((order) => order.status === status)
          .sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());

        return (
          <section
            key={status}
            aria-labelledby={`ops-column-${status}`}
            className="rounded-2xl border border-white/[0.08] bg-[#101014] p-3.5 space-y-3"
          >
            <header className="flex items-center justify-between gap-2 px-1 pb-2 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <span className={cn('h-2 w-2 rounded-full', DOT_BY_STATUS[status])} aria-hidden="true" />
                <h2 id={`ops-column-${status}`} className="font-display text-sm font-bold text-white">
                  {ORDER_STATUS_LABELS[status]}
                </h2>
              </div>
              <Badge tone="neutral" className="tabular-nums">
                {columnOrders.length}
              </Badge>
            </header>

            {columnOrders.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/[0.07] py-8 text-center text-xs text-zinc-500">
                Nenhum pedido nesta etapa.
              </p>
            ) : (
              <ul
                aria-label={`Fila: ${ORDER_STATUS_LABELS[status]}`}
                className="space-y-3 max-h-[70vh] overflow-y-auto overscroll-contain pr-0.5"
              >
                {columnOrders.map((order) => (
                  <li key={order._id}>
                    <OrderCard
                      pedido={order}
                      now={now}
                      updatingStatus={updatingStatus}
                      onSelect={onSelect}
                      onAdvance={onAdvance}
                      onShare={onShare}
                      onOpenDeliveries={onOpenDeliveries}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
