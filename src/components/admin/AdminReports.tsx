'use client';

import { useMemo, useState } from 'react';
import {
  LuChartColumn,
  LuCircleX,
  LuDownload,
  LuReceipt,
  LuShoppingBag,
  LuTrendingUp,
} from 'react-icons/lu';
import { useAdminData } from '@/contexts/AdminDataContext';
import {
  buildAdminAnalytics,
  channelLabel,
  csvDocument,
  formatAdminDate,
  money,
  paymentLabel,
  statusLabel,
} from '@/utils/adminAnalytics';
import { financialOrderTotal, financePeriodLabel } from '@/utils/financePeriod';
import AdminDataStatus from './AdminDataStatus';
import FinancePeriodFilter from './FinancePeriodFilter';
import { downloadCSV } from './downloadCSV';
import {
  AdminButton,
  AdminSelect,
  ChannelBadge,
  EmptyState,
  OrderStatusBadge,
  PageHeader,
  Pagination,
  SectionHeader,
  SkeletonKpiGrid,
  SkeletonTable,
  StatCard,
  Surface,
} from './ui';

const PAGE_SIZE = 25;

export default function AdminReports() {
  const {
    orders,
    loading,
    financialPeriod: period,
    setFinancialPeriod,
    lastUpdated,
  } = useAdminData();

  const report = useMemo(
    () => buildAdminAnalytics(orders, period, lastUpdated ?? undefined),
    [orders, period, lastUpdated]
  );

  const [exportType, setExportType] = useState<'orders' | 'daily' | 'products' | 'payments'>('orders');
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(report.orders.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedOrders = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return report.orders.slice(start, start + PAGE_SIZE);
  }, [report.orders, safePage]);

  const chartDays = report.daily.slice(-14);
  const maxRevenue = Math.max(1, ...chartDays.map((day) => day.revenue));

  const peakHours = useMemo(
    () => [...report.hours].sort((a, b) => b.count - a.count).filter((h) => h.count > 0).slice(0, 5),
    [report.hours]
  );
  const maxHourCount = Math.max(1, ...peakHours.map((h) => h.count));

  const exportReport = () => {
    let rows: (string | number)[][];
    if (exportType === 'products') {
      rows = [
        ['Produto / tamanho', 'Quantidade', 'Valor dos itens (R$)'],
        ...report.products.map((product) => [
          product.name,
          product.quantity,
          product.revenue.toFixed(2).replace('.', ','),
        ]),
      ];
    } else if (exportType === 'daily') {
      rows = [
        ['Dia', 'Pedidos concluídos', 'Faturamento (R$)'],
        ...report.daily.map((day) => [
          day.label.split('-').reverse().join('/'),
          day.count,
          day.revenue.toFixed(2).replace('.', ','),
        ]),
      ];
    } else if (exportType === 'payments') {
      rows = [
        ['Forma de pagamento declarada', 'Pedidos concluídos', 'Faturamento (R$)'],
        ...report.payments.map((payment) => [
          payment.label,
          payment.count,
          payment.revenue.toFixed(2).replace('.', ','),
        ]),
      ];
    } else {
      rows = [
        ['Pedido', 'Data do pedido', 'Cliente', 'Modalidade', 'Status', 'Pagamento declarado', 'Total (R$)'],
        ...report.orders.map((order) => [
          order._id,
          formatAdminDate(order.data, true),
          order.cliente?.nome || order.mesa || '',
          channelLabel(order.tipoEntrega),
          statusLabel(order.status),
          paymentLabel(order.formaPagamento),
          financialOrderTotal(order).toFixed(2).replace('.', ','),
        ]),
      ];
    }

    downloadCSV(
      `relatorio-${exportType}.csv`,
      csvDocument([
        ['Período', financePeriodLabel(period)],
        [
          'Critério',
          exportType === 'orders'
            ? 'Todos os pedidos do período'
            : 'Somente pedidos concluídos; data de criação do pedido',
        ],
        [],
        ...rows,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gestão · Inteligência"
        title="Relatórios"
        description="Analise evolução de vendas, produtos mais procurados, meios de pagamento e horários de pico."
      />

      <AdminDataStatus variant="bar" />

      <FinancePeriodFilter
        value={period}
        onChange={(value) => {
          setFinancialPeriod(value);
          setPage(1);
        }}
      />

      {loading ? (
        <div className="space-y-5">
          <SkeletonKpiGrid count={4} />
          <SkeletonTable rows={5} />
        </div>
      ) : (
        <>
          <section aria-label="Indicadores do período" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              label="Faturamento concluído"
              value={money(report.revenue)}
              sub={`${report.completed} concluídos`}
              tone="emerald"
              icon={<LuTrendingUp />}
            />
            <StatCard
              label="Ticket médio"
              value={money(report.ticket)}
              sub="pedidos concluídos"
              icon={<LuReceipt />}
            />
            <StatCard
              label="Pedidos no período"
              value={report.orders.length}
              sub={`${report.pendingOrders.length} em andamento`}
              icon={<LuShoppingBag />}
            />
            <StatCard
              label="Cancelamentos"
              value={`${report.cancellationRate.toFixed(1)}%`}
              sub={`${report.canceled} pedidos · ${money(report.canceledValue)}`}
              tone={report.canceled > 0 ? 'red' : 'default'}
              icon={<LuCircleX />}
            />
          </section>

          <p className="text-xs text-zinc-500">
            Faturamento considera pedidos concluídos pela data de criação, no horário de Brasília. Formas de pagamento refletem o informado no pedido.
          </p>

          {report.orders.length === 0 ? (
            <EmptyState
              icon={<LuChartColumn />}
              title="Nenhum pedido neste período"
              description="Selecione outras datas acima para consultar o histórico de vendas."
            />
          ) : (
            <>
              {/* Evolução diária + Formas de pagamento */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <Surface className="lg:col-span-7 space-y-4">
                  <SectionHeader
                    title="Evolução das vendas"
                    description={
                      report.daily.length > 14
                        ? '14 últimos dias com vendas concluídas no período.'
                        : 'Dias com vendas concluídas no período.'
                    }
                  />

                  {chartDays.length === 0 ? (
                    <EmptyState
                      title="Sem vendas concluídas"
                      description="Não há vendas entregues para exibir no gráfico deste período."
                    />
                  ) : (
                    <div className="space-y-3">
                      <div
                        role="img"
                        aria-label={`Faturamento diário. ${chartDays
                          .map((day) => `${day.label}: ${money(day.revenue)}`)
                          .join('; ')}`}
                        className="rounded-xl border border-white/[0.06] bg-[#0B0B0E] p-4"
                      >
                        <div className="flex items-end gap-1.5 sm:gap-2.5 h-44">
                          {chartDays.map((day) => {
                            const heightPct = Math.max(4, (day.revenue / maxRevenue) * 100);
                            return (
                              <div
                                key={day.label}
                                title={`${day.label.split('-').reverse().join('/')}: ${money(
                                  day.revenue
                                )} · ${day.count} pedido(s)`}
                                className="group flex-1 min-w-0 flex flex-col items-center gap-2 h-full"
                              >
                                <div className="flex-1 w-full flex items-end justify-center">
                                  <div
                                    style={{ height: `${heightPct}%` }}
                                    className="w-full max-w-[30px] rounded-t-lg bg-gradient-to-t from-red-700 to-red-400 group-hover:from-red-600 group-hover:to-amber-400 transition-all"
                                  />
                                </div>
                                <span className="text-[10px] text-zinc-500 tabular-nums truncate w-full text-center">
                                  {day.label.slice(5).split('-').reverse().join('/')}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex justify-between text-[11px] text-zinc-500 tabular-nums">
                          <span>R$ 0,00</span>
                          <span>Pico: {money(maxRevenue)}</span>
                        </div>
                      </div>

                      <details className="rounded-xl border border-white/[0.06] bg-[#0E0E12] px-3.5 py-2.5 text-xs">
                        <summary className="cursor-pointer font-medium text-zinc-300 hover:text-white select-none">
                          Consultar valores por dia
                        </summary>
                        <div className="mt-3 overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-white/[0.07] text-[10px] uppercase text-zinc-500">
                                <th className="py-2 pr-3">Dia</th>
                                <th className="py-2 pr-3">Concluídos</th>
                                <th className="py-2 text-right">Faturamento</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                              {report.daily.map((day) => (
                                <tr key={day.label}>
                                  <td className="py-2 pr-3 tabular-nums">
                                    {day.label.split('-').reverse().join('/')}
                                  </td>
                                  <td className="py-2 pr-3 tabular-nums">{day.count}</td>
                                  <td className="py-2 text-right font-semibold text-white tabular-nums">
                                    {money(day.revenue)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </details>
                    </div>
                  )}
                </Surface>

                <Surface className="lg:col-span-5 space-y-4">
                  <SectionHeader
                    title="Formas de pagamento"
                    description="Distribuição do faturamento concluído."
                  />

                  {report.payments.length === 0 ? (
                    <EmptyState
                      title="Sem pagamentos concluídos"
                      description="Nenhuma venda concluída neste período."
                    />
                  ) : (
                    <div className="space-y-4">
                      {report.payments.map((payment) => {
                        const pct = report.revenue ? (payment.revenue / report.revenue) * 100 : 0;
                        return (
                          <div key={payment.label} className="space-y-1.5">
                            <div className="flex items-center justify-between text-sm">
                              <strong className="font-semibold text-zinc-100">{payment.label}</strong>
                              <span className="font-semibold text-white tabular-nums">
                                {money(payment.revenue)}
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
                              <div
                                style={{ width: `${pct}%` }}
                                className="h-full rounded-full bg-gradient-to-r from-red-600 to-amber-500"
                              />
                            </div>
                            <p className="text-xs text-zinc-500 tabular-nums">
                              {payment.count} {payment.count === 1 ? 'pedido' : 'pedidos'} ·{' '}
                              {pct.toFixed(1)}%
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Surface>
              </div>

              {/* Produtos mais vendidos + Modalidades + Horários */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <Surface className="lg:col-span-7 space-y-4">
                  <SectionHeader
                    title="Produtos mais vendidos"
                    description="Top 10 por quantidade (valores dos itens, sem frete)."
                  />
                  {report.products.length === 0 ? (
                    <EmptyState title="Sem itens em pedidos concluídos" />
                  ) : (
                    <ol className="space-y-2">
                      {report.products.slice(0, 10).map((product, index) => (
                        <li
                          key={product.name}
                          className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] font-mono text-xs font-bold text-zinc-300">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-zinc-100 truncate">
                              {product.name}
                            </p>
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
                </Surface>

                <div className="lg:col-span-5 space-y-5">
                  <Surface className="space-y-4">
                    <SectionHeader
                      title="Modalidades de atendimento"
                      description="Pedidos concluídos."
                    />
                    {report.channels.length === 0 ? (
                      <p className="text-xs text-zinc-500">Sem pedidos concluídos.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {report.channels.map((channel) => (
                          <div
                            key={channel.label}
                            className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3"
                          >
                            <div>
                              <p className="text-sm font-semibold text-zinc-100">{channel.label}</p>
                              <p className="text-xs text-zinc-500">
                                {channel.count} {channel.count === 1 ? 'pedido' : 'pedidos'}
                              </p>
                            </div>
                            <strong className="text-sm font-bold text-white tabular-nums">
                              {money(channel.revenue)}
                            </strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </Surface>

                  <Surface className="space-y-4">
                    <SectionHeader
                      title="Horários de maior movimento"
                      description="Recebimento de pedidos (exceto cancelados)."
                    />
                    {peakHours.length === 0 ? (
                      <p className="text-xs text-zinc-500">Sem dados suficientes neste período.</p>
                    ) : (
                      <div className="space-y-3">
                        {peakHours.map((hour) => (
                          <div key={hour.hour} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono text-zinc-300">
                                {String(hour.hour).padStart(2, '0')}:00 –{' '}
                                {String(hour.hour).padStart(2, '0')}:59
                              </span>
                              <strong className="text-white tabular-nums">
                                {hour.count} {hour.count === 1 ? 'pedido' : 'pedidos'}
                              </strong>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                              <div
                                style={{ width: `${(hour.count / maxHourCount) * 100}%` }}
                                className="h-full rounded-full bg-sky-400"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Surface>
                </div>
              </div>
            </>
          )}

          {/* Tabela / Cards + Exportação CSV */}
          <Surface padded={false} className="overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 border-b border-white/[0.07]">
              <div>
                <h2 className="font-display text-base font-bold text-white">Pedidos do período</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Exportações respeitam o período aplicado acima.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="export-report-type">
                  Relatório para exportar
                </label>
                <AdminSelect
                  id="export-report-type"
                  value={exportType}
                  onChange={(e) => setExportType(e.target.value as typeof exportType)}
                  className="w-44"
                >
                  <option value="orders">Pedidos</option>
                  <option value="daily">Vendas por dia</option>
                  <option value="products">Todos os produtos</option>
                  <option value="payments">Pagamentos</option>
                </AdminSelect>
                <AdminButton
                  variant="secondary"
                  onClick={exportReport}
                  disabled={report.orders.length === 0}
                >
                  <LuDownload className="h-4 w-4" aria-hidden="true" />
                  Exportar CSV
                </AdminButton>
              </div>
            </div>

            {report.orders.length > 0 && (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <caption className="sr-only">Pedidos incluídos no período selecionado</caption>
                    <thead>
                      <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-500">
                        <th className="px-5 py-3">Pedido</th>
                        <th className="px-5 py-3">Cliente</th>
                        <th className="px-5 py-3">Modalidade</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05] text-sm">
                      {paginatedOrders.map((order) => (
                        <tr key={order._id} className="hover:bg-white/[0.025] transition-colors">
                          <td className="px-5 py-3">
                            <p className="font-mono font-bold text-white">#{order._id.slice(-6)}</p>
                            <p className="text-xs text-zinc-500 tabular-nums">
                              {formatAdminDate(order.data, true)}
                            </p>
                          </td>
                          <td className="px-5 py-3 text-zinc-200">
                            {order.cliente?.nome || order.mesa || 'Não informado'}
                          </td>
                          <td className="px-5 py-3">
                            <ChannelBadge channel={order.tipoEntrega} mesa={order.mesa} />
                          </td>
                          <td className="px-5 py-3">
                            <OrderStatusBadge status={order.status} />
                          </td>
                          <td className="px-5 py-3 text-right font-semibold text-white tabular-nums">
                            {money(financialOrderTotal(order))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile cards */}
                <ul className="md:hidden divide-y divide-white/[0.06]">
                  {paginatedOrders.map((order) => (
                    <li key={order._id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-white">
                          #{order._id.slice(-6)}
                        </span>
                        <OrderStatusBadge status={order.status} />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-100 truncate">
                            {order.cliente?.nome || order.mesa || 'Não informado'}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {channelLabel(order.tipoEntrega)} · {formatAdminDate(order.data, true)}
                          </p>
                        </div>
                        <strong className="text-sm font-bold text-white tabular-nums shrink-0">
                          {money(financialOrderTotal(order))}
                        </strong>
                      </div>
                    </li>
                  ))}
                </ul>

                <Pagination
                  page={safePage}
                  totalPages={totalPages}
                  totalItems={report.orders.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                  itemLabel="pedidos"
                />
              </>
            )}
          </Surface>
        </>
      )}
    </div>
  );
}
