'use client';

import { useMemo } from 'react';
import {
  LuArrowRight,
  LuBike,
  LuCalendar,
  LuChefHat,
  LuClock,
  LuReceipt,
  LuShoppingBag,
  LuTrendingUp,
} from 'react-icons/lu';
import { useAdminData } from '@/contexts/AdminDataContext';
import { useSeason } from '@/components/Season';
import {
  buildAdminAnalytics,
  channelLabel,
  formatAdminDate,
  money,
} from '@/utils/adminAnalytics';
import { financialOrderTotal } from '@/utils/financePeriod';
import type { AdminTab } from './layout/navConfig';
import {
  AdminButton,
  Badge,
  EmptyState,
  OrderStatusBadge,
  PageHeader,
  SectionHeader,
  SkeletonCardGrid,
  SkeletonKpiGrid,
  StatCard,
  Surface,
  cn,
} from './ui';
import AdminDataStatus from './AdminDataStatus';

const FLOW_STEPS = [
  { status: 'pendente', label: 'Novos pedidos', tab: 'orders' as const, accent: 'border-amber-500/25 hover:border-amber-400/50 bg-amber-500/[0.06]', countClass: 'text-amber-300' },
  { status: 'preparando', label: 'Na cozinha', tab: 'kitchen' as const, accent: 'border-sky-500/25 hover:border-sky-400/50 bg-sky-500/[0.06]', countClass: 'text-sky-300' },
  { status: 'pronto', label: 'Prontos', tab: 'kitchen' as const, accent: 'border-emerald-500/25 hover:border-emerald-400/50 bg-emerald-500/[0.06]', countClass: 'text-emerald-300' },
  { status: 'em_entrega', label: 'Em entrega', tab: 'deliveries' as const, accent: 'border-violet-500/25 hover:border-violet-400/50 bg-violet-500/[0.06]', countClass: 'text-violet-300' },
];

export default function AdminOverview({
  onNavigate,
}: {
  onNavigate: (tab: AdminTab) => void;
}) {
  const { orders, loading, lastUpdated } = useAdminData();
  const isNatal = useSeason() === 'natal';

  const report = useMemo(
    () => buildAdminAnalytics(orders, { type: 'preset', preset: 'today' }, lastUpdated ?? undefined),
    [orders, lastUpdated]
  );

  const active = useMemo(
    () => orders.filter((order) => !['entregue', 'cancelado'].includes(order.status)),
    [orders]
  );

  const queue = useMemo(
    () => [...active].sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime()),
    [active]
  );

  const todayLabel = formatAdminDate(new Date().toISOString());

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operação"
        title="Visão geral"
        description="Acompanhe o desempenho de hoje e o que precisa de atenção imediata na operação."
      >
        <Badge tone="neutral" className="px-3 py-1.5 text-xs">
          <LuCalendar className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          {todayLabel} · Brasília
        </Badge>
      </PageHeader>

      <AdminDataStatus variant="bar" />

      {loading ? (
        <div className="space-y-6">
          <SkeletonKpiGrid count={4} />
          <SkeletonCardGrid count={2} cols="grid-cols-1 lg:grid-cols-2" />
        </div>
      ) : (
        <>
          {/* KPIs do dia */}
          <section aria-label="Indicadores de hoje" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              label="Faturamento de hoje"
              value={money(report.revenue)}
              sub={`${report.completed} ${report.completed === 1 ? 'pedido concluído' : 'pedidos concluídos'}`}
              tone="emerald"
              icon={<LuTrendingUp />}
            />
            <StatCard
              label="Pedidos recebidos"
              value={report.orders.length}
              sub={`${report.canceled} ${report.canceled === 1 ? 'cancelado' : 'cancelados'} hoje`}
              icon={<LuShoppingBag />}
            />
            <StatCard
              label="Ticket médio"
              value={money(report.ticket)}
              sub="por pedido concluído hoje"
              icon={<LuReceipt />}
            />
            <StatCard
              label="Em atendimento"
              value={active.length}
              sub="inclui abertos de outros dias"
              tone={active.length > 0 ? 'amber' : 'default'}
              icon={<LuClock />}
            />
          </section>

          {/* Hero operacional + Funil de etapas */}
          <Surface
            className={cn(
              'relative overflow-hidden',
              isNatal
                ? 'border-[#c9a24a]/35 bg-gradient-to-br from-[#143326] via-[#10241c] to-[#111216]'
                : 'bg-gradient-to-br from-[#161316] via-[#121216] to-[#111115]'
            )}
          >
            {isNatal && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-5 opacity-75"
                style={{
                  background: "url('/natal/guirlanda-topo.svg') left top / 320px 20px repeat-x",
                }}
              />
            )}
            <div
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full blur-[80px]',
                isNatal ? 'bg-[#d4a853]/18' : 'bg-red-600/12'
              )}
            />
            <div className="relative grid grid-cols-1 xl:grid-cols-12 gap-5 items-center pt-1">
              <div className="xl:col-span-5 space-y-3">
                <p
                  className={cn(
                    'inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]',
                    isNatal ? 'text-[#f2d282]' : 'text-red-400'
                  )}
                >
                  {isNatal && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src="/natal/azevinho.svg" alt="" aria-hidden="true" className="h-4 w-auto" />
                  )}
                  {isNatal ? 'Boas Festas · Operação em andamento' : 'Operação em andamento'}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {active.length
                    ? `${active.length} ${active.length === 1 ? 'pedido ativo' : 'pedidos ativos'} na fila`
                    : 'Tudo em dia por aqui'}
                </h2>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  A central de pedidos, a cozinha e as entregas compartilham as mesmas etapas em tempo real.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <AdminButton variant="primary" onClick={() => onNavigate('orders')}>
                    Abrir pedidos
                    <LuArrowRight className="h-4 w-4" aria-hidden="true" />
                  </AdminButton>
                  <AdminButton variant="secondary" onClick={() => onNavigate('kitchen')}>
                    <LuChefHat className="h-4 w-4" aria-hidden="true" />
                    Cozinha
                  </AdminButton>
                </div>
              </div>

              <div className="xl:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {FLOW_STEPS.map((step) => {
                  const count = active.filter((order) => order.status === step.status).length;
                  return (
                    <button
                      key={step.status}
                      type="button"
                      onClick={() => onNavigate(step.tab)}
                      className={cn(
                        'group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer min-h-[112px]',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/80',
                        step.accent
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-zinc-300">{step.label}</span>
                        <LuArrowRight
                          className="h-3.5 w-3.5 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-white"
                          aria-hidden="true"
                        />
                      </div>
                      <strong className={cn('mt-3 font-display text-3xl font-bold tabular-nums', step.countClass)}>
                        {count}
                      </strong>
                    </button>
                  );
                })}
              </div>
            </div>
          </Surface>

          {/* Colunas inferiores: Fila ativa + Mais vendidos */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Surface className="lg:col-span-7 space-y-4">
              <SectionHeader
                title="Pedidos que aguardam atendimento"
                description="Mais antigos primeiro, independentemente do dia."
                action={
                  <AdminButton variant="ghost" size="sm" onClick={() => onNavigate('orders')}>
                    Ver todos
                    <LuArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </AdminButton>
                }
              />

              {queue.length === 0 ? (
                <EmptyState
                  title="Nenhum pedido em aberto"
                  description="Quando novos pedidos chegarem, eles aparecerão automaticamente aqui."
                />
              ) : (
                <div className="divide-y divide-white/[0.06] -mx-1">
                  {queue.slice(0, 6).map((order) => (
                    <button
                      key={order._id}
                      type="button"
                      onClick={() => onNavigate('orders')}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-white/[0.04] cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-zinc-300">
                          <LuShoppingBag className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-100 truncate">
                            <span className="font-mono text-zinc-400">#{order._id.slice(-6)}</span> ·{' '}
                            {order.cliente?.nome || order.mesa || 'Cliente'}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-500 truncate">
                            {channelLabel(order.tipoEntrega)} · {formatAdminDate(order.data, true)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <strong className="text-sm font-semibold text-white tabular-nums">
                          {money(financialOrderTotal(order))}
                        </strong>
                        <OrderStatusBadge status={order.status} />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </Surface>

            <Surface className="lg:col-span-5 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <SectionHeader
                  title="Mais vendidos hoje"
                  description="Itens de pedidos concluídos no dia."
                  action={
                    <AdminButton
                      variant="ghost"
                      size="icon"
                      aria-label="Abrir relatórios de produtos"
                      onClick={() => onNavigate('reports')}
                    >
                      <LuArrowRight className="h-4 w-4" aria-hidden="true" />
                    </AdminButton>
                  }
                />

                {report.products.length === 0 ? (
                  <EmptyState
                    title="Sem vendas concluídas hoje"
                    description="Os produtos mais pedidos aparecerão aqui assim que entregas forem concluídas."
                  />
                ) : (
                  <ol className="space-y-2.5">
                    {report.products.slice(0, 5).map((product, index) => (
                      <li
                        key={product.name}
                        className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] font-mono text-xs font-bold text-zinc-300">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-zinc-100 truncate">{product.name}</p>
                          <p className="text-xs text-zinc-500">
                            {product.quantity} {product.quantity === 1 ? 'unidade' : 'unidades'}
                          </p>
                        </div>
                        <strong className="text-sm font-semibold text-emerald-400 tabular-nums shrink-0">
                          {money(product.revenue)}
                        </strong>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('deliveries')}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-sm font-medium text-zinc-200 hover:bg-white/[0.06] hover:border-white/[0.15] transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  <LuBike className="h-4 w-4 text-violet-400" aria-hidden="true" />
                  Organizar entregas e entregadores
                </span>
                <LuArrowRight className="h-4 w-4 text-zinc-400" aria-hidden="true" />
              </button>
            </Surface>
          </div>
        </>
      )}
    </div>
  );
}
