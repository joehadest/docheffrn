'use client';

import React from 'react';
import {
  LuCircleCheck,
  LuClock,
  LuExternalLink,
  LuPrinter,
  LuWallet,
} from 'react-icons/lu';
import type { Pedido } from '@/types/cart';
import { financialOrderTotal, FINANCE_TIME_ZONE } from '@/utils/financePeriod';
import { formatCurrency } from '@/utils/formatCurrency';
import { AdminButton, AdminModal, ChannelBadge, OrderStatusBadge } from '../ui';

const calcularSubtotal = (pedido: Pedido) =>
  pedido.itens.reduce((acc, item) => acc + item.preco * item.quantidade, 0);

const calcularTaxaEntrega = (pedido: Pedido) =>
  pedido.tipoEntrega === 'entrega' ? (pedido.endereco?.deliveryFee ?? 0) : 0;

const formatDate = (dateString: string) =>
  new Date(dateString).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: FINANCE_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
  });

export function FinanceOrderDetailModal({
  pedido,
  finalizing,
  disabled,
  onClose,
  onFinalize,
}: {
  pedido: Pedido;
  finalizing: boolean;
  disabled: boolean;
  onClose: () => void;
  onFinalize: (id: string) => void;
}) {
  const canFinalize = pedido.status !== 'entregue' && pedido.status !== 'cancelado';

  return (
    <AdminModal
      id="finance-order-title"
      eyebrow="Financeiro · Detalhes"
      title={`Pedido #${pedido._id?.slice(-6) || '-'}`}
      description="Confira os itens, a entrega e os valores do pedido."
      icon={<LuWallet />}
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
          {canFinalize && (
            <AdminButton
              variant="primary"
              className="flex-1 sm:flex-initial"
              loading={finalizing}
              disabled={disabled}
              onClick={() => onFinalize(pedido._id)}
            >
              Finalizar pedido
            </AdminButton>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0B0B0E] px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono font-bold text-white">#{pedido._id?.slice(-6) || '-'}</span>
            <span className="text-zinc-400">{formatDate(pedido.data)}</span>
            <ChannelBadge channel={pedido.tipoEntrega} mesa={pedido.mesa} />
          </div>
          <OrderStatusBadge status={pedido.status} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-1">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400 mb-2">
              Cliente
            </h3>
            <p className="font-semibold text-zinc-100">{pedido.cliente?.nome || '-'}</p>
            <p className="text-xs text-zinc-400">{pedido.cliente?.telefone || '-'}</p>
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-1 text-xs text-zinc-300">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400 mb-2">
              Entrega
            </h3>
            {pedido.tipoEntrega === 'local' ? (
              <p className="text-sm font-medium text-white">Mesa: {pedido.mesa || '-'}</p>
            ) : pedido.tipoEntrega === 'retirada' ? (
              <p className="text-sm font-medium text-white">Retirada no local</p>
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
                  <p>Ref.: {pedido.endereco.address.referencePoint}</p>
                )}
              </>
            )}
          </section>
        </div>

        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400 mb-3">
            Itens
          </h3>
          <ul className="divide-y divide-white/[0.06] text-sm">
            {pedido.itens.map((item, idx) => (
              <li key={idx} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-medium text-zinc-100 break-words">
                    {item.quantidade}× {item.nome}
                    {item.size ? <span className="text-zinc-400"> ({item.size})</span> : null}
                  </p>
                  {item.border && <p className="text-xs text-zinc-400">Borda: {item.border}</p>}
                  {item.extras && item.extras.length > 0 && (
                    <p className="text-xs text-zinc-400">Extras: {item.extras.join(', ')}</p>
                  )}
                  {item.observacao && <p className="text-xs text-amber-300">Obs.: {item.observacao}</p>}
                </div>
                <span className="font-semibold text-zinc-200 tabular-nums shrink-0">
                  {formatCurrency(item.preco * item.quantidade)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-2 text-sm">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400 mb-2">
            Pagamento e totais
          </h3>
          <div className="flex justify-between">
            <span className="text-zinc-400">Forma</span>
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
                    Ver comprovante
                    <LuExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <p className="text-[11px] text-zinc-400">
                    Enviado em {new Date(pedido.comprovante.uploadedAt).toLocaleString('pt-BR')}
                  </p>
                </div>
              ) : (
                <p className="inline-flex items-center gap-1.5 text-xs text-amber-300">
                  <LuClock className="h-3.5 w-3.5" aria-hidden="true" />
                  Aguardando comprovante
                </p>
              )}
            </div>
          )}

          <div className="pt-2.5 mt-2 border-t border-white/[0.07] space-y-1.5">
            <div className="flex justify-between text-zinc-300">
              <span className="text-zinc-400">Subtotal dos itens</span>
              <span className="tabular-nums">{formatCurrency(calcularSubtotal(pedido))}</span>
            </div>
            <div className="flex justify-between text-zinc-300">
              <span className="text-zinc-400">Taxa de entrega</span>
              {pedido.tipoEntrega === 'entrega' ? (
                <span className="tabular-nums">{formatCurrency(calcularTaxaEntrega(pedido))}</span>
              ) : pedido.tipoEntrega === 'local' ? (
                <span className="text-xs font-medium text-emerald-400">Consumo no local</span>
              ) : (
                <span className="text-xs font-medium text-emerald-400">Grátis (retirada)</span>
              )}
            </div>
            <div className="flex justify-between pt-2 border-t border-white/[0.08] font-display text-lg font-bold text-white">
              <span>Total</span>
              <span className="text-red-400 tabular-nums">
                {formatCurrency(financialOrderTotal(pedido))}
              </span>
            </div>
          </div>
        </section>
      </div>
    </AdminModal>
  );
}
