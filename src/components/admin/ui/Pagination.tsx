'use client';

import React from 'react';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { AdminButton } from './Button';

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = 'itens',
}: {
  /** 1-based page index */
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}) {
  if (totalItems === 0) return null;
  const safePage = Math.max(1, Math.min(page, Math.max(1, totalPages)));
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  return (
    <nav
      aria-label="Paginação"
      className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.07] px-4 py-3.5 text-xs text-zinc-400"
    >
      <p className="tabular-nums">
        Exibindo <strong className="text-zinc-200">{start}–{end}</strong> de{' '}
        <strong className="text-zinc-200">{totalItems}</strong> {itemLabel}
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          <AdminButton
            size="sm"
            variant="secondary"
            aria-label="Página anterior"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            <LuChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden xs:inline">Anterior</span>
          </AdminButton>
          <span role="status" className="px-2 font-medium text-zinc-300 tabular-nums">
            {safePage} / {totalPages}
          </span>
          <AdminButton
            size="sm"
            variant="secondary"
            aria-label="Próxima página"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            <span className="hidden xs:inline">Próxima</span>
            <LuChevronRight className="h-4 w-4" aria-hidden="true" />
          </AdminButton>
        </div>
      )}
    </nav>
  );
}
