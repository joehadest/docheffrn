'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { LuBookOpen, LuLayoutGrid, LuPlus, LuTag } from 'react-icons/lu';
import type { MenuItem } from '@/types/menu';
import { normalizedText } from '@/utils/adminAnalytics';
import { useAdminConfirm } from '../useAdminConfirm';
import {
  AdminButton,
  AdminSelect,
  EmptyState,
  PageHeader,
  SearchInput,
  SkeletonCardGrid,
  Surface,
  cn,
} from '../ui';
import { MenuProductCard } from './MenuProductCard';
import { MenuItemEditorModal } from './MenuItemEditorModal';
import { MenuCategoriesTab } from './MenuCategoriesTab';
import type { AdminCategoryRecord } from './MenuCategoryEditorModal';

export function AdminMenuView() {
  const { confirm, confirmationDialog } = useAdminConfirm();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<AdminCategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'menu' | 'categories'>('menu');
  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);
  const [deletingItems, setDeletingItems] = useState<Set<string>>(new Set());
  const [togglingItems, setTogglingItems] = useState<Set<string>>(new Set());

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [menuRes, catRes] = await Promise.all([
        fetch('/api/menu/all', { cache: 'no-store' }),
        fetch('/api/categories', { cache: 'no-store' }),
      ]);
      const menuData = await menuRes.json();
      if (menuData.success) {
        const sorted = (menuData.data as MenuItem[])
          .slice()
          .sort((a, b) => {
            if ((a.isAvailable === false) !== (b.isAvailable === false)) {
              return a.isAvailable === false ? 1 : -1;
            }
            const aIsCalabresa = a.category === 'pizzas' && a.name.toLowerCase().includes('calabresa');
            const bIsCalabresa = b.category === 'pizzas' && b.name.toLowerCase().includes('calabresa');
            if (aIsCalabresa && !bIsCalabresa) return -1;
            if (!aIsCalabresa && bIsCalabresa) return 1;
            return a.price - b.price;
          });
        setMenuItems(sorted);
      } else {
        setError('Falha ao carregar o cardápio.');
      }

      const catData = await catRes.json();
      if (catData.success) {
        const orderedCats = ((catData.data || []) as AdminCategoryRecord[])
          .slice()
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setCategories(orderedCats);
      } else {
        setError((prev) => (prev ? `${prev} ` : '') + 'Falha ao carregar categorias.');
      }
    } catch {
      setError('Erro de conexão ao carregar o cardápio.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const categoryLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categories) map.set(cat.value, cat.label);
    return map;
  }, [categories]);

  const handleAvailabilityChange = useCallback(
    async (item: MenuItem, newStatus: boolean) => {
      if (!item._id || togglingItems.has(item._id)) return;
      const previousStatus = item.isAvailable ?? true;
      setAvailabilityError(null);
      setTogglingItems((prev) => new Set(prev).add(item._id));

      try {
        const res = await fetch(`/api/menu/availability/${item._id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({ isAvailable: newStatus }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Falha na API');
        }
        const updated = data.data as MenuItem;
        setMenuItems((prev) =>
          prev.map((i) =>
            i._id === item._id
              ? { ...i, ...updated, isAvailable: updated.isAvailable ?? newStatus }
              : i
          )
        );
      } catch (err) {
        setMenuItems((prev) =>
          prev.map((i) => (i._id === item._id ? { ...i, isAvailable: previousStatus } : i))
        );
        setAvailabilityError(
          err instanceof Error ? err.message : 'Não foi possível atualizar o status.'
        );
      } finally {
        setTogglingItems((prev) => {
          const next = new Set(prev);
          next.delete(item._id);
          return next;
        });
      }
    },
    [togglingItems]
  );

  const handleSaveItem = useCallback(
    async (itemData: Partial<MenuItem>) => {
      const method = itemData._id ? 'PUT' : 'POST';
      const url = itemData._id ? `/api/menu/${itemData._id}` : '/api/menu';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(itemData),
      });
      if (res.ok) {
        setEditingItem(null);
        void fetchData();
      } else {
        throw new Error('Não foi possível salvar o item. Tente novamente.');
      }
    },
    [fetchData]
  );

  const handleDeleteItem = useCallback(
    async (id: string, name: string) => {
      const confirmed = await confirm({
        title: 'Excluir item?',
        message: `O item "${name}" será removido do cardápio. Deseja continuar?`,
        confirmLabel: 'Excluir item',
        destructive: true,
      });
      if (!confirmed) return;

      setDeleteError(null);
      setDeletingItems((prev) => new Set(prev).add(id));
      try {
        const res = await fetch(`/api/menu/${id}`, { method: 'DELETE' });
        if (res.ok) {
          setMenuItems((prev) => prev.filter((item) => item._id !== id));
        } else {
          setDeleteError('Não foi possível excluir o item. Tente novamente.');
        }
      } catch {
        setDeleteError('Erro de conexão ao excluir o item. Tente novamente.');
      } finally {
        setDeletingItems((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    },
    [confirm]
  );

  const handleOpenEdit = useCallback((item: MenuItem) => {
    setEditingItem(item);
  }, []);

  const filteredItems = useMemo(() => {
    const query = normalizedText(searchQuery);
    return menuItems.filter((item) => {
      if (selectedCategory !== 'todas' && item.category !== selectedCategory) return false;
      if (!query) return true;
      return normalizedText(`${item.name} ${item.description || ''}`).includes(query);
    });
  }, [menuItems, selectedCategory, searchQuery]);

  return (
    <div className="space-y-6">
      {confirmationDialog}

      <PageHeader
        eyebrow="Gestão · Catálogo"
        title="Cardápio"
        description="Organize seus produtos, disponibilidade, bordas, tamanhos e categorias."
      >
        <div
          role="group"
          aria-label="Seções do cardápio"
          className="inline-flex rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-1"
        >
          <button
            type="button"
            aria-pressed={activeTab === 'menu'}
            onClick={() => setActiveTab('menu')}
            className={cn(
              'inline-flex items-center gap-1.5 min-h-9 rounded-lg px-3.5 text-xs font-semibold transition-all cursor-pointer',
              activeTab === 'menu'
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-100'
            )}
          >
            <LuLayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            Itens
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'categories'}
            onClick={() => setActiveTab('categories')}
            className={cn(
              'inline-flex items-center gap-1.5 min-h-9 rounded-lg px-3.5 text-xs font-semibold transition-all cursor-pointer',
              activeTab === 'categories'
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-100'
            )}
          >
            <LuTag className="h-3.5 w-3.5" aria-hidden="true" />
            Categorias
          </button>
        </div>
      </PageHeader>

      {deleteError && (
        <p
          role="alert"
          className="rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {deleteError}
        </p>
      )}

      {activeTab === 'menu' ? (
        <div className="space-y-5">
          {/* Toolbar */}
          <Surface>
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                ariaLabel="Buscar item do cardápio"
                placeholder="Buscar produto por nome ou descrição…"
                className="flex-1"
              />
              <AdminSelect
                aria-label="Filtrar itens por categoria"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="md:w-64"
              >
                <option value="todas">Todas as categorias</option>
                {categories.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.icon ? `${cat.icon} ` : ''}
                    {cat.label}
                  </option>
                ))}
              </AdminSelect>
              <AdminButton
                variant="primary"
                className="shrink-0"
                onClick={() => setEditingItem({})}
              >
                <LuPlus className="h-4 w-4" aria-hidden="true" />
                Novo item
              </AdminButton>
            </div>

            <div className="mt-3 pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
              <span role="status" className="tabular-nums">
                Exibindo <strong className="text-zinc-200">{filteredItems.length}</strong>{' '}
                {filteredItems.length === 1 ? 'item' : 'itens'}
                {menuItems.length !== filteredItems.length ? ` de ${menuItems.length}` : ''}
              </span>
              {(searchQuery || selectedCategory !== 'todas') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('todas');
                  }}
                  className="text-zinc-300 hover:text-white underline cursor-pointer"
                >
                  Limpar filtros
                </button>
              )}
            </div>
          </Surface>

          {availabilityError && (
            <p
              role="alert"
              className="rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              {availabilityError}
            </p>
          )}

          {loading ? (
            <SkeletonCardGrid count={6} cols="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" />
          ) : error ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-4 text-sm text-red-200"
            >
              <span>{error}</span>
              <AdminButton size="sm" variant="secondary" onClick={() => void fetchData()}>
                Tentar novamente
              </AdminButton>
            </div>
          ) : filteredItems.length === 0 ? (
            <EmptyState
              icon={<LuBookOpen />}
              title="Nenhum item encontrado"
              description={
                searchQuery || selectedCategory !== 'todas'
                  ? 'Ajuste a busca ou selecione outra categoria.'
                  : 'Use “Novo item” para cadastrar o primeiro produto do cardápio.'
              }
              action={
                <AdminButton variant="primary" onClick={() => setEditingItem({})}>
                  <LuPlus className="h-4 w-4" aria-hidden="true" />
                  Novo item
                </AdminButton>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredItems.map((item) => (
                <MenuProductCard
                  key={item._id}
                  item={item}
                  categoryLabel={categoryLabelMap.get(item.category)}
                  toggling={togglingItems.has(item._id)}
                  deleting={deletingItems.has(item._id)}
                  onToggleAvailability={handleAvailabilityChange}
                  onEdit={handleOpenEdit}
                  onDelete={handleDeleteItem}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <MenuCategoriesTab categories={categories} onUpdate={() => void fetchData()} />
      )}

      <AnimatePresence>
        {editingItem && (
          <MenuItemEditorModal
            key={editingItem._id || 'new-item'}
            item={editingItem}
            categories={categories}
            onClose={() => setEditingItem(null)}
            onSave={handleSaveItem}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
