'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  LuClock,
  LuDownload,
  LuExternalLink,
  LuHistory,
  LuMapPin,
  LuUser,
  LuUsers,
} from 'react-icons/lu';
import { useAdminData } from '@/contexts/AdminDataContext';
import {
  buildCustomers,
  channelLabel,
  csvDocument,
  formatAdminDate,
  money,
  normalizedText,
} from '@/utils/adminAnalytics';
import { financialOrderTotal } from '@/utils/financePeriod';
import AdminDataStatus from './AdminDataStatus';
import { downloadCSV } from './downloadCSV';
import {
  AdminButton,
  AdminModal,
  AdminSelect,
  EmptyState,
  FieldLabel,
  OrderStatusBadge,
  PageHeader,
  Pagination,
  SearchInput,
  SkeletonKpiGrid,
  SkeletonTable,
  StatCard,
  Surface,
} from './ui';

const PAGE_SIZE = 25;
const HISTORY_PAGE_SIZE = 10;

export default function AdminCustomers() {
  const { orders, loading, lastUpdated } = useAdminData();
  const { customers, unidentified } = useMemo(() => buildCustomers(orders), [orders]);

  const [query, setQuery] = useState('');
  const [segment, setSegment] = useState<'all' | 'first' | 'repeat' | 'inactive'>('all');
  const [sort, setSort] = useState<'recent' | 'spent' | 'orders'>('recent');
  const [page, setPage] = useState(1);
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [historyPage, setHistoryPage] = useState(1);

  const selectedCustomer = customers.find((customer) => customer.phone === selectedPhone);
  const now = lastUpdated?.getTime() || Date.now();

  const repeatCount = useMemo(
    () => customers.filter((c) => c.completed > 1).length,
    [customers]
  );
  const inactiveCount = useMemo(
    () => customers.filter((c) => now - new Date(c.lastOrder).getTime() > 30 * 86_400_000).length,
    [customers, now]
  );

  const filtered = useMemo(() => {
    const normalizedQuery = normalizedText(query);
    const digitsQuery = query.replace(/\D/g, '');
    return customers
      .filter((customer) => {
        const matches =
          normalizedText(`${customer.name} ${customer.phone}`).includes(normalizedQuery) ||
          (Boolean(digitsQuery) && customer.phone.includes(digitsQuery));
        if (!matches) return false;
        if (segment === 'repeat') return customer.completed > 1;
        if (segment === 'first') return customer.completed === 1;
        if (segment === 'inactive') {
          return now - new Date(customer.lastOrder).getTime() > 30 * 86_400_000;
        }
        return true;
      })
      .sort((a, b) =>
        sort === 'spent'
          ? b.spent - a.spent
          : sort === 'orders'
          ? b.orders.length - a.orders.length
          : new Date(b.lastOrder).getTime() - new Date(a.lastOrder).getTime()
      );
  }, [customers, query, segment, sort, now]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedCustomers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const exportCustomers = () => {
    downloadCSV(
      'clientes.csv',
      csvDocument([
        [
          'Nome',
          'Telefone',
          'Pedidos',
          'Concluídos',
          'Total em pedidos concluídos (R$)',
          'Primeiro pedido',
          'Último pedido',
        ],
        ...filtered.map((customer) => [
          customer.name,
          customer.phone,
          customer.orders.length,
          customer.completed,
          customer.spent.toFixed(2).replace('.', ','),
          formatAdminDate(customer.firstOrder),
          formatAdminDate(customer.lastOrder),
        ]),
      ])
    );
  };

  const historyTotalPages = selectedCustomer
    ? Math.max(1, Math.ceil(selectedCustomer.orders.length / HISTORY_PAGE_SIZE))
    : 1;
  const safeHistoryPage = Math.min(historyPage, historyTotalPages);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gestão · Relacionamento"
        title="Clientes"
        description="Conheça quem compra com você, identifique recorrentes e consulte o histórico de atendimento."
      >
        <AdminButton
          variant="secondary"
          disabled={filtered.length === 0}
          onClick={exportCustomers}
        >
          <LuDownload className="h-4 w-4" aria-hidden="true" />
          Exportar CSV
        </AdminButton>
      </PageHeader>

      <AdminDataStatus variant="bar" />

      {loading ? (
        <div className="space-y-5">
          <SkeletonKpiGrid count={3} />
          <SkeletonTable rows={5} />
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Clientes identificados"
              value={customers.length}
              sub="agrupados pelo telefone"
              icon={<LuUsers />}
            />
            <StatCard
              label="Clientes recorrentes"
              value={repeatCount}
              sub="mais de uma compra concluída"
              tone="emerald"
              icon={<LuUser />}
            />
            <StatCard
              label="Sem pedidos há 30 dias"
              value={inactiveCount}
              sub="considera a data do último pedido"
              tone={inactiveCount > 0 ? 'amber' : 'default'}
              icon={<LuClock />}
            />
          </section>

          <Surface>
            <div
              aria-label="Filtros de clientes"
              className="grid grid-cols-1 md:grid-cols-12 gap-3"
            >
              <div className="md:col-span-6">
                <FieldLabel htmlFor="customer-query">Buscar cliente</FieldLabel>
                <SearchInput
                  id="customer-query"
                  value={query}
                  onChange={(v) => {
                    setQuery(v);
                    setPage(1);
                  }}
                  placeholder="Nome ou telefone"
                />
              </div>
              <div className="md:col-span-3">
                <FieldLabel htmlFor="customer-segment">Perfil</FieldLabel>
                <AdminSelect
                  id="customer-segment"
                  value={segment}
                  onChange={(e) => {
                    setSegment(e.target.value as typeof segment);
                    setPage(1);
                  }}
                >
                  <option value="all">Todos os clientes</option>
                  <option value="first">Uma compra concluída</option>
                  <option value="repeat">Recorrentes</option>
                  <option value="inactive">Sem pedidos há 30 dias</option>
                </AdminSelect>
              </div>
              <div className="md:col-span-3">
                <FieldLabel htmlFor="customer-sort">Ordenar por</FieldLabel>
                <AdminSelect
                  id="customer-sort"
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value as typeof sort);
                    setPage(1);
                  }}
                >
                  <option value="recent">Pedido mais recente</option>
                  <option value="spent">Maior valor em compras</option>
                  <option value="orders">Mais pedidos</option>
                </AdminSelect>
              </div>
            </div>
            <p className="mt-3 text-xs text-zinc-500">
              Base formada pelo histórico de pedidos.
              {unidentified > 0
                ? ` ${unidentified} pedido(s) sem telefone válido não foram agrupados.`
                : ''}
            </p>
          </Surface>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<LuUsers />}
              title="Nenhum cliente encontrado"
              description="Ajuste os filtros ou aguarde novos pedidos identificados por telefone."
            />
          ) : (
            <Surface padded={false} className="overflow-hidden">
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <caption className="sr-only">Clientes filtrados e histórico de compras</caption>
                  <thead>
                    <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-500">
                      <th className="px-5 py-3.5">Cliente</th>
                      <th className="px-5 py-3.5">Pedidos</th>
                      <th className="px-5 py-3.5">Compras concluídas</th>
                      <th className="px-5 py-3.5">Último pedido</th>
                      <th className="px-5 py-3.5 text-right">
                        <span className="sr-only">Ações</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-sm">
                    {paginatedCustomers.map((customer) => (
                      <tr key={customer.phone} className="hover:bg-white/[0.025] transition-colors">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-white">{customer.name}</p>
                          <p className="text-xs font-mono text-zinc-500 mt-0.5">{customer.phone}</p>
                        </td>
                        <td className="px-5 py-3.5 tabular-nums">
                          <p className="font-medium text-zinc-100">{customer.orders.length}</p>
                          <p className="text-xs text-zinc-500">{customer.completed} concluídos</p>
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-emerald-400 tabular-nums">
                          {money(customer.spent)}
                        </td>
                        <td className="px-5 py-3.5 text-zinc-300 tabular-nums">
                          {formatAdminDate(customer.lastOrder)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <AdminButton
                            size="sm"
                            variant="secondary"
                            aria-label={`Ver histórico de ${customer.name}`}
                            onClick={() => {
                              setSelectedPhone(customer.phone);
                              setHistoryPage(1);
                            }}
                          >
                            <LuHistory className="h-3.5 w-3.5" aria-hidden="true" />
                            Ver histórico
                          </AdminButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <ul className="md:hidden divide-y divide-white/[0.06]">
                {paginatedCustomers.map((customer) => (
                  <li key={customer.phone} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{customer.name}</p>
                        <p className="text-xs font-mono text-zinc-500 mt-0.5">{customer.phone}</p>
                      </div>
                      <strong className="text-sm font-bold text-emerald-400 tabular-nums shrink-0">
                        {money(customer.spent)}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>
                        {customer.orders.length} pedidos ({customer.completed} concluídos)
                      </span>
                      <span className="tabular-nums">
                        Último: {formatAdminDate(customer.lastOrder)}
                      </span>
                    </div>
                    <AdminButton
                      size="sm"
                      variant="secondary"
                      className="w-full"
                      aria-label={`Ver histórico de ${customer.name}`}
                      onClick={() => {
                        setSelectedPhone(customer.phone);
                        setHistoryPage(1);
                      }}
                    >
                      <LuHistory className="h-3.5 w-3.5" aria-hidden="true" />
                      Ver histórico completo
                    </AdminButton>
                  </li>
                ))}
              </ul>

              <Pagination
                page={safePage}
                totalPages={totalPages}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
                itemLabel="clientes"
              />
            </Surface>
          )}
        </>
      )}

      {/* Customer History Modal */}
      <AnimatePresence>
        {selectedCustomer && (
          <AdminModal
            key={selectedCustomer.phone}
            id="customer-detail-title"
            eyebrow="Perfil do cliente"
            title={selectedCustomer.name}
            description={`Histórico associado ao telefone ${selectedCustomer.phone}`}
            icon={<LuUser />}
            onClose={() => setSelectedPhone(null)}
            size="wide"
            footer={
              <AdminButton variant="secondary" onClick={() => setSelectedPhone(null)}>
                Fechar histórico
              </AdminButton>
            }
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-3.5">
                  <span className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Compras concluídas
                  </span>
                  <strong className="mt-1 block font-display text-xl font-bold text-white tabular-nums">
                    {selectedCustomer.completed}
                  </strong>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-3.5">
                  <span className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Valor em compras
                  </span>
                  <strong className="mt-1 block font-display text-xl font-bold text-emerald-400 tabular-nums">
                    {money(selectedCustomer.spent)}
                  </strong>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-3.5">
                  <span className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Ticket médio
                  </span>
                  <strong className="mt-1 block font-display text-xl font-bold text-white tabular-nums">
                    {money(
                      selectedCustomer.completed
                        ? selectedCustomer.spent / selectedCustomer.completed
                        : 0
                    )}
                  </strong>
                </div>
              </div>

              {selectedCustomer.lastAddress?.address && (
                <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400 mb-1.5">
                    <LuMapPin className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
                    Último endereço informado
                  </h3>
                  <p className="text-sm text-zinc-200">
                    {selectedCustomer.lastAddress.address.street},{' '}
                    {selectedCustomer.lastAddress.address.number} ·{' '}
                    {selectedCustomer.lastAddress.address.neighborhood}
                    {selectedCustomer.lastAddress.address.complement
                      ? ` · ${selectedCustomer.lastAddress.address.complement}`
                      : ''}
                  </p>
                </section>
              )}

              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-white">Histórico de pedidos</h3>
                {selectedCustomer.orders
                  .slice(
                    (safeHistoryPage - 1) * HISTORY_PAGE_SIZE,
                    safeHistoryPage * HISTORY_PAGE_SIZE
                  )
                  .map((order) => (
                    <details
                      key={order._id}
                      className="group rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4"
                    >
                      <summary className="flex flex-wrap items-center justify-between gap-2 cursor-pointer list-none">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <strong className="font-mono text-sm font-bold text-white">
                              #{order._id.slice(-6)}
                            </strong>
                            <span className="text-sm font-semibold text-emerald-400 tabular-nums">
                              {money(financialOrderTotal(order))}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-zinc-400">
                            {formatAdminDate(order.data, true)} · {channelLabel(order.tipoEntrega)}
                          </p>
                        </div>
                        <OrderStatusBadge status={order.status} />
                      </summary>

                      <div className="mt-3 pt-3 border-t border-white/[0.07] space-y-2 text-xs">
                        <ul className="space-y-1 text-zinc-300">
                          {order.itens.map((item, index) => (
                            <li key={index}>
                              <strong className="text-zinc-100">{item.quantidade}×</strong>{' '}
                              {item.nome}
                              {item.size ? ` (${item.size})` : ''}
                              {item.observacao && (
                                <span className="block text-amber-300 pl-4">
                                  Obs.: {item.observacao}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                        <p className="text-zinc-400">
                          Pagamento: {order.formaPagamento || 'Não informado'}
                        </p>
                        <a
                          target="_blank"
                          rel="noopener noreferrer"
                          href={`/admin/print/${encodeURIComponent(order._id)}`}
                          className="inline-flex items-center gap-1.5 font-medium text-sky-300 hover:text-sky-200 underline"
                        >
                          Abrir impressão do pedido
                          <LuExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </details>
                  ))}
              </div>

              {selectedCustomer.orders.length > HISTORY_PAGE_SIZE && (
                <div className="rounded-xl border border-white/[0.07] bg-[#0E0E12]">
                  <Pagination
                    page={safeHistoryPage}
                    totalPages={historyTotalPages}
                    totalItems={selectedCustomer.orders.length}
                    pageSize={HISTORY_PAGE_SIZE}
                    onPageChange={setHistoryPage}
                    itemLabel="pedidos"
                  />
                </div>
              )}
            </div>
          </AdminModal>
        )}
      </AnimatePresence>
    </div>
  );
}
