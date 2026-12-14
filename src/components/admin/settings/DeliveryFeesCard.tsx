'use client';

import React, { useState } from 'react';
import { LuBike, LuPlus, LuTrash2 } from 'react-icons/lu';
import { formatCurrency } from '@/utils/formatCurrency';
import { AdminButton, AdminInput, SectionHeader, Surface } from '../ui';

export interface DeliveryFeeItem {
  neighborhood: string;
  fee: number;
}

export function DeliveryFeesCard({
  deliveryFees,
  onAdd,
  onRemove,
}: {
  deliveryFees: DeliveryFeeItem[];
  onAdd: (neighborhood: string, fee: number) => void;
  onRemove: (index: number) => void;
}) {
  const [newNeighborhood, setNewNeighborhood] = useState('');
  const [newFee, setNewFee] = useState('');

  const handleAdd = () => {
    const trimmed = newNeighborhood.trim();
    const fee = parseFloat(newFee);
    if (!trimmed || Number.isNaN(fee) || fee < 0) return;
    onAdd(trimmed, fee);
    setNewNeighborhood('');
    setNewFee('');
  };

  return (
    <Surface className="space-y-4">
      <SectionHeader
        title="Taxas de entrega"
        description="Configure os valores de frete cobrados por bairro."
        icon={<LuBike />}
      />

      <div className="max-h-60 overflow-y-auto overscroll-contain space-y-2 pr-0.5">
        {deliveryFees.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/[0.08] py-6 text-center text-xs text-zinc-500">
            Nenhuma taxa cadastrada ainda.
          </p>
        ) : (
          deliveryFees.map((fee, index) => (
            <div
              key={`${fee.neighborhood}-${index}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#0D0D11] px-3.5 py-2"
            >
              <span className="text-sm font-medium text-zinc-100 truncate min-w-0">
                {fee.neighborhood}
              </span>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                  {formatCurrency(fee.fee)}
                </span>
                <AdminButton
                  variant="ghost"
                  size="icon"
                  className="text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300"
                  aria-label={`Remover ${fee.neighborhood}`}
                  onClick={() => onRemove(index)}
                >
                  <LuTrash2 className="h-4 w-4" aria-hidden="true" />
                </AdminButton>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="pt-3 border-t border-white/[0.06] space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_120px] gap-2">
          <AdminInput
            type="text"
            value={newNeighborhood}
            onChange={(e) => setNewNeighborhood(e.target.value)}
            aria-label="Nome do bairro"
            placeholder="Nome do bairro"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
          />
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs text-zinc-500">
              R$
            </span>
            <AdminInput
              type="number"
              value={newFee}
              onChange={(e) => setNewFee(e.target.value)}
              aria-label="Taxa de entrega em reais"
              placeholder="0,00"
              className="pl-9 tabular-nums"
              min="0"
              step="0.01"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAdd();
                }
              }}
            />
          </div>
        </div>
        <AdminButton
          variant="secondary"
          className="w-full"
          disabled={!newNeighborhood.trim() || !newFee}
          onClick={handleAdd}
        >
          <LuPlus className="h-4 w-4" aria-hidden="true" />
          Adicionar taxa
        </AdminButton>
      </div>
    </Surface>
  );
}
