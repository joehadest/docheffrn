'use client';

import React from 'react';
import { LuArmchair, LuArrowLeft, LuPrinter, LuTrash2 } from 'react-icons/lu';
import type { Pedido } from '@/types/cart';
import { formatCurrency } from '@/utils/formatCurrency';
import { AdminButton, Surface, cn } from '../ui';

export type FormaPagamentoMesa = 'dinheiro' | 'cartao' | 'pix';

const calcularTotalItens = (itens: Pedido['itens']) =>
  itens.reduce((acc, item) => acc + item.preco * item.quantidade, 0);

export function MesaDetailPanel({
  mesa,
  salvandoItem,
  mostrarFechamento,
  formaPagamento,
  fechandoConta,
  onBack,
  onCancelarMesa,
  onRemoverItem,
  onToggleFechamento,
  onChangeFormaPagamento,
  onFecharConta,
}: {
  mesa: Pedido;
  salvandoItem: boolean;
  mostrarFechamento: boolean;
  formaPagamento: FormaPagamentoMesa;
  fechandoConta: boolean;
  onBack: () => void;
  onCancelarMesa: () => void;
  onRemoverItem: (index: number) => void;
  onToggleFechamento: (show: boolean) => void;
  onChangeFormaPagamento: (forma: FormaPagamentoMesa) => void;
  onFecharConta: () => void;
}) {
  const total = calcularTotalItens(mesa.itens);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <AdminButton variant="secondary" onClick={onBack}>
          <LuArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar às mesas
        </AdminButton>
        <div className="flex items-center gap-2">
          <AdminButton
            variant="secondary"
            onClick={() => window.open(`/admin/print/${mesa._id}`, '_blank', 'noopener,noreferrer')}
          >
            <LuPrinter className="h-4 w-4" aria-hidden="true" />
            Imprimir
          </AdminButton>
          <AdminButton variant="danger" onClick={onCancelarMesa}>
            Cancelar mesa
          </AdminButton>
        </div>
      </div>

      <Surface className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/12 text-red-400">
              <LuArmchair className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                {mesa.mesa || 'Mesa'}
              </h2>
              <p className="text-xs text-zinc-500">
                {mesa.itens.length} {mesa.itens.length === 1 ? 'item lançado' : 'itens lançados'}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Total parcial</p>
            <span className="font-display text-xl font-bold text-red-400 tabular-nums">
              {formatCurrency(total)}
            </span>
          </div>
        </div>

        {mesa.itens.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/[0.08] py-6 text-center text-sm text-zinc-500">
            Nenhum item lançado ainda — selecione produtos do catálogo abaixo.
          </p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {mesa.itens.map((item, idx) => (
              <li key={idx} className="flex items-start justify-between gap-3 py-3 text-sm">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-medium text-zinc-100 break-words">
                    <span className="font-semibold text-red-300">{item.quantidade}×</span> {item.nome}
                    {item.size ? <span className="text-zinc-400"> ({item.size})</span> : null}
                  </p>
                  {item.border && <p className="text-xs text-zinc-400">Borda: {item.border}</p>}
                  {item.extras && item.extras.length > 0 && (
                    <p className="text-xs text-zinc-400">Extras: {item.extras.join(', ')}</p>
                  )}
                  {item.observacao && <p className="text-xs text-amber-300">Obs.: {item.observacao}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-semibold text-zinc-200 tabular-nums">
                    {formatCurrency(item.preco * item.quantidade)}
                  </span>
                  <AdminButton
                    variant="ghost"
                    size="icon"
                    className="text-zinc-400 hover:text-rose-300 hover:bg-rose-500/12"
                    disabled={salvandoItem}
                    onClick={() => onRemoverItem(idx)}
                    aria-label={`Remover ${item.nome}`}
                  >
                    <LuTrash2 className="h-4 w-4" aria-hidden="true" />
                  </AdminButton>
                </div>
              </li>
            ))}
          </ul>
        )}

        {!mostrarFechamento ? (
          <AdminButton
            variant="primary"
            size="lg"
            className="w-full"
            disabled={mesa.itens.length === 0}
            onClick={() => onToggleFechamento(true)}
          >
            Fechar conta · {formatCurrency(total)}
          </AdminButton>
        ) : (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0D0D11] p-4 space-y-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Escolha a forma de pagamento
            </p>
            <div
              role="group"
              aria-label="Forma de pagamento"
              className="grid grid-cols-3 gap-2 rounded-xl border border-white/[0.08] bg-[#09090B] p-1"
            >
              {(
                [
                  { id: 'dinheiro', label: 'Dinheiro' },
                  { id: 'cartao', label: 'Cartão' },
                  { id: 'pix', label: 'PIX' },
                ] as { id: FormaPagamentoMesa; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={formaPagamento === opt.id}
                  onClick={() => onChangeFormaPagamento(opt.id)}
                  className={cn(
                    'min-h-10 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer',
                    formaPagamento === opt.id
                      ? 'bg-red-600 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-100'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <AdminButton
                variant="secondary"
                className="flex-1"
                onClick={() => onToggleFechamento(false)}
              >
                Voltar
              </AdminButton>
              <AdminButton
                variant="primary"
                className="flex-1"
                loading={fechandoConta}
                onClick={onFecharConta}
              >
                Confirmar fechamento · {formatCurrency(total)}
              </AdminButton>
            </div>
          </div>
        )}
      </Surface>
    </div>
  );
}
