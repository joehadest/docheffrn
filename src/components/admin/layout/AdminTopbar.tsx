'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  LuBell,
  LuPanelLeftClose,
  LuPanelLeftOpen,
  LuVolume2,
  LuVolumeX,
} from 'react-icons/lu';
import { useAdminData } from '@/contexts/AdminDataContext';
import { useSeason } from '@/components/Season';
import AdminDataStatus from '../AdminDataStatus';
import { AdminButton, StoreStatusBadge, cn } from '../ui';
import { useAdminSound } from './AdminRealtimeAlerts';
import { getNavItem, NAV_GROUPS, type AdminTab } from './navConfig';

export function AdminTopbar({
  activeTab,
  collapsed,
  pendingOrdersCount,
  onToggleCollapse,
  onOpenOrders,
}: {
  activeTab: AdminTab;
  collapsed: boolean;
  pendingOrdersCount: number;
  onToggleCollapse: () => void;
  onOpenOrders: () => void;
}) {
  const { storeOpen } = useAdminData();
  const isNatal = useSeason() === 'natal';
  const { soundEnabled, audioReady, toggleSound, playNotificationSound } = useAdminSound();
  const [soundMenuOpen, setSoundMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const currentNav = getNavItem(activeTab);
  const currentGroup = NAV_GROUPS.find((g) => g.id === currentNav.group)?.label || 'Painel';

  useEffect(() => {
    if (!soundMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setSoundMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSoundMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [soundMenuOpen]);

  return (
    <header
      className={cn(
        'sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b px-4 sm:px-6 backdrop-blur-xl transition-colors',
        isNatal
          ? 'border-[#c9a24a]/18 bg-[#0B110E]/92'
          : 'border-white/[0.07] bg-[#09090B]/90'
      )}
    >
      {isNatal && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-[#c9a24a]/25 via-[#c9a24a]/12 to-transparent" />
          <div className="absolute inset-y-0 left-0 w-72 bg-gradient-to-r from-[#132b20]/40 via-[#10221a]/15 to-transparent" />
        </div>
      )}

      {/* Left: collapse toggle (desktop) or brand (mobile) + breadcrumb */}
      <div className="relative z-10 flex items-center gap-3 min-w-0">
        <AdminButton
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          className="hidden lg:inline-flex text-zinc-400"
        >
          {collapsed ? (
            <LuPanelLeftOpen className="h-[18px] w-[18px]" aria-hidden="true" />
          ) : (
            <LuPanelLeftClose className="h-[18px] w-[18px]" aria-hidden="true" />
          )}
        </AdminButton>

        {/* Mobile logo */}
        <div
          className={cn(
            'relative shrink-0 rounded-xl p-[1.5px] lg:hidden',
            isNatal
              ? 'bg-gradient-to-br from-[#fae3a2] via-[#c99b3f] to-[#7a581c] shadow-[0_0_16px_-4px_rgba(218,175,82,0.45)]'
              : 'bg-white/[0.12]'
          )}
        >
          <div className="relative h-9 w-9 overflow-hidden rounded-[10.5px] bg-black">
            <Image src="/logo.jpg" alt="Do'Cheff" fill sizes="36px" className="object-cover" />
          </div>
          {isNatal && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/natal/azevinho.svg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -top-1.5 -right-1.5 h-3.5 w-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]"
            />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <span className="hidden sm:inline">{currentGroup}</span>
            <span className="hidden sm:inline text-zinc-700">/</span>
            <strong className="font-display text-sm sm:text-[15px] font-semibold text-white truncate">
              {currentNav.label}
            </strong>
          </div>
          <p className="text-[11px] text-zinc-500 truncate sm:hidden">
            {storeOpen === null ? "Do'Cheff · Gestão" : storeOpen ? 'Loja aberta agora' : 'Loja fechada'}
          </p>
        </div>
      </div>

      {/* Right: store status, data sync, quick alerts & pending shortcut */}
      <div className="relative z-10 flex items-center gap-2 shrink-0">
        {isNatal && (
          <span
            aria-label="Tema de Natal ativo"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#c9a24a]/30 bg-gradient-to-r from-[#163427] to-[#10221a] px-2.5 py-1 text-[11px] font-semibold text-[#f5dfb0] shadow-[0_0_16px_-6px_rgba(212,168,83,0.45)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/natal/azevinho.svg" alt="" aria-hidden="true" className="h-3.5 w-auto" />
            Natal
          </span>
        )}
        {storeOpen !== null && (
          <StoreStatusBadge isOpen={storeOpen} className="hidden sm:inline-flex" />
        )}

        {pendingOrdersCount > 0 && activeTab !== 'orders' && (
          <button
            type="button"
            onClick={onOpenOrders}
            className="hidden xl:inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/12 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 transition-colors cursor-pointer"
          >
            <LuBell className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span className="tabular-nums">
              {pendingOrdersCount} {pendingOrdersCount === 1 ? 'novo pedido' : 'novos pedidos'}
            </span>
          </button>
        )}

        <AdminDataStatus variant="compact" />

        {/* Sound & Alerts popover */}
        <div ref={menuRef} className="relative">
          <AdminButton
            variant="secondary"
            size="icon"
            onClick={() => setSoundMenuOpen((open) => !open)}
            aria-expanded={soundMenuOpen}
            aria-haspopup="dialog"
            aria-label={soundEnabled ? 'Alertas sonoros ativados' : 'Alertas sonoros desativados'}
            title={soundEnabled ? 'Alertas sonoros ativados' : 'Alertas sonoros silenciados'}
            className={cn(
              soundEnabled
                ? 'text-zinc-200'
                : 'text-zinc-500 border-white/[0.06] bg-white/[0.02]'
            )}
          >
            {soundEnabled ? (
              <LuVolume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <LuVolumeX className="h-4 w-4" aria-hidden="true" />
            )}
          </AdminButton>

          {soundMenuOpen && (
            <div
              role="dialog"
              aria-label="Configurações de alerta sonoro"
              className="absolute right-0 mt-2 w-72 rounded-2xl border border-white/[0.12] bg-[#15151A] p-4 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.95)] z-50 space-y-3"
            >
              <div>
                <p className="font-display text-sm font-semibold text-white">Alertas de novos pedidos</p>
                <p className="mt-0.5 text-xs text-zinc-400">
                  O aviso sonoro funciona em qualquer aba do painel.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <AdminButton
                  variant={soundEnabled ? 'success' : 'secondary'}
                  size="sm"
                  className="w-full justify-between"
                  aria-pressed={soundEnabled}
                  onClick={toggleSound}
                >
                  <span className="inline-flex items-center gap-2">
                    {soundEnabled ? <LuVolume2 className="h-4 w-4" /> : <LuVolumeX className="h-4 w-4" />}
                    Som {soundEnabled ? 'ativado' : 'desativado'}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider opacity-80">
                    {soundEnabled ? 'ON' : 'OFF'}
                  </span>
                </AdminButton>
                <AdminButton
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={() => void playNotificationSound()}
                >
                  <LuBell className="h-3.5 w-3.5" aria-hidden="true" />
                  Testar som do sino
                </AdminButton>
              </div>
              {!audioReady && soundEnabled && (
                <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200 leading-relaxed">
                  Clique em &ldquo;Testar som do sino&rdquo; para garantir o desbloqueio do áudio neste navegador.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
