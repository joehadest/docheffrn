'use client';

import React, { useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LuExternalLink, LuLogOut, LuMenu, LuSparkles, LuX } from 'react-icons/lu';
import { useAdminData } from '@/contexts/AdminDataContext';
import { useSeason } from '@/components/Season';
import { StoreStatusBadge, cn } from '../ui';
import { getNavItem, MOBILE_PRIMARY_TABS, NAV_GROUPS, NAV_ITEMS, type AdminTab } from './navConfig';
import type { NavBadges } from './AdminSidebar';

export function AdminMobileNav({
  activeTab,
  drawerOpen,
  badges,
  onSelectTab,
  onSetDrawerOpen,
  onLogout,
}: {
  activeTab: AdminTab;
  drawerOpen: boolean;
  badges: NavBadges;
  onSelectTab: (tab: AdminTab) => void;
  onSetDrawerOpen: (open: boolean) => void;
  onLogout: () => void;
}) {
  const { storeOpen } = useAdminData();
  const isNatal = useSeason() === 'natal';
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSetDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen, onSetDrawerOpen]);

  const isSecondaryActive = !MOBILE_PRIMARY_TABS.includes(activeTab);
  const secondaryBadgeCount = (badges.mesas ?? 0) + (badges.deliveries ?? 0);

  return (
    <>
      {/* Fixed Bottom Navigation Bar (< lg) */}
      <nav
        aria-label="Navegação rápida mobile"
        className={cn(
          'lg:hidden fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl pb-[env(safe-area-inset-bottom,0px)]',
          isNatal
            ? 'border-[#c9a24a]/18 bg-[#0B110E]/95'
            : 'border-white/[0.09] bg-[#0D0D10]/95'
        )}
      >
        <div className="grid grid-cols-4 h-16 max-w-lg mx-auto px-1">
          {MOBILE_PRIMARY_TABS.map((tabId) => {
            const item = getNavItem(tabId);
            const Icon = item.icon;
            const isActive = activeTab === tabId;
            const count = badges[tabId as keyof NavBadges] ?? 0;

            return (
              <button
                key={tabId}
                type="button"
                onClick={() => {
                  onSetDrawerOpen(false);
                  onSelectTab(tabId);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-1 min-h-11 rounded-xl transition-colors cursor-pointer',
                  isActive
                    ? isNatal
                      ? 'text-[#f0c76e]'
                      : 'text-red-400'
                    : 'text-zinc-400 active:text-zinc-200'
                )}
              >
                <span className="relative flex items-center justify-center">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {count > 0 && (
                    <span
                      className={cn(
                        'absolute -top-1.5 -right-2.5 flex min-w-[16px] h-4 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums',
                        tabId === 'orders'
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-red-500 text-white'
                      )}
                    >
                      {count > 99 ? '99+' : count}
                    </span>
                  )}
                </span>
                <span className="text-[11px] font-semibold leading-none">
                  {item.shortLabel || item.label}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-b-full',
                      isNatal
                        ? 'bg-gradient-to-r from-[#c9a24a] via-[#f4d78b] to-[#c9a24a]'
                        : 'bg-red-500'
                    )}
                  />
                )}
              </button>
            );
          })}

          {/* "Mais" opens drawer */}
          <button
            type="button"
            onClick={() => onSetDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-haspopup="dialog"
            className={cn(
              'relative flex flex-col items-center justify-center gap-1 min-h-11 rounded-xl transition-colors cursor-pointer',
              isSecondaryActive || drawerOpen
                ? isNatal
                  ? 'text-[#f0c76e]'
                  : 'text-red-400'
                : 'text-zinc-400 active:text-zinc-200'
            )}
          >
            <span className="relative flex items-center justify-center">
              <LuMenu className="h-5 w-5" aria-hidden="true" />
              {secondaryBadgeCount > 0 && (
                <span className="absolute -top-1 -right-2 h-2 w-2 rounded-full bg-red-500" />
              )}
            </span>
            <span className="text-[11px] font-semibold leading-none">Mais</span>
            {isSecondaryActive && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-b-full',
                  isNatal
                    ? 'bg-gradient-to-r from-[#c9a24a] via-[#f4d78b] to-[#c9a24a]'
                    : 'bg-red-500'
                )}
              />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Full Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            className="lg:hidden fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.16 }}
            onClick={() => onSetDrawerOpen(false)}
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Todas as seções do painel"
              onClick={(e) => e.stopPropagation()}
              initial={reducedMotion ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                'flex h-dvh w-[min(86vw,320px)] flex-col border-l shadow-2xl',
                isNatal ? 'border-[#c9a24a]/18 bg-[#0B110E]' : 'border-white/[0.1] bg-[#0F0F13]'
              )}
            >
              {/* Drawer Header */}
              <div
                className={cn(
                  'relative overflow-hidden flex items-center justify-between gap-3 border-b px-4 py-4',
                  isNatal
                    ? 'border-[#c9a24a]/18 bg-gradient-to-r from-[#163528]/80 via-[#10251c]/55 to-transparent'
                    : 'border-white/[0.08]'
                )}
              >
                {isNatal && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-[#c9a24a]/35 via-[#f4d78b]/80 to-[#c9a24a]/25"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-4 opacity-80"
                      style={{
                        background: "url('/natal/guirlanda-topo.svg') left top / 210px 15px repeat-x",
                      }}
                    />
                  </>
                )}
                <div className="relative z-10 flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      'relative shrink-0 rounded-xl p-[1.5px]',
                      isNatal
                        ? 'bg-gradient-to-br from-[#fae3a2] via-[#c99b3f] to-[#7a581c] shadow-[0_0_16px_-4px_rgba(218,175,82,0.5)]'
                        : 'bg-white/[0.12]'
                    )}
                  >
                    <div className="relative h-10 w-10 overflow-hidden rounded-[10.5px] bg-black">
                      <Image src="/logo.jpg" alt="Do'Cheff" fill sizes="40px" className="object-cover" />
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
                    <div className="flex items-center gap-1.5">
                      <p className="font-display text-sm font-bold text-white truncate">Do&apos;Cheff</p>
                      {isNatal && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#d9b468]/35 bg-[#8f1d24]/45 px-1.5 py-[1px] text-[9px] font-semibold uppercase tracking-[0.08em] text-[#fde8b0]">
                          <LuSparkles className="h-2.5 w-2.5 text-[#f4d78b]" aria-hidden="true" />
                          Natal
                        </span>
                      )}
                    </div>
                    {storeOpen !== null && <StoreStatusBadge isOpen={storeOpen} className="mt-1 px-2 py-0 text-[10px]" />}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSetDrawerOpen(false)}
                  aria-label="Fechar menu"
                  className="relative z-10 flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-zinc-300 hover:text-white cursor-pointer"
                >
                  <LuX className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Drawer Sections */}
              <nav className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-5">
                {NAV_GROUPS.map((group) => {
                  const items = NAV_ITEMS.filter((item) => item.group === group.id);
                  return (
                    <div key={group.id}>
                      <p
                        className={cn(
                          'px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]',
                          isNatal ? 'text-[#a39a82]/75' : 'text-zinc-500'
                        )}
                      >
                        {group.label}
                      </p>
                      <ul className="space-y-1">
                        {items.map((item) => {
                          const Icon = item.icon;
                          const isActive = activeTab === item.id;
                          const count = badges[item.id as keyof NavBadges] ?? 0;

                          return (
                            <li key={item.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectTab(item.id);
                                  onSetDrawerOpen(false);
                                }}
                                aria-current={isActive ? 'page' : undefined}
                                className={cn(
                                  'flex w-full items-center gap-3 min-h-11 rounded-xl px-3 text-sm font-medium transition-colors cursor-pointer',
                                  isActive
                                    ? isNatal
                                      ? 'bg-gradient-to-r from-[#8f1d24]/30 via-[#6d1720]/20 to-[#c9a24a]/[0.08] text-white border border-[#d9b468]/30'
                                      : 'bg-red-500/15 text-white border border-red-500/30'
                                    : isNatal
                                    ? 'text-zinc-300 border border-transparent hover:bg-[#172920]/75'
                                    : 'text-zinc-300 border border-transparent hover:bg-white/[0.05]'
                                )}
                              >
                                <Icon
                                  className={cn(
                                    'h-[18px] w-[18px] shrink-0',
                                    isActive
                                      ? isNatal
                                        ? 'text-[#f0c76e]'
                                        : 'text-red-400'
                                      : 'text-zinc-500'
                                  )}
                                  aria-hidden="true"
                                />
                                <span className="flex-1 text-left">{item.label}</span>
                                {count > 0 && (
                                  <span className="inline-flex min-w-[22px] items-center justify-center rounded-full bg-white/[0.08] px-2 py-0.5 text-[11px] font-bold text-zinc-200 tabular-nums">
                                    {count}
                                  </span>
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </nav>

              {/* Drawer Footer */}
              <div
                className={cn(
                  'shrink-0 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-1.5',
                  isNatal ? 'border-[#c9a24a]/18' : 'border-white/[0.08]'
                )}
              >
                <Link
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 min-h-11 rounded-xl px-3 text-sm font-medium text-zinc-300 hover:bg-white/[0.05]"
                >
                  <LuExternalLink className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                  Ver cardápio público
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    onSetDrawerOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-3 min-h-11 rounded-xl px-3 text-sm font-medium text-red-300 hover:bg-red-500/10 cursor-pointer"
                >
                  <LuLogOut className="h-4 w-4" aria-hidden="true" />
                  Sair do painel
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
