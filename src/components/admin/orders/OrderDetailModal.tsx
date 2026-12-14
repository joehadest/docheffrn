'use client';

import React from 'react';
import {
  LuBike,
  LuCircleCheck,
  LuClipboardList,
  LuClock,
  LuExternalLink,
  LuPrinter,
  LuShare2,
  LuTrash2,
} from 'react-icons/lu';
import type { Pedido } from '@/types/cart';
import { financialOrderTotal } from '@/utils/financePeriod';
import { formatCurrency } from '@/utils/formatCurrency';
import { isActiveOrder, nextOrderAction, nextOrderStatus } from '../orderOperations';
import {
  calculateOrderDeliveryFee,
  calculateOrderSubtotal,
  formatOrderDateTime,
} from './shareOrder';
import { AdminButton, AdminModal, ChannelBadge, OrderStatusBadge } from '../ui';

export function OrderDetailModal({
  pedido,
  updatingStatus,
  onClose,
  onAdvance,
  onCancel,
  onRemove,
  onShare,
  onOpenDeliveries,
}: {
  pedido: Pedido;
  updatingStatus: string | null;
  onClose: () => void;
  onAdvance: (pedido: Pedido, next: Pedido['status']) => void;
  onCancel: (pedido: Pedido) => void;
  onRemove: (id: string) => void;
  onShare: (pedido: Pedido) => void;
  onOpenDeliveries: (orderId: string) => void;
}) {
  const nextStatus = nextOrderStatus(pedido);
  const needsCourier =
    pedido.tipoEntrega === 'entrega' &&
    pedido.status === 'pronto' &&
    !pedido.deliveryAssignment;
  const subtotal = calculateOrderSubtotal(pedido);
  const deliveryFee = calculateOrderDeliveryFee(pedido);
  const total = financialOrderTotal(pedido);

  return (
    <AdminModal
      id="order-modal-title"
      eyebrow="Detalhes do pedido"
      title={`Pedido #${pedido._id?.slice(-6) || '-'}`}
      description="Confira os itens, a entrega e o pagamento."
      icon={<LuClipboardList />}
      onClose={onClose}
      size="wide"
      footer={
        <div className="flex flex-wrap w-full items-center justify-end gap-2.5">
          <AdminButton
            variant="secondary"
            className="flex-1 sm:flex-initial"
            onClick={() => window.open(`/admin/print/${pedido._id}`, '_blank', 'noopener,noreferrer')}
          >
            <LuPrinter className="h-4 w-4" aria-hidden="true" />
            Imprimir
          </AdminButton>

          {needsCourier ? (
            <AdminButton
              variant="primary"
              className="flex-1 sm:flex-initial"
              onClick={() => {
                onClose();
                onOpenDeliveries(pedido._id);
              }}
            >
              <LuBike className="h-4 w-4" aria-hidden="true" />
              Atribuir entregador
            </AdminButton>
          ) : (
            nextStatus && (
              <AdminButton
                variant="primary"
                className="flex-1 sm:flex-initial"
                disabled={!!updatingStatus}
                loading={updatingStatus === pedido._id}
                onClick={() => onAdvance(pedido, nextStatus)}
              >
                {nextOrderAction(pedido)}
              </AdminButton>
            )
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Summary strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0B0B0E] px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono font-bold text-white">#{pedido._id?.slice(-6) || '-'}</span>
            <span className="text-zinc-400">{formatOrderDateTime(pedido.data)}</span>
            <ChannelBadge channel={pedido.tipoEntrega} mesa={pedido.mesa} />
          </div>
          <OrderStatusBadge status={pedido.status} />
        </div>

        {pedido.tipoEntrega === 'local' && pedido.status === 'pronto' && (
          <p className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
            Finalize o pagamento e feche esta conta na seção Mesas.
          </p>
        )}

        {pedido.observacoes && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
            <strong className="block text-[11px] uppercase tracking-wider text-amber-300 mb-1">
              Observações do pedido
            </strong>
            <p>{pedido.observacoes}</p>
          </div>
        )}

        {/* Cliente + Entrega */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-1.5">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400 mb-2">
              Cliente
            </h3>
            <p className="text-zinc-100 font-semibold">{pedido.cliente?.nome || '-'}</p>
            <p className="text-zinc-400 text-xs">{pedido.cliente?.telefone || 'Telefone não informado'}</p>
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-1 text-xs text-zinc-300">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400 mb-2">
              Entrega
            </h3>
            {pedido.tipoEntrega === 'local' ? (
              <p className="text-sm font-medium text-white">Mesa: {pedido.mesa || '-'}</p>
            ) : pedido.tipoEntrega === 'retirada' ? (
              <p className="text-sm font-medium text-white">Retirada no balcão</p>
            ) : (
              <>
                <p className="text-sm font-medium text-white break-words">
                  {pedido.endereco?.address?.street || '-'}, {pedido.endereco?.address?.number || '-'}
                </p>
                {pedido.endereco?.address?.complement && (
                  <p>Compl.: {pedido.endereco.address.complement}</p>
                )}
                <p>Bairro: {pedido.endereco?.address?.neighborhood || '-'}</p>
                {pedido.endereco?.address?.referencePoint && (
                  <p className="break-words">Ref.: {pedido.endereco.address.referencePoint}</p>
                )}
                {pedido.deliveryAssignment && (
                  <p className="pt-1.5 text-violet-300 font-medium">
                    Entregador: {pedido.deliveryAssignment.name}
                  </p>
                )}
              </>
            )}
          </section>
        </div>

        {/* Itens */}
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400 mb-3">
            Itens do pedido
          </h3>
          <ul className="divide-y divide-white/[0.06] text-sm">
            {pedido.itens.map((item, idx) => (
              <li key={idx} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-medium text-zinc-100 break-words">
                    {item.quantidade}× {item.nome}
                    {item.size ? <span className="text-zinc-400"> ({item.size})</span> : null}
                  </p>
                  {item.flavors && item.flavors.length > 0 && (
                    <p className="text-xs text-zinc-400">Sabores: {item.flavors.join(' / ')}</p>
                  )}
                  {item.border && <p className="text-xs text-zinc-400">Borda: {item.border}</p>}
                  {item.extras && item.extras.length > 0 && (
                    <p className="text-xs text-zinc-400">Extras: {item.extras.join(', ')}</p>
                  )}
                  {item.observacao && (
                    <p className="text-xs text-amber-300">Obs.: {item.observacao}</p>
                  )}
                </div>
                <span className="font-semibold text-zinc-200 tabular-nums shrink-0">
                  {formatCurrency(item.preco * item.quantidade)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Pagamento e Totais */}
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-2 text-sm">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400 mb-2">
            Pagamento e totais
          </h3>

          <div className="flex justify-between">
            <span className="text-zinc-400">Forma de pagamento</span>
            <span className="font-medium text-white uppercase">{pedido.formaPagamento || 'Não informado'}</span>
          </div>

          {pedido.formaPagamento === 'dinheiro' && (
            <div className="flex justify-between">
              <span className="text-zinc-400">Troco para</span>
              <span className="text-zinc-100">R$ {pedido.troco || '-'}</span>
            </div>
          )}

          {pedido.formaPagamento?.toLowerCase() === 'pix' && (
            <div className="mt-2 pt-2.5 border-t border-white/[0.07] space-y-1.5">
              <p className="text-xs text-zinc-400">Comprovante de pagamento</p>
              {pedido.comprovante ? (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <LuCircleCheck className="h-4 w-4" aria-hidden="true" />
                    Comprovante recebido
                  </p>
                  <a
                    href={pedido.comprovante.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-sky-200 underline"
                  >
                    Abrir comprovante
                    <LuExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <p className="text-[11px] text-zinc-400">
                    Enviado em {new Date(pedido.comprovante.uploadedAt).toLocaleString('pt-BR')}
                  </p>
                </div>
              ) : (
                <p className="inline-flex items-center gap-1.5 text-xs text-amber-300">
                  <LuClock className="h-3.5 w-3.5" aria-hidden="true" />
                  Aguardando comprovante do cliente
                </p>
              )}
            </div>
          )}

          <div className="pt-2.5 mt-2 border-t border-white/[0.07] space-y-1.5">
            <div className="flex justify-between text-zinc-300">
              <span className="text-zinc-400">Subtotal dos itens</span>
              <span className="tabular-nums">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-zinc-300">
              <span className="text-zinc-400">Taxa de entrega</span>
              {pedido.tipoEntrega === 'entrega' ? (
                <span className="tabular-nums">{formatCurrency(deliveryFee)}</span>
              ) : pedido.tipoEntrega === 'retirada' ? (
                <span className="text-xs font-medium text-emerald-400">Grátis (retirada)</span>
              ) : (
                <span className="text-xs font-medium text-emerald-400">Consumo no local</span>
              )}
            </div>
            <div className="flex justify-between pt-2 border-t border-white/[0.08] font-display text-lg font-bold text-white">
              <span>Total</span>
              <span className="text-red-400 tabular-nums">{formatCurrency(total)}</span>
            </div>
          </div>
        </section>

        {/* Gerenciamento do pedido */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#0E0E12] p-4">
          <p className="text-xs font-medium text-zinc-400">Ações administrativas</p>
          <div className="flex flex-wrap items-center gap-2">
            <AdminButton size="sm" variant="secondary" onClick={() => onShare(pedido)}>
              <LuShare2 className="h-3.5 w-3.5" aria-hidden="true" />
              Compartilhar
            </AdminButton>
            {isActiveOrder(pedido) && (
              <AdminButton
                size="sm"
                variant="danger"
                disabled={!!updatingStatus}
                onClick={() => onCancel(pedido)}
              >
                Cancelar pedido
              </AdminButton>
            )}
            <AdminButton
              size="sm"
              variant="ghost"
              className="text-rose-400 hover:bg-rose-500/12 hover:text-rose-300"
              disabled={!!updatingStatus}
              onClick={() => onRemove(pedido._id)}
            >
              <LuTrash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remover
            </AdminButton>
          </div>
        </div>
      </div>
    </AdminModal>
  );
}
