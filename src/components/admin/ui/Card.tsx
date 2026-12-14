'use client';

import React from 'react';
import { cn } from './cn';

export function Surface({
  className,
  padded = true,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { padded?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-white/[0.08] bg-[#121216] shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset,0_16px_36px_-24px_rgba(0,0,0,0.85)]',
        padded && 'p-4 sm:p-5',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export type StatTone = 'default' | 'emerald' | 'amber' | 'sky' | 'violet' | 'red';

const statToneValue: Record<StatTone, string> = {
  default: 'text-zinc-50',
  emerald: 'text-emerald-400',
  amber: 'text-amber-300',
  sky: 'text-sky-300',
  violet: 'text-violet-300',
  red: 'text-rose-400',
};

const statToneIcon: Record<StatTone, string> = {
  default: 'bg-white/[0.05] text-zinc-300 border-white/[0.08]',
  emerald: 'bg-emerald-500/12 text-emerald-400 border-emerald-500/25',
  amber: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
  sky: 'bg-sky-500/12 text-sky-300 border-sky-500/25',
  violet: 'bg-violet-500/12 text-violet-300 border-violet-500/25',
  red: 'bg-rose-500/12 text-rose-400 border-rose-500/25',
};

export function StatCard({
  label,
  value,
  sub,
  tone = 'default',
  color,
  icon,
  className,
}: {
  label: string;
  value: string | number;
  sub?: string;
  tone?: StatTone;
  color?: string;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-white/[0.08] bg-[#121216] p-4 sm:p-5 transition-colors hover:border-white/[0.13]',
        'shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset]',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-zinc-400 leading-snug">{label}</p>
        {icon && (
          <span
            aria-hidden="true"
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-sm',
              statToneIcon[tone]
            )}
          >
            {icon}
          </span>
        )}
      </div>
      <p
        className={cn(
          'mt-3 font-display text-2xl sm:text-[1.65rem] font-bold tracking-tight tabular-nums leading-none',
          color || statToneValue[tone]
        )}
      >
        {value}
      </p>
      {sub && <p className="mt-2 text-xs text-zinc-500 leading-relaxed">{sub}</p>}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3', className)}>
      <div className="flex items-start gap-2.5 min-w-0">
        {icon && (
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-zinc-300 text-sm"
          >
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="font-display text-base font-semibold tracking-tight text-zinc-100">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-zinc-400 leading-relaxed">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  );
}
