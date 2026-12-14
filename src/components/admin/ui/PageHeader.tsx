'use client';

import React from 'react';
import { cn } from './cn';

export function PageHeader({
  eyebrow = 'Gestão do restaurante',
  title,
  description,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between pb-5 border-b border-white/[0.07]',
        className
      )}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-red-400">
            <span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-red-500" />
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1.5 font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-white leading-tight">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-2xl text-sm text-zinc-400 leading-relaxed">{description}</p>
        )}
      </div>
      {children && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{children}</div>
      )}
    </div>
  );
}
