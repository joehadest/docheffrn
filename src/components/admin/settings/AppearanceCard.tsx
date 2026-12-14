'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LuCalendar, LuCheck, LuCircleCheck, LuCircleX, LuSave, LuSparkles } from 'react-icons/lu';
import {
  resolveSeason,
  themeLabels,
  type ThemeMode,
} from '@/lib/seasonalTheme';
import { AdminButton, Badge, SectionHeader, Surface, cn } from '../ui';

const THEME_CARDS: {
  id: ThemeMode;
  title: string;
  subtitle: string;
  swatches: [string, string, string];
  festive?: boolean;
  auto?: boolean;
}[] = [
  {
    id: 'off',
    title: themeLabels.options.off,
    subtitle: 'Visual clássico Do’Cheff o ano inteiro.',
    swatches: ['#faf8f4', '#bb3027', '#29251f'],
  },
  {
    id: 'natal',
    title: themeLabels.options.natal,
    subtitle: 'Noite de Natal com verde-pinheiro, ouro, luzes e rubi.',
    swatches: ['#133829', '#d4a853', '#b32227'],
    festive: true,
  },
  {
    id: 'auto',
    title: themeLabels.options.auto,
    subtitle: 'Ativa o Natal automaticamente de 1º/dez a 6/jan.',
    swatches: ['#133829', '#f2d282', '#fbf4e4'],
    auto: true,
  },
];

export function AppearanceCard({ initial }: { initial: ThemeMode }) {
  const router = useRouter();
  const [mode, setMode] = useState<ThemeMode>(initial);
  const [saved, setSaved] = useState<ThemeMode>(initial);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const resolvedPreview = resolveSeason(mode);

  async function saveTheme() {
    setStatus('saving');
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seasonalTheme: mode }),
      });
      const result = await response.json();
      if (!response.ok || !result.success || result.data?.seasonalTheme !== mode) {
        setStatus('error');
        return;
      }
      setSaved(mode);
      setStatus('saved');
      router.refresh();
    } catch {
      setStatus('error');
    }
  }

  return (
    <Surface className="space-y-4">
      <SectionHeader
        title={themeLabels.title}
        description="Escolha a ambientação sazonal do cardápio público e dos detalhes de marca do painel."
        icon={<LuSparkles />}
        action={
          resolvedPreview === 'natal' ? (
            <Badge
              tone="emerald"
              className="border-[#c9a24a]/55 bg-[#153a2a] text-[#f7e5b4] px-3 py-1"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/natal/azevinho.svg" alt="" aria-hidden="true" className="h-3.5 w-auto" />
              Natal ativo
            </Badge>
          ) : (
            <Badge tone="neutral">Tema padrão</Badge>
          )
        }
      />

      <div
        role="radiogroup"
        aria-label={themeLabels.label}
        aria-describedby="seasonal-help"
        className="grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        {THEME_CARDS.map((card) => {
          const selected = mode === card.id;
          return (
            <button
              key={card.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={status === 'saving'}
              onClick={() => {
                setMode(card.id);
                setStatus('idle');
              }}
              className={cn(
                'relative flex flex-col justify-between gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/80',
                selected
                  ? card.festive || card.auto
                    ? 'border-[#c9a24a]/70 bg-gradient-to-br from-[#163829]/80 to-[#111916] shadow-[0_0_0_1px_rgba(201,162,74,0.28)]'
                    : 'border-red-500/60 bg-red-500/10 shadow-[0_0_0_1px_rgba(239,68,68,0.2)]'
                  : 'border-white/[0.08] bg-[#0D0D11] hover:border-white/[0.16] hover:bg-white/[0.03]'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {card.swatches.map((hex, idx) => (
                    <span
                      key={idx}
                      aria-hidden="true"
                      style={{ backgroundColor: hex }}
                      className="h-4 w-4 rounded-full border border-white/20 shadow-sm"
                    />
                  ))}
                  {card.festive && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src="/natal/azevinho.svg"
                      alt=""
                      aria-hidden="true"
                      className="ml-1 h-4 w-auto"
                    />
                  )}
                  {card.auto && (
                    <LuCalendar className="ml-1 h-3.5 w-3.5 text-[#f2d282]" aria-hidden="true" />
                  )}
                </div>

                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-5 w-5 items-center justify-center rounded-full border transition-colors',
                    selected
                      ? card.festive || card.auto
                        ? 'border-[#f2d282] bg-[#c9a24a] text-[#0d241a]'
                        : 'border-red-400 bg-red-600 text-white'
                      : 'border-white/20 bg-transparent'
                  )}
                >
                  {selected && <LuCheck className="h-3 w-3 stroke-[3]" />}
                </span>
              </div>

              <div>
                <p className="font-display text-sm font-bold text-white">{card.title}</p>
                <p className="mt-1 text-xs text-zinc-400 leading-relaxed">{card.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
        <div className="space-y-1">
          <p id="seasonal-help" className="text-xs text-zinc-400 leading-relaxed">
            {themeLabels.help}
          </p>
          {status === 'error' && (
            <p role="alert" className="inline-flex items-center gap-1.5 text-xs font-medium text-red-300">
              <LuCircleX className="h-4 w-4 shrink-0" aria-hidden="true" />
              {themeLabels.error}
            </p>
          )}
          {status === 'saved' && (
            <p role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
              <LuCircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              {themeLabels.saved}
            </p>
          )}
        </div>

        <AdminButton
          variant="primary"
          loading={status === 'saving'}
          disabled={mode === saved || status === 'saving'}
          onClick={() => void saveTheme()}
          className="sm:shrink-0"
        >
          <LuSave className="h-4 w-4" aria-hidden="true" />
          {status === 'saving' ? themeLabels.saving : themeLabels.save}
        </AdminButton>
      </div>
    </Surface>
  );
}
