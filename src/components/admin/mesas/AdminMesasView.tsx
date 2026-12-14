'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { LuArmchair, LuClock, LuPlus } from 'react-icons/lu';
import { useAdminData } from '@/contexts/AdminDataContext';
import type { Pedido } from '@/types/cart';
import type { MenuItem } from '@/types/menu';
import { formatCurrency } from '@/utils/formatCurrency';
import ItemModal from '@/components/ItemModal';
import PastaModal from '@/components/PastaModal';
import { useAdminConfirm } from '../useAdminConfirm';
import {
  AdminButton,
  AdminInput,
  EmptyState,
  PageHeader,
  SkeletonCardGrid,
  Surface,
  useFocusTrapDialog,
} from '../ui';
import { MesaDetailPanel, type FormaPagamentoMesa } from './MesaDetailPanel';
import { MesaCatalogGrid, type MesaCategoria } from './MesaCatalogGrid';

type ItemPedido = Pedido['itens'][number];

const formatDate = (dateString: string) =>
  new Date(dateString).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

const calcularTotalItens = (itens: ItemPedido[]) =>
  itens.reduce((acc, item) => acc + item.preco * item.quantidade, 0);

export function AdminMesasView() {
  const {
    orders,
    loading: ordersLoading,
    upsertOrder,
    removeOrderLocal,
    refresh,
  } = useAdminData();
  const { confirm, confirmationDialog } = useAdminConfirm();

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categorias, setCategorias] = useState<MesaCategoria[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mesaAtivaId, setMesaAtivaId] = useState<string | null>(null);
  const [novoRotulo, setNovoRotulo] = useState('');
  const [criandoMesa, setCriandoMesa] = useState(false);
  const [busca, setBusca] = useState('');
  const [itemSelecionado, setItemSelecionado] = useState<MenuItem | null>(null);
  const [pastaSelecionada, setPastaSelecionada] = useState<MenuItem | null>(null);
  const [salvandoItem, setSalvandoItem] = useState(false);
  const [mostrarFechamento, setMostrarFechamento] = useState(false);
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamentoMesa>('dinheiro');
  const [fechandoConta, setFechandoConta] = useState(false);

  const closeItemDialog = useCallback(() => {
    setItemSelecionado(null);
    setPastaSelecionada(null);
  }, []);
  const itemDialogRef = useFocusTrapDialog(
    Boolean(itemSelecionado || pastaSelecionada),
    closeItemDialog
  );

  useEffect(() => {
    let active = true;
    async function fetchCatalog() {
      setCatalogLoading(true);
      try {
        const [menuRes, catRes] = await Promise.all([
          fetch('/api/menu/all', { cache: 'no-store' }),
          fetch('/api/categories', { cache: 'no-store' }),
        ]);
        const menuData = await menuRes.json();
        const catData = await catRes.json();
        if (!active) return;
        if (menuData.success) setMenuItems(menuData.data);
        if (catData.success) {
          const sorted = (catData.data || [])
            .slice()
            .sort((a: MesaCategoria, b: MesaCategoria) => (a.order ?? 0) - (b.order ?? 0));
          setCategorias(sorted);
        }
        if (!menuData.success || !catData.success) {
          setError('Alguns dados do cardápio não puderam ser carregados.');
        }
      } catch {
        if (active) setError('Não foi possível carregar os itens do cardápio.');
      } finally {
        if (active) setCatalogLoading(false);
      }
    }
    void fetchCatalog();
    return () => {
      active = false;
    };
  }, []);

  const mesasAbertas = useMemo(
    () =>
      orders
        .filter((p) => p.tipoEntrega === 'local' && p.status !== 'entregue' && p.status !== 'cancelado')
        .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime()),
    [orders]
  );

  const mesaAtiva = mesasAbertas.find((p) => p._id === mesaAtivaId) || null;
  const allPizzas = useMemo(() => menuItems.filter((i) => i.category === 'pizzas'), [menuItems]);

  const criarMesa = async () => {
    const rotulo = novoRotulo.trim();
    if (!rotulo) {
      setError('Escreva o nome ou número da mesa antes de abrir.');
      return;
    }
    setCriandoMesa(true);
    setError(null);
    try {
      const res = await fetch('/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mesa: rotulo,
          tipoEntrega: 'local',
          cliente: { nome: rotulo, telefone: '' },
          itens: [],
          total: 0,
          status: 'pendente',
          formaPagamento: '',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error();
      const novaMesa: Pedido = {
        _id: data.pedidoId,
        mesa: rotulo,
        tipoEntrega: 'local',
        cliente: { nome: rotulo, telefone: '' },
        itens: [],
        total: 0,
        status: 'pendente',
        formaPagamento: '',
        data: new Date().toISOString(),
      };
      upsertOrder(novaMesa);
      setMesaAtivaId(data.pedidoId);
      setNovoRotulo('');
      void refresh();
    } catch {
      setError('Erro ao abrir a mesa. Tente novamente.');
    } finally {
      setCriandoMesa(false);
    }
  };

  const persistirItens = async (mesa: Pedido, novosItens: ItemPedido[]) => {
    const novoTotal = calcularTotalItens(novosItens);
    const res = await fetch(`/api/pedidos?id=${encodeURIComponent(mesa._id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itens: novosItens, total: novoTotal }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error();
    upsertOrder({ ...mesa, itens: novosItens, total: novoTotal });
  };

  const adicionarItem = async (entry: ItemPedido) => {
    if (!mesaAtiva) return;
    setSalvandoItem(true);
    setError(null);
    try {
      await persistirItens(mesaAtiva, [...mesaAtiva.itens, entry]);
    } catch {
      setError('Erro ao adicionar item. Tente novamente.');
    } finally {
      setSalvandoItem(false);
    }
  };

  const removerItem = async (idx: number) => {
    if (!mesaAtiva) return;
    setSalvandoItem(true);
    setError(null);
    try {
      await persistirItens(
        mesaAtiva,
        mesaAtiva.itens.filter((_, i) => i !== idx)
      );
    } catch {
      setError('Erro ao remover item. Tente novamente.');
    } finally {
      setSalvandoItem(false);
    }
  };

  const fecharConta = async () => {
    if (!mesaAtiva) return;
    setFechandoConta(true);
    setError(null);
    try {
      const res = await fetch(`/api/pedidos?id=${encodeURIComponent(mesaAtiva._id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'entregue', formaPagamento }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error();
      upsertOrder({ ...mesaAtiva, status: 'entregue', formaPagamento });
      setMesaAtivaId(null);
      setMostrarFechamento(false);
      setFormaPagamento('dinheiro');
      void refresh();
    } catch {
      setError('Erro ao fechar a conta. Tente novamente.');
    } finally {
      setFechandoConta(false);
    }
  };

  const cancelarMesa = async () => {
    if (!mesaAtiva) return;
    const confirmed = await confirm({
      title: 'Cancelar mesa?',
      message: `Cancelar "${mesaAtiva.mesa}"? Isso remove a mesa e não pode ser desfeito.`,
      confirmLabel: 'Cancelar mesa',
      destructive: true,
    });
    if (!confirmed) return;
    setError(null);
    try {
      const res = await fetch(`/api/pedidos?id=${encodeURIComponent(mesaAtiva._id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error();
      removeOrderLocal(mesaAtiva._id);
      setMesaAtivaId(null);
      setMostrarFechamento(false);
    } catch {
      setError('Erro ao cancelar a mesa. Tente novamente.');
    }
  };

  const abrirItem = useCallback((item: MenuItem) => {
    if (item.isAvailable === false) return;
    if (item.category === 'massas') setPastaSelecionada(item);
    else setItemSelecionado(item);
  }, []);

  const handleAddToCart = (
    item: MenuItem,
    quantity: number,
    unitPrice: number,
    observation: string,
    size?: string,
    border?: string,
    extras?: string[]
  ) => {
    void adicionarItem({
      nome: item.name,
      quantidade: quantity,
      preco: unitPrice,
      observacao: observation || undefined,
      size,
      border,
      extras,
    });
    setItemSelecionado(null);
  };

  const handlePastaAddToCart = (quantity: number, observation: string, size?: 'P' | 'G') => {
    if (!pastaSelecionada) return;
    const unitPrice = pastaSelecionada.sizes?.[size || 'P'] || pastaSelecionada.price;
    void adicionarItem({
      nome: pastaSelecionada.name,
      quantidade: quantity,
      preco: unitPrice,
      observacao: observation || undefined,
      size,
    });
    setPastaSelecionada(null);
  };

  const loading = ordersLoading && catalogLoading;

  return (
    <div className="space-y-6">
      {confirmationDialog}

      <PageHeader
        eyebrow="Operação · Salão"
        title="Mesas"
        description="Organize o atendimento presencial, lance itens e acompanhe as contas abertas."
      />

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : !mesaAtiva ? (
        <>
          {/* Abrir nova mesa */}
          <Surface>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void criarMesa();
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <AdminInput
                type="text"
                value={novoRotulo}
                onChange={(e) => {
                  setNovoRotulo(e.target.value);
                  if (error) setError(null);
                }}
                aria-label="Nome ou número da mesa"
                placeholder="Ex: Mesa 5, Balcão 2, Varanda…"
                className="flex-1"
              />
              <AdminButton
                type="submit"
                variant="primary"
                loading={criandoMesa}
                className="shrink-0"
              >
                <LuPlus className="h-4 w-4" aria-hidden="true" />
                {criandoMesa ? 'Abrindo…' : 'Abrir mesa'}
              </AdminButton>
            </form>
          </Surface>

          {/* Grid de mesas abertas */}
          {mesasAbertas.length === 0 ? (
            <EmptyState
              icon={<LuArmchair />}
              title="Nenhuma mesa aberta"
              description="Informe o nome ou número acima para iniciar o atendimento presencial."
            />
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {mesasAbertas.map((mesa) => (
                <li key={mesa._id}>
                  <button
                    type="button"
                    onClick={() => {
                      setMesaAtivaId(mesa._id);
                      setMostrarFechamento(false);
                    }}
                    className="group w-full rounded-2xl border border-white/[0.08] bg-[#141418] p-5 text-left transition-all hover:border-red-500/40 hover:bg-[#19191F] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/80 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2.5 font-display text-base font-bold text-white">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-500/25 bg-red-500/12 text-red-400">
                          <LuArmchair className="h-4 w-4" aria-hidden="true" />
                        </span>
                        {mesa.mesa || 'Mesa'}
                      </span>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        Aberta
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-1.5">
                        <LuClock className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                        Desde {formatDate(mesa.data)}
                      </span>
                      <span>
                        {mesa.itens.length} {mesa.itens.length === 1 ? 'item' : 'itens'}
                      </span>
                    </div>

                    <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between">
                      <span className="text-xs text-zinc-500">Total atual</span>
                      <strong className="font-display text-lg font-bold text-white group-hover:text-red-300 transition-colors tabular-nums">
                        {formatCurrency(calcularTotalItens(mesa.itens))}
                      </strong>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <div className="space-y-6">
          <MesaDetailPanel
            mesa={mesaAtiva}
            salvandoItem={salvandoItem}
            mostrarFechamento={mostrarFechamento}
            formaPagamento={formaPagamento}
            fechandoConta={fechandoConta}
            onBack={() => {
              setMesaAtivaId(null);
              setMostrarFechamento(false);
            }}
            onCancelarMesa={() => void cancelarMesa()}
            onRemoverItem={(idx) => void removerItem(idx)}
            onToggleFechamento={setMostrarFechamento}
            onChangeFormaPagamento={setFormaPagamento}
            onFecharConta={() => void fecharConta()}
          />

          <MesaCatalogGrid
            menuItems={menuItems}
            categorias={categorias}
            busca={busca}
            onChangeBusca={setBusca}
            onSelectItem={abrirItem}
          />
        </div>
      )}

      {/* Reutilização dos modais de configuração de produto do cardápio */}
      <div ref={itemDialogRef} tabIndex={-1}>
        {itemSelecionado && (
          <ItemModal
            item={itemSelecionado}
            onClose={() => setItemSelecionado(null)}
            onAddToCart={handleAddToCart}
            allPizzas={allPizzas}
            categories={categorias}
            submitLabel="Adicionar à Mesa"
          />
        )}
        {pastaSelecionada && (
          <PastaModal
            item={pastaSelecionada}
            onClose={() => setPastaSelecionada(null)}
            onAddToCart={handlePastaAddToCart}
            submitLabel="Adicionar à Mesa"
          />
        )}
      </div>
    </div>
  );
}
