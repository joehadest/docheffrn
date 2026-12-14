'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { LuPencil, LuPlus, LuTag, LuTrash2 } from 'react-icons/lu';
import { useAdminConfirm } from '../useAdminConfirm';
import { AdminButton, Badge, EmptyState, SkeletonTable, Surface } from '../ui';
import { MenuCategoryEditorModal, type AdminCategoryRecord } from './MenuCategoryEditorModal';

export function MenuCategoriesTab({
  categories: initialCategories,
  onUpdate,
}: {
  categories: AdminCategoryRecord[];
  onUpdate: () => void;
}) {
  const { confirm, confirmationDialog } = useAdminConfirm();
  const [categories, setCategories] = useState<AdminCategoryRecord[]>(initialCategories);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [modalCategory, setModalCategory] = useState<AdminCategoryRecord | null>(null);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/categories', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        const ordered = (data.data || [])
          .slice()
          .sort((a: AdminCategoryRecord, b: AdminCategoryRecord) => (a.order ?? 0) - (b.order ?? 0));
        setCategories(ordered);
        setError('');
      } else {
        setError(data.error || 'Erro ao carregar categorias.');
      }
    } catch {
      setError('Erro de conexão.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchCategories();
  }, []);

  useEffect(() => {
    const ordered = (initialCategories || [])
      .slice()
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    setCategories(ordered);
  }, [initialCategories]);

  const handleDeleteCategory = async (id?: string, label?: string) => {
    if (!id) return;
    const confirmed = await confirm({
      title: 'Excluir categoria?',
      message: `A categoria ${label ? `"${label}"` : ''} será removida do cardápio. Deseja continuar?`,
      confirmLabel: 'Excluir categoria',
      destructive: true,
    });
    if (!confirmed) return;

    setLoading(true);
    try {
      const res = await fetch('/api/categories', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ _id: id }),
      });
      const data = await res.json();
      if (data.success) {
        await fetchCategories();
        onUpdate();
      } else {
        setError(data.error || 'Erro ao excluir categoria.');
      }
    } catch {
      setError('Erro de conexão.');
    } finally {
      setLoading(false);
    }
  };

  const sorted = [...categories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return (
    <div className="space-y-5">
      {confirmationDialog}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-white">Categorias do cardápio</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            {categories.length}{' '}
            {categories.length === 1 ? 'categoria cadastrada' : 'categorias cadastradas'}
          </p>
        </div>
        <AdminButton
          variant="primary"
          onClick={() =>
            setModalCategory({
              value: '',
              label: '',
              icon: '',
              order: categories.length,
              allowHalfAndHalf: false,
            })
          }
        >
          <LuPlus className="h-4 w-4" aria-hidden="true" />
          Nova categoria
        </AdminButton>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {loading && categories.length === 0 ? (
        <SkeletonTable rows={4} />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={<LuTag />}
          title="Nenhuma categoria cadastrada"
          description="Crie categorias para organizar seu cardápio público."
          action={
            <AdminButton
              variant="secondary"
              onClick={() =>
                setModalCategory({ value: '', label: '', icon: '', order: 0, allowHalfAndHalf: false })
              }
            >
              <LuPlus className="h-4 w-4" aria-hidden="true" />
              Criar primeira categoria
            </AdminButton>
          }
        />
      ) : (
        <Surface padded={false} className="overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-500">
                  <th className="px-5 py-3.5 w-16 text-center">Ícone</th>
                  <th className="px-5 py-3.5">Nome</th>
                  <th className="px-5 py-3.5 w-24 text-center">Ordem</th>
                  <th className="px-5 py-3.5">Slug</th>
                  <th className="px-5 py-3.5 text-center">Meio a Meio</th>
                  <th className="px-5 py-3.5 text-right w-32">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-sm">
                {sorted.map((cat) => (
                  <tr key={cat._id ?? cat.value} className="hover:bg-white/[0.025] transition-colors">
                    <td className="px-5 py-3.5 text-center text-xl leading-none">
                      {cat.icon || <span className="text-zinc-600 text-sm">—</span>}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-white">{cat.label}</td>
                    <td className="px-5 py-3.5 text-center">
                      <span className="inline-flex rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono text-xs text-zinc-300 tabular-nums">
                        {cat.order ?? 0}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-zinc-400">{cat.value}</td>
                    <td className="px-5 py-3.5 text-center">
                      <Badge tone={cat.allowHalfAndHalf ? 'emerald' : 'neutral'} dot={cat.allowHalfAndHalf}>
                        {cat.allowHalfAndHalf ? 'Sim' : 'Não'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <AdminButton
                          variant="secondary"
                          size="icon"
                          aria-label={`Editar ${cat.label}`}
                          onClick={() => setModalCategory(cat)}
                        >
                          <LuPencil className="h-4 w-4" aria-hidden="true" />
                        </AdminButton>
                        <AdminButton
                          variant="ghost"
                          size="icon"
                          className="text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300"
                          aria-label={`Excluir ${cat.label}`}
                          onClick={() => void handleDeleteCategory(cat._id, cat.label)}
                        >
                          <LuTrash2 className="h-4 w-4" aria-hidden="true" />
                        </AdminButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <ul className="lg:hidden divide-y divide-white/[0.06]">
            {sorted.map((cat) => (
              <li key={cat._id ?? cat.value} className="flex items-center gap-3 p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] text-xl">
                  {cat.icon || '?'}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white truncate">{cat.label}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                    <span className="font-mono">{cat.value}</span>
                    <span>·</span>
                    <span>ordem {cat.order ?? 0}</span>
                    {cat.allowHalfAndHalf && (
                      <Badge tone="emerald" className="text-[10px] px-2 py-0">
                        Meio a Meio
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <AdminButton
                    variant="secondary"
                    size="icon"
                    aria-label={`Editar ${cat.label}`}
                    onClick={() => setModalCategory(cat)}
                  >
                    <LuPencil className="h-4 w-4" aria-hidden="true" />
                  </AdminButton>
                  <AdminButton
                    variant="ghost"
                    size="icon"
                    className="text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300"
                    aria-label={`Excluir ${cat.label}`}
                    onClick={() => void handleDeleteCategory(cat._id, cat.label)}
                  >
                    <LuTrash2 className="h-4 w-4" aria-hidden="true" />
                  </AdminButton>
                </div>
              </li>
            ))}
          </ul>
        </Surface>
      )}

      <AnimatePresence>
        {modalCategory && (
          <MenuCategoryEditorModal
            key={modalCategory._id || 'new-category'}
            category={modalCategory}
            onClose={() => setModalCategory(null)}
            onSaved={() => {
              void fetchCategories();
              onUpdate();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
