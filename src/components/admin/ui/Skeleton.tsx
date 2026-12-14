'use client';

import React from 'react';
import { cn } from './cn';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-xl bg-white/[0.06]',
        className
      )}
    />
  );
}

export function SkeletonKpiGrid({ count = 4 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Carregando indicadores"
      className={cn(
        'grid gap-3 sm:gap-4',
        count === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 lg:grid-cols-4'
      )}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-white/[0.07] bg-[#121216] p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <Skeleton className="h-3.5 w-24 rounded-md" />
            <Skeleton className="h-8 w-8 rounded-xl" />
          </div>
          <Skeleton className="h-7 w-28 rounded-lg" />
          <Skeleton className="h-3 w-36 rounded-md" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCardGrid({ count = 6, cols = 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3' }: { count?: number; cols?: string }) {
  return (
    <div role="status" aria-label="Carregando itens" className={cn('grid gap-4', cols)}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-white/[0.07] bg-[#121216] p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-20 rounded-md" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="h-5 w-40 rounded-md" />
          <Skeleton className="h-3.5 w-28 rounded-md" />
          <div className="pt-2 space-y-1.5">
            <Skeleton className="h-3 w-full rounded-md" />
            <Skeleton className="h-3 w-3/4 rounded-md" />
          </div>
          <div className="pt-2 flex gap-2">
            <Skeleton className="h-10 flex-1 rounded-xl" />
            <Skeleton className="h-10 w-24 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-label="Carregando tabela"
      className="rounded-2xl border border-white/[0.07] bg-[#121216] overflow-hidden"
    >
      <div className="border-b border-white/[0.06] px-5 py-3.5 flex gap-4">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-24 ml-auto" />
      </div>
      <div className="divide-y divide-white/[0.05]">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="px-5 py-4 flex items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
