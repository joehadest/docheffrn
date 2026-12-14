'use client';

import React from 'react';
import { LuClock } from 'react-icons/lu';
import type { BusinessHoursConfig } from '@/utils/timeUtils';
import { AdminInput, SectionHeader, Surface, cn } from '../ui';

const DAYS_OF_WEEK = [
  { key: 'sunday', label: 'Dom', labelFull: 'Domingo' },
  { key: 'monday', label: 'Seg', labelFull: 'Segunda-feira' },
  { key: 'tuesday', label: 'Ter', labelFull: 'Terça-feira' },
  { key: 'wednesday', label: 'Qua', labelFull: 'Quarta-feira' },
  { key: 'thursday', label: 'Qui', labelFull: 'Quinta-feira' },
  { key: 'friday', label: 'Sex', labelFull: 'Sexta-feira' },
  { key: 'saturday', label: 'Sáb', labelFull: 'Sábado' },
] as const;

export function BusinessHoursCard({
  businessHours,
  onChange,
}: {
  businessHours: BusinessHoursConfig;
  onChange: (
    day: keyof BusinessHoursConfig,
    field: 'open' | 'start' | 'end',
    value: string | boolean
  ) => void;
}) {
  return (
    <Surface className="space-y-4">
      <SectionHeader
        title="Horários de funcionamento"
        description="Define automaticamente se a loja aparece aberta ou fechada no cardápio."
        icon={<LuClock />}
      />

      <div className="space-y-2">
        <div className="hidden sm:grid grid-cols-[minmax(0,1fr)_104px_104px] gap-2 px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
          <span>Dia</span>
          <span className="text-center">Abertura</span>
          <span className="text-center">Fechamento</span>
        </div>

        {DAYS_OF_WEEK.map(({ key, label, labelFull }) => {
          const cfg = businessHours[key];
          const isOn = cfg?.open ?? false;
          return (
            <div
              key={key}
              className={cn(
                'grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_104px_104px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 transition-colors',
                isOn
                  ? 'border-white/[0.1] bg-white/[0.03]'
                  : 'border-white/[0.05] bg-[#0D0D11]/70 opacity-75'
              )}
            >
              <label className="flex items-center gap-2.5 min-h-9 cursor-pointer select-none min-w-0">
                <input
                  type="checkbox"
                  checked={isOn}
                  onChange={(e) => onChange(key, 'open', e.target.checked)}
                  className="form-checkbox shrink-0"
                />
                <span className={cn('text-sm font-semibold truncate', isOn ? 'text-zinc-100' : 'text-zinc-500')}>
                  <span className="sm:hidden">{labelFull}</span>
                  <span className="hidden sm:inline">{labelFull}</span>
                  <span className="sr-only"> ({label})</span>
                </span>
              </label>

              <div className="grid grid-cols-2 sm:contents gap-2">
                <div>
                  <span className="sm:hidden block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                    Abertura
                  </span>
                  <AdminInput
                    type="time"
                    aria-label={`Abertura: ${labelFull}`}
                    value={cfg?.start ?? '18:00'}
                    onChange={(e) => onChange(key, 'start', e.target.value)}
                    disabled={!isOn}
                    className="min-h-10 sm:min-h-9 px-2 text-xs text-center tabular-nums"
                  />
                </div>
                <div>
                  <span className="sm:hidden block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                    Fechamento
                  </span>
                  <AdminInput
                    type="time"
                    aria-label={`Fechamento: ${labelFull}`}
                    value={cfg?.end ?? '22:00'}
                    onChange={(e) => onChange(key, 'end', e.target.value)}
                    disabled={!isOn}
                    className="min-h-10 sm:min-h-9 px-2 text-xs text-center tabular-nums"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Surface>
  );
}
