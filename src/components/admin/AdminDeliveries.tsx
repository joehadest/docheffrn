'use client';

import { AdminDeliveriesView } from './deliveries/AdminDeliveriesView';

export default function AdminDeliveries({ initialOrderId }: { initialOrderId?: string } = {}) {
  return <AdminDeliveriesView initialOrderId={initialOrderId} />;
}
