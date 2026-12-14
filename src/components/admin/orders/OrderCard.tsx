'use client';

import React from 'react';
import { LuBike, LuClock, LuShare2 } from 'react-icons/lu';
import type { Pedido } from '@/types/cart';
import { financialOrderTotal } from '@/utils/financePeriod';
import {
  isActiveOrder,
  nextOrderAction,
  nextOrderStatus,
  orderElapsedLabel,
} from '../orderOperations';
import { formatOrderDateTime } from './shareOrder';
import { AdminButton, ChannelBadge, OrderStatusBadge, cn } from '../ui';

const STATUS_TOP_ACCENT: Record<Pedido['status'], string> = {
  pendente: 'border-t-amber-500/60',
  preparando: 'border-t-sky-500/60',
  pronto: 'border-t-emerald-500/60',
  em_entrega: 'border-t-violet-500/60',
  entregue: 'border-t-emerald-600/40',
  cancelado: 'border-t-rose-600/50',
};

export const OrderCard = React.memo(function OrderCard({
  pedido,
  now,
  updatingStatus,
  onSelect,
  onAdvance,
  onShare,
  onOpenDeliveries,
}: {
  pedido: Pedido;
  now: number;
  updatingStatus: string | null;
  onSelect: (pedido: Pedido) => void;
  onAdvance: (pedido: Pedido, next: Pedido['status']) => void;
  onShare: (pedido: Pedido) => void;
  onOpenDeliveries: (orderId: string) => void;
}) {
  const nextStatus = nextOrderStatus(pedido);
  const needsCourier =
    pedido.tipoEntrega === 'entrega' &&
    pedido.status === 'pronto' &&
    !pedido.deliveryAssignment;
  const total = financialOrderTotal(pedido);

  return (
    <article
      className={cn(
        'flex flex-col justify-between gap-3.5 rounded-2xl border border-white/[0.08] border-t-2 bg-[#141418] p-4 transition-colors hover:border-white/[0.15]',
        STATUS_TOP_ACCENT[pedido.status]
      )}
    >
      <div className="space-y-3">
        {/* Top row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <strong className="font-mono text-sm font-bold text-white">
              #{pedido._id.slice(-6)}
            </strong>
            <ChannelBadge channel={pedido.tipoEntrega} mesa={pedido.mesa} />
          </div>
          <OrderStatusBadge status={pedido.status} />
        </div>

        {/* Customer */}
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-zinc-100 truncate">
            {pedido.cliente?.nome || 'Cliente não informado'}
          </h3>
          <p className="text-xs text-zinc-500 truncate mt-0.5">
            {pedido.cliente?.telefone ||
              (pedido.tipoEntrega === 'local' ? 'Atendimento presencial' : 'Telefone não informado')}
          </p>
        </div>

        {/* Items preview */}
        <div className="rounded-xl border border-white/[0.06] bg-[#0D0D11] px-3 py-2 text-xs text-zinc-300 space-y-1">
          {pedido.itens.length === 0 ? (
            <p className="text-zinc-500">Sem itens lançados</p>
          ) : (
            <>
              {pedido.itens.slice(0, 2).map((item, idx) => (
                <p key={idx} className="truncate">
                  <span className="font-semibold text-zinc-100">{item.quantidade}×</span> {item.nome}
                  {item.size ? <span className="text-zinc-500"> ({item.size})</span> : null}
                </p>
              ))}
              {pedido.itens.length > 2 && (
                <p className="text-zinc-500">
                  + {pedido.itens.length - 2} {pedido.itens.length - 2 === 1 ? 'item' : 'itens'}
                </p>
              )}
            </>
          )}
        </div>

        {/* Courier chip if assigned */}
        {pedido.deliveryAssignment && (
          <p className="inline-flex items-center gap-1.5 text-xs text-violet-300">
            <LuBike className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Entregador: <strong className="font-semibold">{pedido.deliveryAssignment.name}</strong>
          </p>
        )}

        {/* Total + timestamp */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <strong className="font-display text-base font-bold text-white tabular-nums">
            {total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </strong>
          <span
            title={formatOrderDateTime(pedido.data)}
            className="inline-flex items-center gap-1 text-[11px] text-zinc-400 tabular-nums"
          >
            <LuClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {isActiveOrder(pedido)
              ? orderElapsedLabel(pedido.data, now)
              : formatOrderDateTime(pedido.data)}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2 pt-2 border-t border-white/[0.06]">
        <div className="flex flex-wrap items-center gap-2">
          {nextStatus &&
            (needsCourier ? (
              <AdminButton
                variant="primary"
                size="sm"
                className="flex-1 min-w-[140px]"
                onClick={() => onOpenDeliveries(pedido._id)}
              >
                <LuBike className="h-3.5 w-3.5" aria-hidden="true" />
                Atribuir entregador
              </AdminButton>
            ) : (
              <AdminButton
                variant="primary"
                size="sm"
                className="flex-1 min-w-[130px]"
                disabled={!!updatingStatus}
                loading={updatingStatus === pedido._id}
                onClick={() => onAdvance(pedido, nextStatus)}
              >
                {nextOrderAction(pedido)}
              </AdminButton>
            ))}

          <AdminButton
            variant="secondary"
            size="sm"
            className={cn(!nextStatus && 'flex-1')}
            onClick={() => onSelect(pedido)}
          >
            Detalhes
          </AdminButton>

          <AdminButton
            variant="secondary"
            size="icon"
            aria-label={`Compartilhar pedido ${pedido._id.slice(-6)}`}
            title="Compartilhar / Copiar resumo"
            onClick={() => onShare(pedido)}
          >
            <LuShare2 className="h-4 w-4" aria-hidden="true" />
          </AdminButton>
        </div>

        {pedido.tipoEntrega === 'local' && pedido.status === 'pronto' && (
          <p className="text-[11px] text-emerald-300/90 leading-snug">
            Finalize o pagamento e feche esta conta na seção Mesas.
          </p>
        )}
      </div>
    </article>
  );
});
