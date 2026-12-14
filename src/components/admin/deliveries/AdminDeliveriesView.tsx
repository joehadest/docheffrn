'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  LuBike,
  LuCircleCheck,
  LuClock,
  LuMapPin,
  LuRefreshCw,
  LuUsers,
} from 'react-icons/lu';
import { useAdminData } from '@/contexts/AdminDataContext';
import type { Pedido } from '@/types/cart';
import { validateCourierInput, type Courier, type CourierInput } from '@/types/delivery';
import { financeDateKey, financialOrderTotal } from '@/utils/financePeriod';
import { useAdminConfirm } from '../useAdminConfirm';
import { matchesOrderSearch, orderElapsedLabel } from '../orderOperations';
import {
  AdminButton,
  AdminSelect,
  Badge,
  EmptyState,
  FieldLabel,
  OrderStatusBadge,
  PageHeader,
  SearchInput,
  SkeletonCardGrid,
  StatCard,
  Surface,
  cn,
} from '../ui';
import { DeliveryDetailModal, formatDeliveryAddress } from './DeliveryDetailModal';
import { CouriersModal } from './CouriersModal';

type DeliveryQueue = 'pronto' | 'em_entrega' | 'entregue';

const money = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const dateTime = (value: string) =>
  new Date(value).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

const paymentLabels: Record<string, string> = {
  dinheiro: 'Dinheiro',
  cartao: 'Cartão',
  pix: 'Pix',
};

const blankCourier: CourierInput = { name: '', phone: '', active: true };
const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

function completedAt(order: Pedido) {
  return (
    [...(order.statusHistory || [])].reverse().find((event) => event.status === 'entregue')?.at ||
    order.data
  );
}

function matchesDeliverySearch(order: Pedido, query: string) {
  if (matchesOrderSearch(order, query)) return true;
  const normalize = (value: string) =>
    value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
  return normalize([formatDeliveryAddress(order), order.deliveryAssignment?.name].join(' ')).includes(
    normalize(query.trim())
  );
}

export function AdminDeliveriesView({ initialOrderId }: { initialOrderId?: string } = {}) {
  const { orders, loading, refreshing, error, refresh, updateOrder } = useAdminData();
  const { confirm, confirmationDialog } = useAdminConfirm();

  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [couriersLoading, setCouriersLoading] = useState(true);
  const [couriersError, setCouriersError] = useState('');
  const [queue, setQueue] = useState<DeliveryQueue>('pronto');
  const [search, setSearch] = useState('');
  const [courierFilter, setCourierFilter] = useState('');
  const [visibleCount, setVisibleCount] = useState(12);
  const [clock, setClock] = useState(() => Date.now());
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');

  const [detailsId, setDetailsId] = useState<string | null>(initialOrderId ?? null);
  const [assignment, setAssignment] = useState('');
  const [couriersOpen, setCouriersOpen] = useState(false);
  const [courierFormOpen, setCourierFormOpen] = useState(false);
  const [editingCourierId, setEditingCourierId] = useState<string | null>(null);
  const [courierDraft, setCourierDraft] = useState<CourierInput>(blankCourier);
  const [savingCourier, setSavingCourier] = useState(false);
  const [courierFormError, setCourierFormError] = useState('');
  const [courierSuccess, setCourierSuccess] = useState('');

  const loadCouriers = useCallback(async () => {
    setCouriersLoading(true);
    setCouriersError('');
    try {
      const response = await fetch('/api/admin/couriers', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || 'Não foi possível carregar os entregadores.');
      }
      setCouriers(result.data);
    } catch (loadError) {
      setCouriersError(errorMessage(loadError, 'Não foi possível carregar os entregadores.'));
    } finally {
      setCouriersLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCouriers();
  }, [loadCouriers]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const deliveryOrders = useMemo(
    () => orders.filter((order) => order.tipoEntrega === 'entrega'),
    [orders]
  );

  // Sync assignment dropdown when deep-linked via initialOrderId
  useEffect(() => {
    if (!detailsId) return;
    const match = deliveryOrders.find((order) => order._id === detailsId);
    if (match) {
      setAssignment(match.deliveryAssignment?.courierId || '');
    }
  }, [detailsId, deliveryOrders]);

  const today = financeDateKey(new Date(clock));
  const ready = useMemo(
    () => deliveryOrders.filter((order) => order.status === 'pronto'),
    [deliveryOrders]
  );
  const inTransit = useMemo(
    () => deliveryOrders.filter((order) => order.status === 'em_entrega'),
    [deliveryOrders]
  );
  const completedToday = useMemo(
    () =>
      deliveryOrders.filter(
        (order) => order.status === 'entregue' && financeDateKey(completedAt(order)) === today
      ),
    [deliveryOrders, today]
  );
  const activeCouriers = useMemo(() => couriers.filter((courier) => courier.active), [couriers]);

  const queueOrders = queue === 'pronto' ? ready : queue === 'em_entrega' ? inTransit : completedToday;

  const filteredOrders = useMemo(
    () =>
      queueOrders
        .filter(
          (order) =>
            matchesDeliverySearch(order, search) &&
            (!courierFilter ||
              (courierFilter === 'unassigned'
                ? !order.deliveryAssignment
                : order.deliveryAssignment?.courierId === courierFilter))
        )
        .sort((a, b) =>
          queue === 'entregue'
            ? new Date(completedAt(b)).getTime() - new Date(completedAt(a)).getTime()
            : new Date(a.data).getTime() - new Date(b.data).getTime()
        ),
    [queueOrders, search, courierFilter, queue]
  );

  const selectedOrder = deliveryOrders.find((order) => order._id === detailsId);
  const canAssign = selectedOrder?.status === 'pronto' || selectedOrder?.status === 'em_entrega';
  const assignmentChanged =
    Boolean(selectedOrder) && assignment !== (selectedOrder?.deliveryAssignment?.courierId || '');

  function changeQueue(next: DeliveryQueue) {
    setQueue(next);
    setVisibleCount(12);
    setActionError('');
  }

  function openDetails(order: Pedido) {
    setDetailsId(order._id);
    setAssignment(order.deliveryAssignment?.courierId || '');
    setActionError('');
  }

  function openCourierManager() {
    setCouriersOpen(true);
    setCourierFormOpen(false);
    setCourierFormError('');
    setCourierSuccess('');
  }

  function editCourier(courier?: Courier) {
    setEditingCourierId(courier?._id || null);
    setCourierDraft(
      courier
        ? { name: courier.name, phone: courier.phone, active: courier.active }
        : { ...blankCourier }
    );
    setCourierFormOpen(true);
    setCourierFormError('');
    setCourierSuccess('');
  }

  async function saveCourier(event: FormEvent) {
    event.preventDefault();
    const validation = validateCourierInput(courierDraft);
    if (validation.error) {
      setCourierFormError(validation.error);
      return;
    }
    setSavingCourier(true);
    setCourierFormError('');
    setCourierSuccess('');
    try {
      const response = await fetch('/api/admin/couriers', {
        method: editingCourierId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...validation.data,
          ...(editingCourierId ? { id: editingCourierId } : {}),
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Não foi possível salvar o entregador.');
      }
      setCouriers((current) =>
        [...current.filter((courier) => courier._id !== result.data._id), result.data].sort(
          (a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name, 'pt-BR')
        )
      );
      setCourierFormOpen(false);
      setCourierSuccess(
        editingCourierId
          ? 'Cadastro do entregador atualizado.'
          : 'Entregador cadastrado e disponível para atribuição.'
      );
    } catch (saveError) {
      setCourierFormError(errorMessage(saveError, 'Não foi possível salvar o entregador.'));
    } finally {
      setSavingCourier(false);
    }
  }

  async function saveAssignment() {
    if (!selectedOrder || !canAssign || !assignmentChanged) return;
    setPendingId(selectedOrder._id);
    setActionError('');
    setSuccess('');
    try {
      await updateOrder(selectedOrder._id, {
        courierId: assignment || null,
        expectedStatus: selectedOrder.status,
      });
      setSuccess(assignment ? 'Entregador atribuído ao pedido.' : 'Atribuição removida.');
      setDetailsId(null);
    } catch (saveError) {
      setActionError(errorMessage(saveError, 'Não foi possível alterar o entregador.'));
    } finally {
      setPendingId(null);
    }
  }

  async function advanceOrder(order: Pedido) {
    if (order.status !== 'pronto' && order.status !== 'em_entrega') return;
    if (order.status === 'pronto' && !order.deliveryAssignment) {
      openDetails(order);
      return;
    }
    const delivered = order.status === 'em_entrega';
    const ok = await confirm({
      title: delivered ? 'Confirmar entrega' : 'Confirmar saída',
      message: delivered
        ? `O pedido #${order._id.slice(-6).toUpperCase()} foi recebido por ${
            order.cliente?.nome || 'este cliente'
          }?`
        : `${order.deliveryAssignment?.name} está saindo com o pedido #${order._id
            .slice(-6)
            .toUpperCase()}?`,
      confirmLabel: delivered ? 'Confirmar entrega' : 'Confirmar saída',
    });
    if (!ok) return;

    setPendingId(order._id);
    setActionError('');
    setSuccess('');
    try {
      await updateOrder(order._id, {
        status: delivered ? 'entregue' : 'em_entrega',
        expectedStatus: order.status,
      });
      setSuccess(
        delivered
          ? 'Entrega concluída. O pedido já está contabilizado nos relatórios.'
          : 'Pedido marcado como em entrega.'
      );
    } catch (saveError) {
      setActionError(errorMessage(saveError, 'Não foi possível atualizar a entrega.'));
    } finally {
      setPendingId(null);
    }
  }

  return (
    <section className="space-y-6">
      {confirmationDialog}

      <PageHeader
        eyebrow="Operação · Logística"
        title="Entregas"
        description="Organize a saída dos pedidos, atribua entregadores e acompanhe cada rota até a conclusão."
      >
        <AdminButton
          variant="secondary"
          disabled={refreshing || couriersLoading}
          onClick={() => {
            void refresh();
            void loadCouriers();
          }}
        >
          <LuRefreshCw
            className={cn('h-4 w-4', (refreshing || couriersLoading) && 'animate-spin')}
            aria-hidden="true"
          />
          Atualizar
        </AdminButton>
        <AdminButton variant="primary" onClick={openCourierManager}>
          <LuUsers className="h-4 w-4" aria-hidden="true" />
          Entregadores
        </AdminButton>
      </PageHeader>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Prontos para sair"
          value={loading ? '—' : ready.length}
          sub={`${ready.filter((order) => !order.deliveryAssignment).length} sem entregador`}
          tone={ready.length > 0 ? 'amber' : 'default'}
          icon={<LuClock />}
        />
        <StatCard
          label="Em entrega"
          value={loading ? '—' : inTransit.length}
          sub="A caminho do cliente"
          tone={inTransit.length > 0 ? 'violet' : 'default'}
          icon={<LuBike />}
        />
        <StatCard
          label="Entregues hoje"
          value={loading ? '—' : completedToday.length}
          sub="Horário de Brasília"
          tone="emerald"
          icon={<LuCircleCheck />}
        />
        <StatCard
          label="Entregadores ativos"
          value={couriersLoading || couriersError ? '—' : activeCouriers.length}
          sub="Disponíveis para atribuição"
          icon={<LuUsers />}
        />
      </div>

      {(error || couriersError || actionError) && !detailsId && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          <span>{actionError || error || couriersError}</span>
          <AdminButton
            size="sm"
            variant="secondary"
            onClick={() => {
              void refresh();
              void loadCouriers();
              setActionError('');
            }}
          >
            Tentar novamente
          </AdminButton>
        </div>
      )}

      {success && (
        <p
          role="status"
          className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          {success}
        </p>
      )}

      {/* Queue tabs + filters */}
      <Surface className="space-y-4">
        <div
          role="group"
          aria-label="Etapas de entrega"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-1"
        >
          {(
            [
              { key: 'pronto', label: 'Prontos para sair', count: ready.length },
              { key: 'em_entrega', label: 'Em entrega', count: inTransit.length },
              { key: 'entregue', label: 'Entregues hoje', count: completedToday.length },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={queue === tab.key}
              onClick={() => changeQueue(tab.key)}
              className={cn(
                'flex items-center justify-between sm:justify-center gap-2 min-h-10 rounded-lg px-3.5 text-xs font-semibold transition-all cursor-pointer',
                queue === tab.key
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-100'
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  'inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums',
                  queue === tab.key ? 'bg-black/25 text-white' : 'bg-white/[0.08] text-zinc-300'
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-6">
            <FieldLabel htmlFor="delivery-search">Buscar entrega</FieldLabel>
            <SearchInput
              id="delivery-search"
              value={search}
              onChange={(v) => {
                setSearch(v);
                setVisibleCount(12);
              }}
              placeholder="Pedido, cliente, bairro ou entregador"
            />
          </div>
          <div className={cn(search || courierFilter ? 'sm:col-span-4' : 'sm:col-span-6')}>
            <FieldLabel htmlFor="delivery-courier-filter">Entregador</FieldLabel>
            <AdminSelect
              id="delivery-courier-filter"
              value={courierFilter}
              onChange={(e) => {
                setCourierFilter(e.target.value);
                setVisibleCount(12);
              }}
            >
              <option value="">Todos os entregadores</option>
              <option value="unassigned">Sem entregador</option>
              {couriers.map((courier) => (
                <option key={courier._id} value={courier._id}>
                  {courier.name}
                  {!courier.active ? ' (inativo)' : ''}
                </option>
              ))}
            </AdminSelect>
          </div>
          {(search || courierFilter) && (
            <div className="sm:col-span-2">
              <AdminButton
                variant="secondary"
                className="w-full"
                onClick={() => {
                  setSearch('');
                  setCourierFilter('');
                  setVisibleCount(12);
                }}
              >
                Limpar
              </AdminButton>
            </div>
          )}
        </div>
      </Surface>

      <p className="text-xs text-zinc-400" aria-live="polite">
        {loading
          ? 'Carregando entregas…'
          : `${filteredOrders.length} ${
              filteredOrders.length === 1 ? 'pedido nesta fila' : 'pedidos nesta fila'
            }`}
        {queue !== 'entregue' && !loading ? ' · mais antigos primeiro' : ''}
      </p>

      {loading ? (
        <SkeletonCardGrid count={6} />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={<LuBike />}
          title="Nenhuma entrega nesta fila"
          description={
            search || courierFilter
              ? 'Nenhuma entrega corresponde aos filtros selecionados.'
              : queue === 'pronto'
              ? 'Os pedidos aparecerão aqui quando a cozinha concluir o preparo.'
              : queue === 'em_entrega'
              ? 'Nenhum pedido em rota no momento.'
              : 'Ainda não há entregas concluídas hoje.'
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredOrders.slice(0, visibleCount).map((order) => (
              <article
                key={order._id}
                className="flex flex-col justify-between gap-3.5 rounded-2xl border border-white/[0.08] bg-[#141418] p-4 hover:border-white/[0.15] transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-white">
                      #{order._id.slice(-6).toUpperCase()}
                    </span>
                    <OrderStatusBadge status={order.status} />
                  </div>

                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100">
                      {order.cliente?.nome || 'Cliente não informado'}
                    </h2>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-zinc-400 tabular-nums">
                      <LuClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {queue === 'entregue'
                        ? `Concluído em ${dateTime(completedAt(order))}`
                        : orderElapsedLabel(order.data, clock)}
                    </p>
                  </div>

                  <div className="flex items-start gap-2 rounded-xl border border-white/[0.06] bg-[#0D0D11] p-3 text-xs text-zinc-300">
                    <LuMapPin className="h-4 w-4 shrink-0 text-red-400 mt-0.5" aria-hidden="true" />
                    <p className="leading-relaxed">{formatDeliveryAddress(order)}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-zinc-300">
                      <LuBike className="h-4 w-4 text-violet-400 shrink-0" aria-hidden="true" />
                      <strong className="font-medium">
                        {order.deliveryAssignment?.name || 'Aguardando entregador'}
                      </strong>
                    </span>
                    {!order.deliveryAssignment && queue === 'pronto' && (
                      <Badge tone="amber">Sem entregador</Badge>
                    )}
                  </div>

                  <dl className="grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-[#101014] p-2.5 text-xs">
                    <div>
                      <dt className="text-[10px] uppercase text-zinc-500">Total</dt>
                      <dd className="font-semibold text-white tabular-nums mt-0.5">
                        {money(financialOrderTotal(order))}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase text-zinc-500">Taxa</dt>
                      <dd className="font-medium text-zinc-300 tabular-nums mt-0.5">
                        {money(order.endereco?.deliveryFee || 0)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase text-zinc-500">Pagto</dt>
                      <dd className="font-medium text-zinc-300 truncate mt-0.5">
                        {paymentLabels[order.formaPagamento] || order.formaPagamento || '—'}
                      </dd>
                    </div>
                  </dl>

                  {order.observacoes && (
                    <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                      <strong>Obs.:</strong> {order.observacoes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]">
                  <AdminButton
                    variant="secondary"
                    size="sm"
                    className={cn(queue === 'entregue' ? 'w-full' : 'flex-1')}
                    disabled={!!pendingId}
                    onClick={() => openDetails(order)}
                  >
                    {queue === 'entregue' ? 'Ver detalhes' : 'Detalhes / Entregador'}
                  </AdminButton>
                  {queue !== 'entregue' && (
                    <AdminButton
                      variant="primary"
                      size="sm"
                      className="flex-1"
                      disabled={!!pendingId}
                      loading={pendingId === order._id}
                      onClick={() => void advanceOrder(order)}
                    >
                      {queue === 'em_entrega'
                        ? 'Confirmar entrega'
                        : order.deliveryAssignment
                        ? 'Saiu para entrega'
                        : 'Atribuir entregador'}
                    </AdminButton>
                  )}
                </div>
              </article>
            ))}
          </div>

          {filteredOrders.length > visibleCount && (
            <div className="flex justify-center pt-2">
              <AdminButton
                variant="secondary"
                onClick={() => setVisibleCount((count) => count + 12)}
              >
                Mostrar mais {Math.min(12, filteredOrders.length - visibleCount)} entregas
              </AdminButton>
            </div>
          )}
        </>
      )}

      {queue === 'entregue' && (
        <p className="text-xs text-zinc-500">
          Pedidos antigos sem histórico de conclusão são contabilizados pela data do pedido.
        </p>
      )}

      <AnimatePresence>
        {selectedOrder && (
          <DeliveryDetailModal
            key={selectedOrder._id}
            order={selectedOrder}
            activeCouriers={activeCouriers}
            couriersLoading={couriersLoading}
            couriersError={couriersError}
            assignment={assignment}
            assignmentChanged={assignmentChanged}
            pending={Boolean(pendingId)}
            actionError={actionError}
            onChangeAssignment={setAssignment}
            onSaveAssignment={() => void saveAssignment()}
            onClose={() => {
              if (!pendingId) {
                setDetailsId(null);
                setActionError('');
              }
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {couriersOpen && (
          <CouriersModal
            couriers={couriers}
            inTransitOrders={inTransit}
            couriersLoading={couriersLoading}
            couriersError={couriersError}
            courierFormOpen={courierFormOpen}
            editingCourierId={editingCourierId}
            courierDraft={courierDraft}
            savingCourier={savingCourier}
            courierFormError={courierFormError}
            courierSuccess={courierSuccess}
            onStartEdit={editCourier}
            onCancelForm={() => setCourierFormOpen(false)}
            onChangeDraft={setCourierDraft}
            onSubmitForm={(e) => void saveCourier(e)}
            onRetryLoad={() => void loadCouriers()}
            onClose={() => {
              if (!savingCourier) setCouriersOpen(false);
            }}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
