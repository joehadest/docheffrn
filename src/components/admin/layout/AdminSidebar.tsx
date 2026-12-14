'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { LuExternalLink, LuLogOut, LuSparkles } from 'react-icons/lu';
import { useSeason } from '@/components/Season';
import { cn } from '../ui';
import { NAV_GROUPS, NAV_ITEMS, type AdminTab } from './navConfig';

export interface NavBadges {
  orders?: number;
  kitchen?: number;
  mesas?: number;
  deliveries?: number;
}

export function AdminSidebar({
  activeTab,
  collapsed,
  badges,
  onSelectTab,
  onLogout,
}: {
  activeTab: AdminTab;
  collapsed: boolean;
  badges: NavBadges;
  onSelectTab: (tab: AdminTab) => void;
  onLogout: () => void;
}) {
  const isNatal = useSeason() === 'natal';

  return (
    <aside
      aria-label="Menu lateral"
      className={cn(
        'hidden lg:flex lg:flex-col shrink-0 sticky top-0 h-dvh border-r transition-[width,background-color,border-color] duration-200 ease-out z-30',
        isNatal ? 'border-[#c9a24a]/18 bg-[#0B110E]' : 'border-white/[0.07] bg-[#0D0D10]',
        collapsed ? 'w-[76px]' : 'w-[256px]'
      )}
    >
      {isNatal && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-56 overflow-hidden"
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(120% 72% at 18% 0%, rgba(28, 76, 54, 0.42) 0%, rgba(201, 162, 74, 0.06) 46%, transparent 100%)',
            }}
          />
        </div>
      )}

      {/* Brand header */}
      <div
        className={cn(
          'relative z-10 flex items-center h-16 border-b shrink-0 overflow-hidden transition-colors',
          isNatal
            ? 'border-[#c9a24a]/18 bg-gradient-to-r from-[#163528]/80 via-[#10251c]/55 to-transparent'
            : 'border-white/[0.07]',
          collapsed ? 'justify-center px-2' : 'gap-3 px-4'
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
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-5 -top-6 h-24 w-28 rounded-full bg-[#e6be6a]/20 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 -bottom-6 h-16 w-20 rounded-full bg-[#b91c1c]/20 blur-2xl"
            />
          </>
        )}

        <div
          className={cn(
            'relative shrink-0 rounded-xl p-[1.5px] transition-all',
            isNatal
              ? 'bg-gradient-to-br from-[#fae3a2] via-[#c99b3f] to-[#7a581c] shadow-[0_0_18px_-4px_rgba(218,175,82,0.5)]'
              : 'bg-white/[0.12]'
          )}
        >
          <div className="relative h-9 w-9 overflow-hidden rounded-[10.5px] bg-black shadow-sm">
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
        {!collapsed && (
          <div className="relative min-w-0 flex-1 pt-0.5">
            <div className="flex items-center gap-1.5">
              <p className="font-display text-[15px] font-bold tracking-tight text-white truncate">
                Do&apos;Cheff
              </p>
              {isNatal && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#d9b468]/35 bg-[#8f1d24]/45 px-1.5 py-[1px] text-[9px] font-semibold uppercase tracking-[0.08em] text-[#fde8b0]">
                  <LuSparkles className="h-2.5 w-2.5 text-[#f4d78b]" aria-hidden="true" />
                  Natal
                </span>
              )}
            </div>
            <p
              className={cn(
                'text-[11px] truncate',
                isNatal ? 'font-medium text-[#d8be84]/90' : 'text-zinc-500'
              )}
            >
              {isNatal ? 'Boas Festas · Gestão' : 'Painel Administrativo'}
            </p>
          </div>
        )}
      </div>

      {/* Grouped Navigation */}
      <nav
        aria-label="Navegação do painel"
        className="relative z-10 flex-1 overflow-y-auto overscroll-contain px-2.5 py-4 space-y-5"
      >
        {NAV_GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((item) => item.group === group.id);
          return (
            <div key={group.id}>
              {!collapsed ? (
                <p
                  className={cn(
                    'px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]',
                    isNatal ? 'text-[#a39a82]/75' : 'text-zinc-500'
                  )}
                >
                  {group.label}
                </p>
              ) : (
                <div
                  className={cn(
                    'mx-auto mb-2 h-px w-6',
                    isNatal ? 'bg-[#c9a24a]/18' : 'bg-white/[0.07]'
                  )}
                  aria-hidden="true"
                />
              )}
              <ul className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  const count = badges[item.id as keyof NavBadges] ?? 0;

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectTab(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          'group relative flex w-full items-center rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/80',
                          collapsed ? 'justify-center h-11 px-0' : 'gap-3 h-10 px-3',
                          isActive
                            ? isNatal
                              ? 'bg-gradient-to-r from-[#8f1d24]/30 via-[#6d1720]/20 to-[#c9a24a]/[0.08] text-white border border-[#d9b468]/30 shadow-[0_1px_0_0_rgba(245,217,142,0.12)_inset]'
                              : 'bg-red-500/[0.14] text-white border border-red-500/25 shadow-[0_1px_0_0_rgba(255,255,255,0.05)_inset]'
                            : isNatal
                            ? 'text-zinc-400 border border-transparent hover:bg-[#172920]/75 hover:text-zinc-100'
                            : 'text-zinc-400 border border-transparent hover:bg-white/[0.045] hover:text-zinc-100'
                        )}
                      >
                        <Icon
                          className={cn(
                            'h-[18px] w-[18px] shrink-0 transition-colors',
                            isActive
                              ? isNatal
                                ? 'text-[#f0c76e]'
                                : 'text-red-400'
                              : 'text-zinc-500 group-hover:text-zinc-200'
                          )}
                          aria-hidden="true"
                        />
                        {!collapsed && <span className="flex-1 text-left truncate">{item.label}</span>}
                        {count > 0 && !collapsed && (
                          <span
                            className={cn(
                              'ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                              item.id === 'orders'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : isActive
                                ? isNatal
                                  ? 'bg-[#c9a24a]/22 text-[#f6dfa2]'
                                  : 'bg-red-500/25 text-red-200'
                                : 'bg-white/[0.08] text-zinc-300'
                            )}
                          >
                            {count > 99 ? '99+' : count}
                          </span>
                        )}
                        {count > 0 && collapsed && (
                          <span
                            aria-label={`${count} pendentes`}
                            className={cn(
                              'absolute top-1.5 right-1.5 h-2 w-2 rounded-full',
                              item.id === 'orders' ? 'bg-amber-400' : 'bg-red-400'
                            )}
                          />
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

      {/* Footer Actions */}
      <div
        className={cn(
          'relative z-10 shrink-0 border-t p-2.5 space-y-1',
          isNatal ? 'border-[#c9a24a]/18' : 'border-white/[0.07]'
        )}
      >
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          title={collapsed ? 'Ver cardápio público' : undefined}
          className={cn(
            'flex items-center rounded-xl text-xs font-medium text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100 transition-colors',
            collapsed ? 'justify-center h-10' : 'gap-2.5 h-9 px-3'
          )}
        >
          <LuExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span className="truncate">Cardápio público</span>}
        </Link>
        <button
          type="button"
          onClick={onLogout}
          title={collapsed ? 'Sair do painel' : undefined}
          className={cn(
            'flex w-full items-center rounded-xl text-xs font-medium text-zinc-400 hover:bg-red-500/10 hover:text-red-300 transition-colors cursor-pointer',
            collapsed ? 'justify-center h-10' : 'gap-2.5 h-9 px-3'
          )}
        >
          <LuLogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span className="truncate">Sair do painel</span>}
        </button>
      </div>
    </aside>
  );
}
