'use client';

import React, { useMemo } from 'react';
import type { MenuItem } from '@/types/menu';
import { formatCurrency } from '@/utils/formatCurrency';
import { SearchInput, cn } from '../ui';

export type MesaCategoria = {
  value: string;
  label: string;
  icon?: string;
  order?: number;
  allowHalfAndHalf?: boolean;
};

const CatalogItemButton = React.memo(function CatalogItemButton({
  item,
  onSelect,
}: {
  item: MenuItem;
  onSelect: (item: MenuItem) => void;
}) {
  const unavailable = item.isAvailable === false;
  return (
    <button
      type="button"
      disabled={unavailable}
      onClick={() => onSelect(item)}
      className={cn(
        'flex flex-col justify-between gap-2 rounded-xl border p-3.5 text-left transition-all min-h-[76px] cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/80',
        unavailable
          ? 'border-white/[0.05] bg-[#101014] opacity-45 cursor-not-allowed'
          : 'border-white/[0.08] bg-[#141418] hover:border-red-500/40 hover:bg-[#1A1A20] active:scale-[0.985]'
      )}
    >
      <strong className="text-sm font-semibold text-zinc-100 leading-snug line-clamp-2">
        {item.name}
      </strong>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-red-400 tabular-nums">
          {formatCurrency(item.price)}
        </span>
        {unavailable && (
          <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Indisponível
          </span>
        )}
      </div>
    </button>
  );
});

export function MesaCatalogGrid({
  menuItems,
  categorias,
  busca,
  onChangeBusca,
  onSelectItem,
}: {
  menuItems: MenuItem[];
  categorias: MesaCategoria[];
  busca: string;
  onChangeBusca: (value: string) => void;
  onSelectItem: (item: MenuItem) => void;
}) {
  const itensFiltrados = useMemo(() => {
    if (!busca.trim()) return menuItems;
    const q = busca.trim().toLowerCase();
    return menuItems.filter((i) => i.name.toLowerCase().includes(q));
  }, [menuItems, busca]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-white">Adicionar itens à mesa</h3>
          <p className="text-xs text-zinc-400">Toque em um produto para configurar tamanho, bordas ou observações.</p>
        </div>
      </div>

      <SearchInput
        value={busca}
        onChange={onChangeBusca}
        ariaLabel="Buscar item para a mesa"
        placeholder="Buscar item por nome…"
      />

      {busca.trim() ? (
        itensFiltrados.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/[0.08] py-10 text-center text-sm text-zinc-500">
            Nenhum item encontrado para &ldquo;{busca}&rdquo;.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {itensFiltrados.map((item) => (
              <CatalogItemButton key={item._id} item={item} onSelect={onSelectItem} />
            ))}
          </div>
        )
      ) : (
        <div className="space-y-6">
          {categorias.map((categoria) => {
            const itensDaCategoria = menuItems.filter((i) => i.category === categoria.value);
            if (itensDaCategoria.length === 0) return null;
            return (
              <section key={categoria.value} className="space-y-2.5">
                <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-zinc-400">
                  {categoria.icon && <span aria-hidden="true">{categoria.icon}</span>}
                  <span>{categoria.label}</span>
                  <span className="text-zinc-600 font-mono">({itensDaCategoria.length})</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {itensDaCategoria.map((item) => (
                    <CatalogItemButton key={item._id} item={item} onSelect={onSelectItem} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
