'use client';

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AdminDataProvider } from '@/contexts/AdminDataContext';
import { AdminShell } from '@/components/admin/layout/AdminShell';
import type { AdminTab } from '@/components/admin/layout/navConfig';
import AdminOverview from '@/components/admin/AdminOverview';
import AdminOrders from '@/components/AdminOrders';
import AdminKitchen from '@/components/admin/AdminKitchen';
import AdminMesas from '@/components/AdminMesas';
import AdminDeliveries from '@/components/admin/AdminDeliveries';
import AdminMenu from '@/components/AdminMenu';
import AdminCustomers from '@/components/admin/AdminCustomers';
import AdminFinanceiro from '@/components/AdminFinanceiro';
import AdminReports from '@/components/admin/AdminReports';
import AdminSettings from '@/components/AdminSettings';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [deliveryTargetOrderId, setDeliveryTargetOrderId] = useState<string | undefined>(undefined);

  const handleLogout = useCallback(() => {
    router.push('/admin/logout');
  }, [router]);

  const handleSelectTab = useCallback((tab: AdminTab) => {
    if (tab !== 'deliveries') setDeliveryTargetOrderId(undefined);
    setActiveTab(tab);
  }, []);

  const handleOpenDeliveries = useCallback((orderId?: string) => {
    setDeliveryTargetOrderId(orderId);
    setActiveTab('deliveries');
  }, []);

  return (
    <AdminDataProvider>
      <AdminShell
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onLogout={handleLogout}
      >
        {activeTab === 'overview' && <AdminOverview onNavigate={handleSelectTab} />}
        {activeTab === 'orders' && <AdminOrders onOpenDeliveries={handleOpenDeliveries} />}
        {activeTab === 'kitchen' && <AdminKitchen />}
        {activeTab === 'mesas' && <AdminMesas />}
        {activeTab === 'deliveries' && (
          <AdminDeliveries
            key={deliveryTargetOrderId || 'deliveries-default'}
            initialOrderId={deliveryTargetOrderId}
          />
        )}
        {activeTab === 'menu' && <AdminMenu />}
        {activeTab === 'customers' && <AdminCustomers />}
        {activeTab === 'financeiro' && <AdminFinanceiro />}
        {activeTab === 'reports' && <AdminReports />}
        {activeTab === 'settings' && <AdminSettings />}
      </AdminShell>
    </AdminDataProvider>
  );
}
