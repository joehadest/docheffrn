'use client';

import React from 'react';
import type { Pedido } from '@/types/cart';
import { cn } from './cn';

export type BadgeTone = 'neutral' | 'ember' | 'amber' | 'sky' | 'emerald' | 'violet' | 'red';

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-white/[0.06] text-zinc-300 border-white/[0.1]',
  ember: 'bg-red-500/15 text-red-300 border-red-500/30',
  amber: 'bg-amber-500/14 text-amber-300 border-amber-500/30',
  sky: 'bg-sky-500/14 text-sky-300 border-sky-500/30',
  emerald: 'bg-emerald-500/14 text-emerald-300 border-emerald-500/30',
  violet: 'bg-violet-500/14 text-violet-300 border-violet-500/30',
  red: 'bg-rose-500/14 text-rose-300 border-rose-500/30',
};

const dotClasses: Record<BadgeTone, string> = {
  neutral: 'bg-zinc-400',
  ember: 'bg-red-400',
  amber: 'bg-amber-400',
  sky: 'bg-sky-400',
  emerald: 'bg-emerald-400',
  violet: 'bg-violet-400',
  red: 'bg-rose-400',
};

export function Badge({
  tone = 'neutral',
  dot = false,
  pulse = false,
  className,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  pulse?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight leading-5 whitespace-nowrap',
        toneClasses[tone],
        className
      )}
    >
      {dot && (
        <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
          {pulse && <span className={cn('absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping', dotClasses[tone])} />}
          <span className={cn('relative inline-flex rounded-full h-1.5 w-1.5', dotClasses[tone])} />
        </span>
      )}
      {children}
    </span>
  );
}

const ORDER_STATUS_META: Record<Pedido['status'], { label: string; tone: BadgeTone; dot?: boolean; pulse?: boolean }> = {
  pendente: { label: 'Novo', tone: 'amber', dot: true, pulse: true },
  preparando: { label: 'Em preparo', tone: 'sky', dot: true },
  pronto: { label: 'Pronto', tone: 'emerald', dot: true },
  em_entrega: { label: 'Em entrega', tone: 'violet', dot: true },
  entregue: { label: 'Concluído', tone: 'emerald' },
  cancelado: { label: 'Cancelado', tone: 'red' },
};

export function OrderStatusBadge({ status, className }: { status: Pedido['status']; className?: string }) {
  const meta = ORDER_STATUS_META[status] || { label: status, tone: 'neutral' as BadgeTone };
  return (
    <Badge tone={meta.tone} dot={meta.dot} pulse={meta.pulse} className={className}>
      {meta.label}
    </Badge>
  );
}

const CHANNEL_META: Record<Pedido['tipoEntrega'], { label: string; tone: BadgeTone }> = {
  entrega: { label: 'Delivery', tone: 'neutral' },
  retirada: { label: 'Retirada', tone: 'neutral' },
  local: { label: 'Mesa', tone: 'ember' },
};

export function ChannelBadge({
  channel,
  mesa,
  className,
}: {
  channel: Pedido['tipoEntrega'];
  mesa?: string;
  className?: string;
}) {
  const meta = CHANNEL_META[channel] || { label: channel, tone: 'neutral' as BadgeTone };
  return (
    <Badge tone={meta.tone} className={cn('font-medium', className)}>
      {meta.label}
      {channel === 'local' && mesa ? ` · ${mesa}` : ''}
    </Badge>
  );
}

export function StoreStatusBadge({ isOpen, className }: { isOpen: boolean; className?: string }) {
  return (
    <Badge
      tone={isOpen ? 'emerald' : 'red'}
      dot
      pulse={isOpen}
      className={cn('px-3 py-1 text-xs', className)}
    >
      {isOpen ? 'Loja aberta' : 'Loja fechada'}
    </Badge>
  );
}
