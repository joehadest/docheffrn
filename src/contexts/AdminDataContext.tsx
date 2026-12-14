'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import type { Pedido } from '@/types/cart';
import type { FinancePeriod } from '@/utils/financePeriod';
import { getRestaurantStatus, type BusinessHoursConfig } from '@/utils/timeUtils';

export type AdminOrderUpdate = {
  status?: Pedido['status'];
  courierId?: string | null;
  expectedStatus?: Pedido['status'];
  cancelReason?: string;
};

export type AdminRealtimeAlert = {
  key: string;
  title: string;
  message: string;
  orderId?: string;
  kind: 'new-order' | 'receipt';
};

type AdminData = {
  orders: Pedido[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  lastUpdated: Date | null;
  sseConnected: boolean;
  storeOpen: boolean | null;
  latestAlert: AdminRealtimeAlert | null;
  dismissAlert: () => void;
  refresh: () => Promise<void>;
  refreshStoreStatus: () => Promise<void>;
  updateOrder: (id: string, updates: AdminOrderUpdate) => Promise<void>;
  upsertOrder: (order: Pedido) => void;
  removeOrderLocal: (id: string) => void;
  financialPeriod: FinancePeriod;
  setFinancialPeriod: (period: FinancePeriod) => void;
};

const Context = createContext<AdminData | null>(null);

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [orders, setOrders] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const [businessHours, setBusinessHours] = useState<BusinessHoursConfig | null>(null);
  const [storeOpen, setStoreOpen] = useState<boolean | null>(null);
  const [latestAlert, setLatestAlert] = useState<AdminRealtimeAlert | null>(null);
  const [financialPeriod, setFinancialPeriod] = useState<FinancePeriod>({ type: 'preset', preset: 'today' });

  const pending = useRef<Promise<void> | null>(null);
  const revision = useRef(0);
  const mounted = useRef(true);
  const firstLoadRef = useRef(true);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const alertedOrderIdsRef = useRef<Set<string>>(new Set());

  const dismissAlert = useCallback(() => setLatestAlert(null), []);

  const refreshStoreStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/settings', { cache: 'no-store' });
      const data = await res.json();
      if (mounted.current && res.ok && data?.success && data?.data?.businessHours) {
        const hours = data.data.businessHours as BusinessHoursConfig;
        setBusinessHours(hours);
        setStoreOpen(getRestaurantStatus(hours).isOpen);
      }
    } catch {
      /* Preserve last known store status on transient network failure. */
    }
  }, []);

  useEffect(() => {
    if (!businessHours) return;
    setStoreOpen(getRestaurantStatus(businessHours).isOpen);
    const interval = window.setInterval(() => {
      setStoreOpen(getRestaurantStatus(businessHours).isOpen);
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [businessHours]);

  const refresh = useCallback((): Promise<void> => {
    if (pending.current) return pending.current;
    const version = revision.current;
    setRefreshing(true);

    const request = (async () => {
      try {
        const res = await fetch(`/api/pedidos?ts=${Date.now()}`, { cache: 'no-store' });
        if (res.status === 401) {
          router.replace('/admin/login');
          return;
        }
        const result = await res.json();
        if (!res.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error('Não foi possível atualizar os pedidos.');
        }

        if (mounted.current && version === revision.current) {
          const fetched: Pedido[] = result.data;
          setOrders(fetched);
          setLastUpdated(new Date());
          setError(null);

          if (firstLoadRef.current) {
            firstLoadRef.current = false;
            const newest = fetched[0];
            if (newest) {
              const created = new Date(newest.data).getTime();
              const oneMinuteAgo = Date.now() - 60_000;
              if (
                Number.isFinite(created) &&
                created > oneMinuteAgo &&
                newest.status === 'pendente' &&
                !alertedOrderIdsRef.current.has(newest._id)
              ) {
                alertedOrderIdsRef.current.add(newest._id);
                setLatestAlert({
                  key: `new-${newest._id}-${Date.now()}`,
                  title: 'Novo pedido recebido!',
                  message: `Pedido #${newest._id.slice(-6)} · ${newest.cliente?.nome || newest.mesa || 'Cliente'}`,
                  orderId: newest._id,
                  kind: 'new-order',
                });
              }
            }
          } else {
            const incoming = fetched.filter(
              (order) =>
                !knownOrderIdsRef.current.has(order._id) &&
                !alertedOrderIdsRef.current.has(order._id) &&
                order.status === 'pendente'
            );
            if (incoming.length > 0) {
              incoming.forEach((order) => alertedOrderIdsRef.current.add(order._id));
              setLatestAlert({
                key: `batch-${incoming[0]._id}-${Date.now()}`,
                title: incoming.length === 1 ? 'Novo pedido recebido!' : `${incoming.length} novos pedidos recebidos!`,
                message:
                  incoming.length === 1
                    ? `Pedido #${incoming[0]._id.slice(-6)} · ${incoming[0].cliente?.nome || incoming[0].mesa || 'Cliente'}`
                    : `Pedidos #${incoming.map((o) => o._id.slice(-6)).slice(0, 3).join(', ')} aguardando atendimento.`,
                orderId: incoming[0]._id,
                kind: 'new-order',
              });
            }
          }
          knownOrderIdsRef.current = new Set(fetched.map((o) => o._id));
        }
      } catch (failure) {
        if (mounted.current) {
          setError(failure instanceof Error ? failure.message : 'Falha de conexão. Tente novamente.');
        }
      } finally {
        if (mounted.current) {
          setLoading(false);
          setRefreshing(false);
        }
        pending.current = null;
      }
    })();

    pending.current = request;
    return request;
  }, [router]);

  const upsertOrder = useCallback((order: Pedido) => {
    revision.current += 1;
    knownOrderIdsRef.current.add(order._id);
    setOrders((prev) => {
      const exists = prev.some((item) => item._id === order._id);
      return exists ? prev.map((item) => (item._id === order._id ? order : item)) : [order, ...prev];
    });
  }, []);

  const removeOrderLocal = useCallback((id: string) => {
    revision.current += 1;
    setOrders((prev) => prev.filter((item) => item._id !== id));
  }, []);

  const updateOrder = useCallback(
    async (id: string, updates: AdminOrderUpdate) => {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (res.status === 401) {
        router.replace('/admin/login');
        throw new Error('Sua sessão expirou. Entre novamente.');
      }
      const result = await res.json();
      if (!res.ok || !result.success) {
        await refresh();
        throw new Error(result.message || 'Não foi possível atualizar o pedido.');
      }
      revision.current += 1;
      if (result.data) {
        setOrders((previous) => previous.map((order) => (order._id === id ? result.data : order)));
      }
      if (pending.current) await pending.current;
      await refresh();
    },
    [refresh, router]
  );

  useEffect(() => {
    mounted.current = true;
    void refresh();
    void refreshStoreStatus();

    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 30_000);

    const resume = () => {
      if (!document.hidden) void refresh();
    };

    const clientId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `admin-data-${crypto.randomUUID()}`
        : `admin-data-${Math.random().toString(36).slice(2)}`;

    const stream = new EventSource(`/api/ws?clientId=${clientId}`);

    stream.onopen = () => {
      if (mounted.current) setSseConnected(true);
    };

    stream.onerror = () => {
      if (mounted.current) setSseConnected(false);
    };

    stream.onmessage = async (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload?.type === 'connected') {
          if (mounted.current) setSseConnected(true);
          return;
        }
        if (payload?.type === 'ping') return;

        if (payload?.type === 'novo-pedido' && payload.pedidoId) {
          const res = await fetch(`/api/pedidos?id=${encodeURIComponent(payload.pedidoId)}&ts=${Date.now()}`, {
            cache: 'no-store',
          });
          const single = await res.json();
          if (mounted.current && single?.success && single.data) {
            const incomingOrder: Pedido = single.data;
            knownOrderIdsRef.current.add(incomingOrder._id);
            setOrders((prev) => [incomingOrder, ...prev.filter((p) => p._id !== incomingOrder._id)]);
            setLastUpdated(new Date());
            if (!alertedOrderIdsRef.current.has(incomingOrder._id)) {
              alertedOrderIdsRef.current.add(incomingOrder._id);
              setLatestAlert({
                key: `sse-new-${incomingOrder._id}-${Date.now()}`,
                title: 'Novo pedido recebido!',
                message: `Pedido #${String(incomingOrder._id).slice(-6)} · ${incomingOrder.cliente?.nome || incomingOrder.mesa || 'Cliente'}`,
                orderId: incomingOrder._id,
                kind: 'new-order',
              });
            }
          } else {
            void refresh();
          }
          return;
        }

        if (payload?.type === 'comprovante-enviado' && payload.pedidoId) {
          const res = await fetch(`/api/pedidos?id=${encodeURIComponent(payload.pedidoId)}&ts=${Date.now()}`, {
            cache: 'no-store',
          });
          const single = await res.json();
          if (mounted.current && single?.success && single.data) {
            const updatedOrder: Pedido = single.data;
            setOrders((prev) => prev.map((p) => (p._id === updatedOrder._id ? updatedOrder : p)));
            setLastUpdated(new Date());
            setLatestAlert({
              key: `sse-receipt-${updatedOrder._id}-${Date.now()}`,
              title: 'Comprovante PIX recebido',
              message: `Comprovante anexado ao pedido #${String(updatedOrder._id).slice(-6)} · ${updatedOrder.cliente?.nome || 'Cliente'}`,
              orderId: updatedOrder._id,
              kind: 'receipt',
            });
          } else {
            void refresh();
          }
          return;
        }

        void refresh();
      } catch {
        /* Ignore malformed keep-alive frames. */
      }
    };

    window.addEventListener('focus', resume);
    document.addEventListener('visibilitychange', resume);

    return () => {
      mounted.current = false;
      window.clearInterval(timer);
      stream.close();
      window.removeEventListener('focus', resume);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [refresh, refreshStoreStatus]);

  const value = useMemo<AdminData>(
    () => ({
      orders,
      loading,
      refreshing,
      error,
      lastUpdated,
      sseConnected,
      storeOpen,
      latestAlert,
      dismissAlert,
      refresh,
      refreshStoreStatus,
      updateOrder,
      upsertOrder,
      removeOrderLocal,
      financialPeriod,
      setFinancialPeriod,
    }),
    [
      orders,
      loading,
      refreshing,
      error,
      lastUpdated,
      sseConnected,
      storeOpen,
      latestAlert,
      dismissAlert,
      refresh,
      refreshStoreStatus,
      updateOrder,
      upsertOrder,
      removeOrderLocal,
      financialPeriod,
    ]
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useAdminData() {
  const data = useContext(Context);
  if (!data) throw new Error('useAdminData precisa de AdminDataProvider.');
  return data;
}
