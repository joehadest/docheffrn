'use client';

import React, { useState } from 'react';
import { LuCalendar, LuPlus, LuRotateCcw, LuX } from 'react-icons/lu';
import {
  displayFinanceMonth,
  financeDateKey,
  financePeriodLabel,
  validateFinancePeriod,
  type FinancePeriod,
  type FinancePreset,
} from '@/utils/financePeriod';
import { AdminButton, AdminInput, AdminSelect, FieldLabel, Surface, cn } from './ui';

const PRESETS: { id: FinancePreset; label: string }[] = [
  { id: 'today', label: 'Hoje' },
  { id: 'week', label: 'Esta semana' },
  { id: 'month', label: 'Este mês' },
  { id: 'last30', label: 'Últimos 30 dias' },
  { id: 'year', label: 'Este ano' },
];

export default function FinancePeriodFilter({
  value,
  onChange,
}: {
  value: FinancePeriod;
  onChange: (period: FinancePeriod) => void;
}) {
  const today = financeDateKey(new Date());
  const [mode, setMode] = useState<'months' | 'day' | 'range'>('range');
  const [day, setDay] = useState(today);
  const [start, setStart] = useState(`${today.slice(0, 7)}-01`);
  const [end, setEnd] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [months, setMonths] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    onChange({ type: 'all' });
    setMonths([]);
    setMonth('');
    setDay('');
    setStart('');
    setEnd('');
    setError(null);
  };

  const apply = (event: React.FormEvent) => {
    event.preventDefault();
    const selectedMonths = [...new Set([...months, ...(month ? [month] : [])])].sort();
    const period: FinancePeriod =
      mode === 'months'
        ? { type: 'months', months: selectedMonths }
        : mode === 'day'
        ? { type: 'day', day }
        : { type: 'range', start, end };
    const message = validateFinancePeriod(period);
    setError(message);
    if (!message) {
      onChange(period);
      if (mode === 'months') {
        setMonths(selectedMonths);
        setMonth('');
      }
    }
  };

  return (
    <Surface className="space-y-4" aria-labelledby="finance-period-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <LuCalendar className="h-4 w-4 text-red-400 shrink-0" aria-hidden="true" />
          <div>
            <h2 id="finance-period-title" className="font-display text-sm font-bold text-white">
              Período do relatório
            </h2>
            <p className="text-xs text-zinc-400">
              Datas no horário de Brasília. Intervalos incluem o primeiro e o último dia.
            </p>
          </div>
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Atalhos de período">
        {PRESETS.map((preset) => {
          const active = value.type === 'preset' && value.preset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                onChange({ type: 'preset', preset: preset.id });
                setError(null);
              }}
              className={cn(
                'min-h-10 sm:min-h-9 rounded-xl border px-3.5 text-xs font-semibold transition-all cursor-pointer',
                active
                  ? 'border-red-500/50 bg-red-500/15 text-red-200'
                  : 'border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.07] hover:text-white'
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Custom period form */}
      <form onSubmit={apply} noValidate className="space-y-3 pt-2 border-t border-white/[0.06]">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 items-end gap-3">
          <div>
            <FieldLabel htmlFor="finance-mode">Personalizar período</FieldLabel>
            <AdminSelect
              id="finance-mode"
              value={mode}
              onChange={(event) => {
                setMode(event.target.value as typeof mode);
                setError(null);
              }}
            >
              <option value="range">Intervalo de datas</option>
              <option value="day">Dia específico</option>
              <option value="months">Um ou vários meses</option>
            </AdminSelect>
          </div>

          {mode === 'range' && (
            <>
              <div>
                <FieldLabel htmlFor="finance-start">Data inicial</FieldLabel>
                <AdminInput
                  id="finance-start"
                  type="date"
                  value={start}
                  onInput={(event) => {
                    setStart(event.currentTarget.value);
                    setError(null);
                  }}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'finance-filter-error' : undefined}
                />
              </div>
              <div>
                <FieldLabel htmlFor="finance-end">Data final</FieldLabel>
                <AdminInput
                  id="finance-end"
                  type="date"
                  value={end}
                  onInput={(event) => {
                    setEnd(event.currentTarget.value);
                    setError(null);
                  }}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'finance-filter-error' : undefined}
                />
              </div>
            </>
          )}

          {mode === 'day' && (
            <div className="sm:col-span-1 xl:col-span-2">
              <FieldLabel htmlFor="finance-day">Data da consulta</FieldLabel>
              <AdminInput
                id="finance-day"
                type="date"
                value={day}
                onInput={(event) => {
                  setDay(event.currentTarget.value);
                  setError(null);
                }}
                aria-invalid={!!error}
                aria-describedby={error ? 'finance-filter-error' : undefined}
              />
            </div>
          )}

          {mode === 'months' && (
            <div className="sm:col-span-1 xl:col-span-2">
              <FieldLabel htmlFor="finance-month">Mês e ano</FieldLabel>
              <div className="flex flex-col sm:flex-row gap-2">
                <AdminInput
                  id="finance-month"
                  type="month"
                  className="min-w-0 flex-1"
                  value={month}
                  onInput={(event) => {
                    setMonth(event.currentTarget.value);
                    setError(null);
                  }}
                  aria-invalid={!!error}
                  aria-describedby="finance-month-help"
                />
                <AdminButton
                  variant="secondary"
                  className="shrink-0"
                  disabled={!month}
                  onClick={() => {
                    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
                      setMonths((prev) => [...new Set([...prev, month])].sort());
                      setMonth('');
                      setError(null);
                    }
                  }}
                >
                  <LuPlus className="h-4 w-4" aria-hidden="true" />
                  Adicionar mês
                </AdminButton>
              </div>
            </div>
          )}

          <AdminButton type="submit" variant="primary" className="w-full">
            Aplicar período
          </AdminButton>
        </div>

        {mode === 'months' && (
          <div className="space-y-2">
            <p id="finance-month-help" className="text-xs text-zinc-500">
              Adicione meses de qualquer ano e clique em “Aplicar período”. O mês preenchido também será incluído.
            </p>
            {months.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {months.map((item) => (
                  <button
                    type="button"
                    key={item}
                    aria-label={`Remover ${displayFinanceMonth(item)}`}
                    onClick={() => setMonths((prev) => prev.filter((current) => current !== item))}
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-500/35 bg-red-500/12 px-3 py-1 text-xs font-medium text-red-200 hover:bg-red-500/20 transition-colors cursor-pointer"
                  >
                    {displayFinanceMonth(item)}
                    <LuX className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {error && (
          <p
            id="finance-filter-error"
            role="alert"
            className="rounded-xl border border-red-500/35 bg-red-500/12 px-3 py-2 text-xs text-red-200"
          >
            {error}
          </p>
        )}
      </form>

      {/* Active filter summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.06] text-xs">
        <p role="status" aria-live="polite" className="text-zinc-400">
          Exibindo: <strong className="text-zinc-100">{financePeriodLabel(value)}</strong>
        </p>
        <AdminButton size="sm" variant="ghost" onClick={reset} className="text-zinc-300">
          <LuRotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Limpar filtros
        </AdminButton>
      </div>
    </Surface>
  );
}
