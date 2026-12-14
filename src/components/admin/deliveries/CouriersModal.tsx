'use client';

import React, { type FormEvent } from 'react';
import { LuPlus, LuUsers } from 'react-icons/lu';
import type { Pedido } from '@/types/cart';
import type { Courier, CourierInput } from '@/types/delivery';
import {
  AdminButton,
  AdminInput,
  AdminModal,
  Badge,
  EmptyState,
  FieldLabel,
} from '../ui';

export function CouriersModal({
  couriers,
  inTransitOrders,
  couriersLoading,
  couriersError,
  courierFormOpen,
  editingCourierId,
  courierDraft,
  savingCourier,
  courierFormError,
  courierSuccess,
  onStartEdit,
  onCancelForm,
  onChangeDraft,
  onSubmitForm,
  onRetryLoad,
  onClose,
}: {
  couriers: Courier[];
  inTransitOrders: Pedido[];
  couriersLoading: boolean;
  couriersError: string;
  courierFormOpen: boolean;
  editingCourierId: string | null;
  courierDraft: CourierInput;
  savingCourier: boolean;
  courierFormError: string;
  courierSuccess: string;
  onStartEdit: (courier?: Courier) => void;
  onCancelForm: () => void;
  onChangeDraft: (updater: (current: CourierInput) => CourierInput) => void;
  onSubmitForm: (event: FormEvent) => void;
  onRetryLoad: () => void;
  onClose: () => void;
}) {
  const activeCount = couriers.filter((c) => c.active).length;

  return (
    <AdminModal
      id="delivery-couriers-title"
      eyebrow="Equipe"
      title="Entregadores"
      description="Cadastre sua equipe e gerencie quem pode receber novas entregas."
      icon={<LuUsers />}
      onClose={onClose}
      busy={savingCourier}
      size="wide"
      footer={
        <AdminButton variant="secondary" disabled={savingCourier} onClick={onClose}>
          Concluir
        </AdminButton>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-zinc-400">
            <strong className="text-white">{activeCount}</strong> ativos ·{' '}
            <strong className="text-zinc-200">{couriers.length}</strong> cadastrados
          </p>
          <AdminButton
            variant="primary"
            size="sm"
            disabled={savingCourier}
            onClick={() => onStartEdit()}
          >
            <LuPlus className="h-4 w-4" aria-hidden="true" />
            Novo entregador
          </AdminButton>
        </div>

        {courierSuccess && (
          <p
            role="status"
            className="rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3.5 py-2.5 text-xs text-emerald-200"
          >
            {courierSuccess}
          </p>
        )}

        {courierFormOpen && (
          <form
            onSubmit={onSubmitForm}
            className="rounded-2xl border border-white/[0.1] bg-[#0D0D11] p-4 space-y-4"
          >
            <h3 className="font-display text-sm font-bold text-white">
              {editingCourierId ? 'Editar entregador' : 'Novo entregador'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="courier-name" required>
                  Nome do entregador
                </FieldLabel>
                <AdminInput
                  id="courier-name"
                  name="courier-name"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={80}
                  value={courierDraft.name}
                  onChange={(e) => onChangeDraft((curr) => ({ ...curr, name: e.target.value }))}
                  disabled={savingCourier}
                />
              </div>
              <div>
                <FieldLabel htmlFor="courier-phone" required>
                  Telefone com DDD
                </FieldLabel>
                <AdminInput
                  id="courier-phone"
                  name="courier-phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  maxLength={32}
                  placeholder="(84) 99999-9999"
                  value={courierDraft.phone}
                  onChange={(e) => onChangeDraft((curr) => ({ ...curr, phone: e.target.value }))}
                  disabled={savingCourier}
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={courierDraft.active}
                onChange={(e) => onChangeDraft((curr) => ({ ...curr, active: e.target.checked }))}
                disabled={savingCourier}
                className="form-checkbox mt-0.5 shrink-0"
              />
              <span className="text-xs text-zinc-200">
                Ativo para receber novas entregas
                <span className="block text-zinc-500 mt-0.5">
                  Desativar preserva o cadastro e as atribuições dos pedidos anteriores.
                </span>
              </span>
            </label>

            {courierFormError && (
              <p
                role="alert"
                className="rounded-xl border border-red-500/35 bg-red-500/12 px-3 py-2 text-xs text-red-200"
              >
                {courierFormError}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <AdminButton
                variant="secondary"
                size="sm"
                disabled={savingCourier}
                onClick={onCancelForm}
              >
                Cancelar edição
              </AdminButton>
              <AdminButton type="submit" variant="primary" size="sm" loading={savingCourier}>
                Salvar entregador
              </AdminButton>
            </div>
          </form>
        )}

        {couriersError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/35 bg-red-500/12 px-3.5 py-2.5 text-xs text-red-200"
          >
            <span>{couriersError}</span>
            <AdminButton size="sm" variant="secondary" onClick={onRetryLoad}>
              Tentar novamente
            </AdminButton>
          </div>
        )}

        {couriersLoading ? (
          <p role="status" className="py-6 text-center text-xs text-zinc-400">
            Carregando entregadores…
          </p>
        ) : couriers.length === 0 ? (
          <EmptyState
            icon={<LuUsers />}
            title="Nenhum entregador cadastrado"
            description="Use “Novo entregador” acima para cadastrar sua equipe."
          />
        ) : (
          <ul className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.08] bg-[#101014]">
            {couriers.map((courier) => {
              const assignedCount = inTransitOrders.filter(
                (order) => order.deliveryAssignment?.courierId === courier._id
              ).length;
              return (
                <li
                  key={courier._id}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.05] font-display text-sm font-bold text-white"
                    >
                      {courier.name.slice(0, 1).toLocaleUpperCase('pt-BR')}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-100 truncate">{courier.name}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 mt-0.5">
                        <a href={`tel:${courier.phone}`} className="hover:text-sky-300">
                          {courier.phone}
                        </a>
                        <span className="text-zinc-600">·</span>
                        <span>
                          {assignedCount}{' '}
                          {assignedCount === 1 ? 'pedido em entrega' : 'pedidos em entrega'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <Badge tone={courier.active ? 'emerald' : 'neutral'} dot>
                      {courier.active ? 'Ativo' : 'Inativo'}
                    </Badge>
                    <AdminButton
                      variant="secondary"
                      size="sm"
                      disabled={savingCourier}
                      aria-label={`Editar entregador ${courier.name}`}
                      onClick={() => onStartEdit(courier)}
                    >
                      Editar
                    </AdminButton>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </AdminModal>
  );
}
