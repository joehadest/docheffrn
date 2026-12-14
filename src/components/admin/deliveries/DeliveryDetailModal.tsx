'use client';

import React from 'react';
import { LuBike, LuPhone } from 'react-icons/lu';
import type { Pedido } from '@/types/cart';
import type { Courier } from '@/types/delivery';
import { financialOrderTotal } from '@/utils/financePeriod';
import { ORDER_STATUS_LABELS } from '../orderOperations';
import { AdminButton, AdminModal, AdminSelect, FieldLabel } from '../ui';

const money = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const dateTime = (value: string) =>
  new Date(value).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

const paymentLabels: Record<string, string> = {
  dinheiro: 'Dinheiro',
  cartao: 'Cartão',
  pix: 'Pix',
};

export function formatDeliveryAddress(order: Pedido) {
  const address = order.endereco?.address;
  if (!address) return 'Endereço não informado';
  return (
    [
      address.street && `${address.street}${address.number ? `, ${address.number}` : ''}`,
      address.neighborhood,
      address.complement,
    ]
      .filter(Boolean)
      .join(' · ') || 'Endereço não informado'
  );
}

export function DeliveryDetailModal({
  order,
  activeCouriers,
  couriersLoading,
  couriersError,
  assignment,
  assignmentChanged,
  pending,
  actionError,
  onChangeAssignment,
  onSaveAssignment,
  onClose,
}: {
  order: Pedido;
  activeCouriers: Courier[];
  couriersLoading: boolean;
  couriersError: string;
  assignment: string;
  assignmentChanged: boolean;
  pending: boolean;
  actionError: string;
  onChangeAssignment: (courierId: string) => void;
  onSaveAssignment: () => void;
  onClose: () => void;
}) {
  const canAssign = order.status === 'pronto' || order.status === 'em_entrega';
  const assignedIsInactive =
    order.deliveryAssignment &&
    !activeCouriers.some((courier) => courier._id === order.deliveryAssignment?.courierId);

  return (
    <AdminModal
      id="delivery-details-title"
      eyebrow="Expedição"
      title={`Entrega #${order._id.slice(-6).toUpperCase()}`}
      description={`${ORDER_STATUS_LABELS[order.status]} · Pedido de ${dateTime(order.data)}`}
      icon={<LuBike />}
      onClose={onClose}
      busy={pending}
      size="wide"
      footer={
        <div className="flex flex-col w-full gap-2.5">
          {actionError && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/35 bg-red-500/12 px-3 py-2 text-xs text-red-200"
            >
              {actionError}
            </p>
          )}
          <div className="flex w-full sm:w-auto sm:ml-auto items-center justify-end gap-2.5">
            <AdminButton
              variant="secondary"
              className="flex-1 sm:flex-initial"
              disabled={pending}
              onClick={onClose}
            >
              Fechar
            </AdminButton>
            {canAssign && (
              <AdminButton
                variant="primary"
                className="flex-1 sm:flex-initial"
                loading={pending}
                disabled={!assignmentChanged || couriersLoading || Boolean(couriersError)}
                onClick={onSaveAssignment}
              >
                Salvar entregador
              </AdminButton>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400">
              Cliente e endereço
            </h3>
            <p className="font-semibold text-white">
              {order.cliente?.nome || 'Cliente não informado'}
            </p>
            {order.cliente?.telefone && (
              <a
                href={`tel:${order.cliente.telefone.replace(/[^\d+]/g, '')}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-sky-200"
              >
                <LuPhone className="h-3.5 w-3.5" aria-hidden="true" />
                {order.cliente.telefone}
              </a>
            )}
            <p className="text-xs text-zinc-300 leading-relaxed">{formatDeliveryAddress(order)}</p>
            {order.endereco?.address.referencePoint && (
              <p className="text-xs text-zinc-400">
                <strong className="text-zinc-200">Referência:</strong>{' '}
                {order.endereco.address.referencePoint}
              </p>
            )}
            {order.observacoes && (
              <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                <strong>Observações:</strong> {order.observacoes}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400">
              Pagamento
            </h3>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-zinc-400">Forma</dt>
                <dd className="font-semibold text-zinc-100">
                  {paymentLabels[order.formaPagamento] || order.formaPagamento || 'Não informado'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-400">Taxa de entrega</dt>
                <dd className="font-medium text-zinc-200 tabular-nums">
                  {money(order.endereco?.deliveryFee || 0)}
                </dd>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/[0.07] text-sm">
                <dt className="font-semibold text-zinc-200">Total do pedido</dt>
                <dd className="font-bold text-red-400 tabular-nums">
                  {money(financialOrderTotal(order))}
                </dd>
              </div>
              {order.troco && (
                <div className="flex justify-between">
                  <dt className="text-zinc-400">Troco solicitado</dt>
                  <dd className="font-medium text-zinc-100">{order.troco}</dd>
                </div>
              )}
            </dl>
          </section>
        </div>

        {/* Entregador responsável */}
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-2.5">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400">
            Entregador responsável
          </h3>
          {canAssign ? (
            <>
              <div>
                <FieldLabel htmlFor="delivery-courier">Atribuir ou trocar entregador</FieldLabel>
                <AdminSelect
                  id="delivery-courier"
                  value={assignment}
                  onChange={(e) => onChangeAssignment(e.target.value)}
                  disabled={pending || couriersLoading || Boolean(couriersError)}
                >
                  <option value="">Sem entregador</option>
                  {assignedIsInactive && order.deliveryAssignment && (
                    <option value={order.deliveryAssignment.courierId} disabled>
                      {order.deliveryAssignment.name} (inativo)
                    </option>
                  )}
                  {activeCouriers.map((courier) => (
                    <option key={courier._id} value={courier._id}>
                      {courier.name}
                    </option>
                  ))}
                </AdminSelect>
              </div>
              <p className="text-xs text-zinc-400" role={couriersError ? 'alert' : undefined}>
                {couriersLoading
                  ? 'Carregando entregadores…'
                  : couriersError
                  ? couriersError
                  : activeCouriers.length === 0
                  ? 'Cadastre um entregador ativo em “Entregadores” para atribuir este pedido.'
                  : 'A atribuição é salva ao confirmar no botão abaixo.'}
              </p>
            </>
          ) : (
            <p className="text-zinc-200 font-medium">
              {order.deliveryAssignment?.name || 'Sem atribuição registrada'}
            </p>
          )}
          {order.deliveryAssignment?.phone && (
            <a
              href={`tel:${order.deliveryAssignment.phone.replace(/[^\d+]/g, '')}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-sky-200"
            >
              <LuPhone className="h-3.5 w-3.5" aria-hidden="true" />
              {order.deliveryAssignment.phone}
            </a>
          )}
        </section>

        {/* Itens */}
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400 mb-3">
            Itens do pedido
          </h3>
          <ul className="divide-y divide-white/[0.06] text-xs">
            {order.itens.map((item, index) => (
              <li key={index} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <strong className="text-sm font-medium text-zinc-100">
                    {item.quantidade}× {item.nome}
                  </strong>
                  {[item.size, item.border, item.flavors?.join(' / '), item.extras?.join(', ')].filter(Boolean)
                    .length > 0 && (
                    <p className="text-zinc-400">
                      {[item.size, item.border, item.flavors?.join(' / '), item.extras?.join(', ')]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                  {item.observacao && <p className="text-amber-300">Obs.: {item.observacao}</p>}
                </div>
                <span className="font-semibold text-zinc-200 tabular-nums shrink-0">
                  {money(item.preco * item.quantidade)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Histórico */}
        {!!order.statusHistory?.length && (
          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400 mb-3">
              Histórico do pedido
            </h3>
            <ol className="space-y-2.5 border-l border-white/[0.1] pl-4">
              {order.statusHistory.map((event, index) => (
                <li key={`${event.at}-${index}`} className="relative text-xs">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-[#131317] bg-red-500"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-zinc-100">{ORDER_STATUS_LABELS[event.status]}</strong>
                    <time dateTime={event.at} className="text-zinc-500 tabular-nums">
                      {dateTime(event.at)}
                    </time>
                  </div>
                  {event.note && <p className="mt-0.5 text-zinc-400">{event.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </AdminModal>
  );
}
