'use client';

import { AdminOrdersView } from './admin/orders/AdminOrdersView';

export default function AdminOrders({
  onOpenDeliveries,
}: {
  onOpenDeliveries?: (orderId?: string) => void;
}) {
  return <AdminOrdersView onOpenDeliveries={onOpenDeliveries} />;
}
