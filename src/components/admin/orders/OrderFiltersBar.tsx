'use client';

import React from 'react';
import { LuColumns3, LuList, LuX } from 'react-icons/lu';
import { ORDER_STATUSES } from '../orderOperations';
import { STATUS_DISPLAY_TEXT } from './shareOrder';
import { AdminButton, AdminSelect, FieldLabel, SearchInput, Surface, cn } from '../ui';

export type OrderDateFilter = 'active' | 'today' | 'all';

export function OrderFiltersBar({
  dateFilter,
  view,
  searchFilter,
  channelFilter,
  statusFilter,
  hasFilters,
  onChangeDateFilter,
  onChangeView,
  onChangeSearch,
  onChangeChannel,
  onChangeStatus,
  onClearFilters,
}: {
  dateFilter: OrderDateFilter;
  view: 'list' | 'board';
  searchFilter: string;
  channelFilter: string;
  statusFilter: string;
  hasFilters: boolean;
  onChangeDateFilter: (period: OrderDateFilter) => void;
  onChangeView: (view: 'list' | 'board') => void;
  onChangeSearch: (value: string) => void;
  onChangeChannel: (value: string) => void;
  onChangeStatus: (value: string) => void;
  onClearFilters: () => void;
}) {
  return (
    <Surface className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Period segmented control */}
        <div
          role="group"
          aria-label="Período dos pedidos"
          className="inline-flex rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-1 w-full sm:w-auto"
        >
          {(
            [
              { id: 'active', label: 'Em andamento' },
              { id: 'today', label: 'Hoje' },
              { id: 'all', label: 'Histórico' },
            ] as const
          ).map((period) => (
            <button
              key={period.id}
              type="button"
              aria-pressed={dateFilter === period.id}
              onClick={() => onChangeDateFilter(period.id)}
              className={cn(
                'flex-1 sm:flex-initial min-h-9 rounded-lg px-3.5 text-xs font-semibold transition-all cursor-pointer',
                dateFilter === period.id
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-100'
              )}
            >
              {period.label}
            </button>
          ))}
        </div>

        {/* View switcher */}
        <div
          role="group"
          aria-label="Visualização dos pedidos"
          className="inline-flex rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-1 w-full sm:w-auto"
        >
          <button
            type="button"
            aria-pressed={view === 'list'}
            onClick={() => onChangeView('list')}
            className={cn(
              'flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-9 rounded-lg px-3.5 text-xs font-semibold transition-all cursor-pointer',
              view === 'list' ? 'bg-white/[0.1] text-white' : 'text-zinc-400 hover:text-zinc-100'
            )}
          >
            <LuList className="h-3.5 w-3.5" aria-hidden="true" />
            Lista
          </button>
          <button
            type="button"
            aria-pressed={view === 'board'}
            onClick={() => onChangeView('board')}
            className={cn(
              'flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-9 rounded-lg px-3.5 text-xs font-semibold transition-all cursor-pointer',
              view === 'board' ? 'bg-white/[0.1] text-white' : 'text-zinc-400 hover:text-zinc-100'
            )}
          >
            <LuColumns3 className="h-3.5 w-3.5" aria-hidden="true" />
            Quadro
          </button>
        </div>
      </div>

      {/* Filters */}
      <fieldset className="grid grid-cols-1 md:grid-cols-12 gap-3" aria-label="Filtros de pedidos">
        <div className="md:col-span-6">
          <FieldLabel htmlFor="order-search">Buscar pedido</FieldLabel>
          <SearchInput
            id="order-search"
            value={searchFilter}
            onChange={onChangeSearch}
            placeholder="Nome, telefone, número ou mesa"
          />
        </div>
        <div className="md:col-span-3">
          <FieldLabel htmlFor="order-channel">Canal</FieldLabel>
          <AdminSelect
            id="order-channel"
            value={channelFilter}
            onChange={(e) => onChangeChannel(e.target.value)}
          >
            <option value="">Todos os canais</option>
            <option value="entrega">Delivery</option>
            <option value="retirada">Retirada</option>
            <option value="local">Mesas</option>
          </AdminSelect>
        </div>
        <div className="md:col-span-3">
          <FieldLabel htmlFor="order-status">Status</FieldLabel>
          <AdminSelect
            id="order-status"
            value={statusFilter}
            onChange={(e) => onChangeStatus(e.target.value)}
          >
            <option value="">Todos os status</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_DISPLAY_TEXT[status]}
              </option>
            ))}
          </AdminSelect>
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-xs text-zinc-500">
        <p>
          {dateFilter === 'active'
            ? 'Inclui pedidos em aberto de dias anteriores.'
            : dateFilter === 'today'
            ? 'Pedidos de hoje, no horário de Brasília.'
            : 'Todos os pedidos, inclusive concluídos e cancelados.'}
        </p>
        {hasFilters && (
          <AdminButton size="sm" variant="ghost" onClick={onClearFilters} className="text-zinc-300">
            <LuX className="h-3.5 w-3.5" aria-hidden="true" />
            Limpar filtros
          </AdminButton>
        )}
      </div>
    </Surface>
  );
}
