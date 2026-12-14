'use client';

import React from 'react';
import { LuInbox } from 'react-icons/lu';
import { cn } from './cn';

export function EmptyState({
  icon,
  title,
  description,
  action,
  children,
  className,
}: {
  icon?: React.ReactNode;
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-white/[0.1] bg-[#111115]/70 px-6 py-12',
        className
      )}
    >
      <span
        aria-hidden="true"
        className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.04] text-zinc-400 text-xl"
      >
        {icon || <LuInbox />}
      </span>
      {title && <h3 className="font-display text-sm font-semibold text-zinc-100">{title}</h3>}
      {description && (
        <p className="mt-1 max-w-md text-xs sm:text-sm text-zinc-400 leading-relaxed">{description}</p>
      )}
      {children && (
        <div className="mt-1 max-w-md text-xs sm:text-sm text-zinc-400 leading-relaxed flex flex-col items-center gap-3">
          {children}
        </div>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
