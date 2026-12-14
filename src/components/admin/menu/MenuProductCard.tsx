'use client';

import React from 'react';
import Image from 'next/image';
import { LuImage, LuPencil, LuSparkles, LuTrash2 } from 'react-icons/lu';
import type { MenuItem } from '@/types/menu';
import { formatCurrency } from '@/utils/formatCurrency';
import { AdminButton, AdminSwitch, Badge, cn } from '../ui';

export const MenuProductCard = React.memo(function MenuProductCard({
  item,
  categoryLabel,
  toggling,
  deleting,
  onToggleAvailability,
  onEdit,
  onDelete,
}: {
  item: MenuItem;
  categoryLabel?: string;
  toggling: boolean;
  deleting: boolean;
  onToggleAvailability: (item: MenuItem, next: boolean) => void;
  onEdit: (item: MenuItem) => void;
  onDelete: (id: string, name: string) => void;
}) {
  const isAvailable = item.isAvailable ?? true;

  return (
    <article
      className={cn(
        'group flex flex-col overflow-hidden rounded-2xl border bg-[#141418] transition-all',
        isAvailable
          ? 'border-white/[0.08] hover:border-white/[0.16]'
          : 'border-white/[0.05] opacity-75'
      )}
    >
      {/* Media */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0C0C0F] border-b border-white/[0.06]">
        {item.image ? (
          <Image
            src={item.image}
            alt={`Imagem do item ${item.name}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
            className={cn(
              'object-cover transition-transform duration-300 group-hover:scale-[1.03]',
              !isAvailable && 'grayscale-[60%]'
            )}
            unoptimized={item.image.startsWith('http')}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-zinc-600">
            <LuImage className="h-7 w-7" aria-hidden="true" />
            <span className="text-[11px]">Sem imagem</span>
          </div>
        )}

        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          <Badge
            tone={isAvailable ? 'emerald' : 'neutral'}
            dot
            className="bg-black/75 backdrop-blur-md"
          >
            {isAvailable ? 'Ativo' : 'Inativo'}
          </Badge>
          {item.destaque && (
            <Badge tone="amber" className="bg-black/75 backdrop-blur-md">
              <LuSparkles className="h-3 w-3" aria-hidden="true" />
              Destaque
            </Badge>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col justify-between p-4 gap-3">
        <div className="space-y-1">
          {categoryLabel && (
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
              {categoryLabel}
            </p>
          )}
          <h3 className="font-display text-sm sm:text-[15px] font-bold text-zinc-100 leading-snug break-words">
            {item.name}
          </h3>
          {item.description && (
            <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">{item.description}</p>
          )}
        </div>

        <p className="font-display text-base font-bold text-red-400 tabular-nums">
          {formatCurrency(item.price)}
        </p>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] bg-[#101014] px-3.5 py-2.5">
        <AdminSwitch
          checked={isAvailable}
          disabled={toggling}
          onChange={(checked) => onToggleAvailability(item, checked)}
          label={toggling ? 'Salvando…' : isAvailable ? 'Disponível' : 'Indisponível'}
          ariaLabel={
            isAvailable
              ? `Desativar disponibilidade de ${item.name}`
              : `Ativar disponibilidade de ${item.name}`
          }
        />

        <div className="flex items-center gap-1.5 shrink-0">
          <AdminButton
            variant="secondary"
            size="icon"
            onClick={() => onEdit(item)}
            aria-label={`Editar item ${item.name}`}
            title={`Editar ${item.name}`}
          >
            <LuPencil className="h-4 w-4" aria-hidden="true" />
          </AdminButton>
          <AdminButton
            variant="ghost"
            size="icon"
            className="text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300"
            onClick={() => item._id && onDelete(item._id, item.name)}
            disabled={deleting}
            aria-label={deleting ? `Excluindo ${item.name}` : `Excluir item ${item.name}`}
            title={`Excluir ${item.name}`}
          >
            {deleting ? (
              <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
            ) : (
              <LuTrash2 className="h-4 w-4" aria-hidden="true" />
            )}
          </AdminButton>
        </div>
      </div>
    </article>
  );
});
