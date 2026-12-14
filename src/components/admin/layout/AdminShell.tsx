'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { useAdminData } from '@/contexts/AdminDataContext';
import { useSeason } from '@/components/Season';
import { cn } from '../ui';
import { AdminSidebar, type NavBadges } from './AdminSidebar';
import { AdminTopbar } from './AdminTopbar';
import { AdminMobileNav } from './AdminMobileNav';
import { AdminRealtimeAlerts } from './AdminRealtimeAlerts';
import type { AdminTab } from './navConfig';

const SIDEBAR_STORAGE_KEY = 'docheff_admin_sidebar_collapsed';

export function AdminShell({
  activeTab,
  onSelectTab,
  onLogout,
  children,
}: {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const { orders } = useAdminData();
  const isNatal = useSeason() === 'natal';
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true');
    } catch {
      /* Ignore storage error. */
    }
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        /* Ignore storage error. */
      }
      return next;
    });
  };

  const badges = useMemo<NavBadges>(() => {
    let pendingOrders = 0;
    let kitchenQueue = 0;
    let openTables = 0;
    let activeDeliveries = 0;

    for (const order of orders) {
      if (order.status === 'pendente') pendingOrders += 1;
      if (
        (order.status === 'pendente' || order.status === 'preparando') &&
        order.itens.length > 0
      ) {
        kitchenQueue += 1;
      }
      if (
        order.tipoEntrega === 'local' &&
        order.status !== 'entregue' &&
        order.status !== 'cancelado'
      ) {
        openTables += 1;
      }
      if (
        order.tipoEntrega === 'entrega' &&
        (order.status === 'pronto' || order.status === 'em_entrega')
      ) {
        activeDeliveries += 1;
      }
    }

    return {
      orders: pendingOrders,
      kitchen: kitchenQueue,
      mesas: openTables,
      deliveries: activeDeliveries,
    };
  }, [orders]);

  return (
    <MotionConfig reducedMotion="user">
      <AdminRealtimeAlerts onOpenOrders={() => onSelectTab('orders')}>
        <div
          className={cn(
            'min-h-dvh flex text-zinc-100 transition-colors',
            isNatal ? 'bg-[#080C0A]' : 'bg-[#09090B]'
          )}
        >
          <a
            href="#admin-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:rounded-xl focus:bg-red-600 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
          >
            Pular para o conteúdo principal
          </a>

          <AdminSidebar
            activeTab={activeTab}
            collapsed={collapsed}
            badges={badges}
            onSelectTab={onSelectTab}
            onLogout={onLogout}
          />

          <div
            data-admin-workspace="true"
            className="flex-1 min-w-0 flex flex-col min-h-dvh"
          >
            <AdminTopbar
              activeTab={activeTab}
              collapsed={collapsed}
              pendingOrdersCount={badges.orders ?? 0}
              onToggleCollapse={toggleCollapse}
              onOpenOrders={() => onSelectTab('orders')}
            />

            <main
              id="admin-content"
              tabIndex={-1}
              className="flex-1 w-full max-w-[1440px] mx-auto px-4 py-5 sm:px-6 sm:py-7 lg:px-8 pb-24 lg:pb-10 outline-none"
            >
              {children}
            </main>
          </div>

          <AdminMobileNav
            activeTab={activeTab}
            drawerOpen={drawerOpen}
            badges={badges}
            onSelectTab={onSelectTab}
            onSetDrawerOpen={setDrawerOpen}
            onLogout={onLogout}
          />
        </div>
      </AdminRealtimeAlerts>
    </MotionConfig>
  );
}
