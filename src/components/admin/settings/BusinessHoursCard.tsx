'use client';

import React from 'react';
import { LuClock, LuCopy, LuMoon, LuPlus, LuSun, LuTrash2 } from 'react-icons/lu';
import {
  dayNames,
  formatBusinessHours,
  maxSlots,
  validateBusinessHours,
  weekdays,
  type BusinessSlot,
  type Weekday,
  type WeeklySchedule,
} from '@/utils/timeUtils';
import { AdminInput, Badge, SectionHeader, Surface, cn } from '../ui';

export function BusinessHoursCard({
  businessHours,
  copiedFrom,
  hoursError,
  onUpdateDay,
  onUpdateSlot,
  onCopyHours,
}: {
  businessHours: WeeklySchedule;
  copiedFrom: Weekday | null;
  hoursError: string | null;
  onUpdateDay: (day: Weekday, changes: Partial<WeeklySchedule[Weekday]>) => void;
  onUpdateSlot: (day: Weekday, index: number, changes: Partial<BusinessSlot>) => void;
  onCopyHours: (day: Weekday) => void;
}) {
  const hasPerDayError = weekdays.some((key) =>
    Boolean(validateBusinessHours({ [key]: businessHours[key] }))
  );

  return (
    <Surface className="space-y-4">
      <SectionHeader
        title="Horários de funcionamento"
        description="Cadastre até 3 turnos por dia (ex: almoço e jantar), em ordem. Só o último turno pode fechar no dia seguinte."
        icon={<LuClock />}
      />

      <div className="space-y-2.5">
        {weekdays.map((key) => {
          const { open, slots } = businessHours[key];
          const label = dayNames[key];
          const dayError = validateBusinessHours({ [key]: businessHours[key] });
          const summary = formatBusinessHours(businessHours[key]);
          const canQuickAddLunch =
            open &&
            slots.length === 1 &&
            slots[0].start >= '15:00' &&
            slots.length < maxSlots;

          return (
            <div
              key={key}
              className={cn(
                'rounded-2xl border p-3.5 transition-colors space-y-3',
                dayError
                  ? 'border-red-500/45 bg-red-950/15'
                  : open
                  ? 'border-white/[0.1] bg-white/[0.03]'
                  : 'border-white/[0.06] bg-[#0D0D11]/70 opacity-80'
              )}
            >
              {/* Cabeçalho do dia */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2.5 min-h-9 cursor-pointer select-none min-w-0">
                  <input
                    type="checkbox"
                    checked={open}
                    onChange={(e) => onUpdateDay(key, { open: e.target.checked })}
                    className="form-checkbox shrink-0"
                  />
                  <span
                    className={cn(
                      'text-sm font-semibold truncate',
                      open ? 'text-zinc-100' : 'text-zinc-500'
                    )}
                  >
                    {label}
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  {open && summary !== 'Fechado' && !dayError && (
                    <span className="hidden sm:inline text-[11px] font-medium text-zinc-400 tabular-nums">
                      {summary}
                    </span>
                  )}
                  <Badge tone={open ? 'emerald' : 'neutral'} className="text-[10px]">
                    {open
                      ? `${slots.length} ${slots.length === 1 ? 'turno' : 'turnos'}`
                      : 'Fechado'}
                  </Badge>
                </div>
              </div>

              {/* Lista de turnos */}
              {(open || dayError) && (
                <div className="space-y-2.5 pt-1">
                  {slots.map((slot, index) => {
                    const crossesMidnight =
                      index === slots.length - 1 &&
                      Boolean(slot.start && slot.end && slot.end < slot.start);

                    return (
                      <div
                        key={index}
                        className="rounded-xl border border-white/[0.07] bg-[#0B0B0F]/70 p-2.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
                            {index + 1}º turno
                          </span>
                          {crossesMidnight && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/30 bg-indigo-500/12 px-2 py-0.5 text-[10px] font-medium text-indigo-200">
                              <LuMoon className="h-3 w-3" aria-hidden="true" />
                              Fecha no dia seguinte
                            </span>
                          )}
                        </div>

                        <div className="flex items-end gap-2">
                          <div className="flex-1 min-w-0">
                            <span className="block text-[10px] font-medium text-zinc-500 mb-1">
                              Abertura
                            </span>
                            <AdminInput
                              type="time"
                              aria-label={`${label}, turno ${index + 1}: abertura`}
                              value={slot.start}
                              onChange={(e) => onUpdateSlot(key, index, { start: e.target.value })}
                              className="min-h-10 sm:min-h-9 px-2 text-xs text-center tabular-nums"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <span className="block text-[10px] font-medium text-zinc-500 mb-1">
                              Fechamento
                            </span>
                            <AdminInput
                              type="time"
                              aria-label={`${label}, turno ${index + 1}: fechamento`}
                              value={slot.end}
                              onChange={(e) => onUpdateSlot(key, index, { end: e.target.value })}
                              className="min-h-10 sm:min-h-9 px-2 text-xs text-center tabular-nums"
                            />
                          </div>

                          {slots.length > 1 && (
                            <button
                              type="button"
                              aria-label={`Remover turno ${index + 1} de ${label}`}
                              title={`Remover ${index + 1}º turno`}
                              onClick={() =>
                                onUpdateDay(key, {
                                  slots: slots.filter((_, i) => i !== index),
                                })
                              }
                              className="flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-zinc-400 hover:border-red-500/35 hover:bg-red-500/12 hover:text-red-300 transition-colors cursor-pointer"
                            >
                              <LuTrash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Ações do dia */}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {canQuickAddLunch && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDay(key, {
                            slots: [{ start: '11:00', end: '14:30' }, ...slots],
                          })
                        }
                        className="inline-flex items-center gap-1.5 min-h-9 rounded-xl border border-amber-500/30 bg-amber-500/12 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 transition-colors cursor-pointer"
                      >
                        <LuSun className="h-3.5 w-3.5" aria-hidden="true" />
                        + Almoço (11:00–14:30)
                      </button>
                    )}

                    {slots.length < maxSlots && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDay(key, {
                            slots: [...slots, { start: '', end: '' }],
                          })
                        }
                        className="inline-flex items-center gap-1.5 min-h-9 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-white/[0.09] transition-colors cursor-pointer"
                      >
                        <LuPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        Adicionar turno
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={Boolean(dayError)}
                      onClick={() => onCopyHours(key)}
                      className="inline-flex items-center gap-1.5 min-h-9 rounded-xl border border-white/[0.08] bg-transparent px-3 py-1.5 text-xs font-medium text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <LuCopy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copiar para todos os dias
                    </button>
                  </div>

                  {copiedFrom === key && (
                    <p
                      role="status"
                      className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
                    >
                      Horários copiados. Os dias fechados foram mantidos.
                    </p>
                  )}

                  {dayError && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300"
                    >
                      {dayError}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {hoursError && !hasPerDayError && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300"
          >
            {hoursError}
          </p>
        )}
      </div>
    </Surface>
  );
}
