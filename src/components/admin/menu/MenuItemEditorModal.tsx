'use client';

import React, { useState } from 'react';
import {
  LuFlame,
  LuImage,
  LuInfo,
  LuPencil,
  LuPizza,
  LuPlus,
  LuSave,
  LuTrash2,
} from 'react-icons/lu';
import type { MenuItem } from '@/types/menu';
import { resolveBorderSizePrice } from '@/utils/priceCalculator';
import {
  AdminButton,
  AdminInput,
  AdminModal,
  AdminSelect,
  AdminTextarea,
  FieldLabel,
  cn,
} from '../ui';

type ItemEditorSection = 'basic' | 'image' | 'options' | 'ingredients';

const TABS: {
  id: ItemEditorSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'basic', label: 'Básico', icon: LuInfo },
  { id: 'image', label: 'Imagem', icon: LuImage },
  { id: 'options', label: 'Opções', icon: LuPizza },
  { id: 'ingredients', label: 'Ingredientes', icon: LuFlame },
];

function ItemImagePreview({ src, name }: { src: string; name: string }) {
  const [status, setStatus] = useState<'empty' | 'loading' | 'ready' | 'error'>(
    src ? 'loading' : 'empty'
  );

  return (
    <figure
      aria-label="Prévia completa da imagem"
      className="relative flex min-h-[240px] max-h-[340px] w-full items-center justify-center overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0A0A0D] p-3"
    >
      {src && status !== 'error' && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name ? `Prévia de ${name}` : 'Prévia da imagem do produto'}
          className={cn(
            'max-h-[300px] w-auto max-w-full rounded-xl object-contain transition-opacity duration-200',
            status === 'ready' ? 'opacity-100' : 'opacity-0'
          )}
          onLoad={() => setStatus('ready')}
          onError={() => setStatus('error')}
        />
      )}

      {status !== 'ready' && (
        <div
          role={status === 'empty' ? undefined : 'status'}
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center"
        >
          {status === 'loading' ? (
            <span className="h-6 w-6 rounded-full border-2 border-red-500 border-t-transparent animate-spin" />
          ) : (
            <LuImage className="h-8 w-8 text-zinc-600" aria-hidden="true" />
          )}
          <strong className="text-sm font-semibold text-zinc-200">
            {status === 'loading'
              ? 'Carregando imagem…'
              : status === 'error'
              ? 'Não foi possível carregar a imagem'
              : 'Sua imagem aparece aqui'}
          </strong>
          <p className="text-xs text-zinc-500 max-w-xs">
            {status === 'loading'
              ? 'A prévia aparecerá assim que a foto carregar.'
              : status === 'error'
              ? 'Verifique o link informado e tente novamente.'
              : 'Cole a URL direta da foto para visualizar a imagem inteira.'}
          </p>
        </div>
      )}
    </figure>
  );
}

export function MenuItemEditorModal({
  item,
  onClose,
  onSave,
  categories,
}: {
  item: Partial<MenuItem>;
  onClose: () => void;
  onSave: (itemData: Partial<MenuItem>) => Promise<void>;
  categories: { value: string; label: string }[];
}) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [name, setName] = useState(item.name || '');
  const [description, setDescription] = useState(item.description || '');
  const [price, setPrice] = useState(item.price || 0);
  const [category, setCategory] = useState(item.category || categories[0]?.value || '');
  const [image, setImage] = useState(item.image || '');
  const [destaque, setDestaque] = useState(item.destaque || false);

  const [sizes, setSizes] = useState<Array<{ id: string; name: string; price: number }>>(() =>
    Object.entries(item.sizes || {}).map(([sizeName, sizePrice]) => ({
      id: `${sizeName}-${Math.random()}`,
      name: sizeName,
      price: sizePrice as number,
    }))
  );

  const [borders, setBorders] = useState<
    Array<{ id: string; name: string; prices: Record<string, number> }>
  >(() =>
    Object.entries(item.borderOptions || {}).map(([borderName, value]) => {
      let prices: Record<string, number>;
      if (typeof value === 'number') {
        prices = {};
        Object.keys(item.sizes || {}).forEach((sizeKey) => {
          if (sizeKey) prices[sizeKey] = value;
        });
      } else {
        prices = { ...(value as Record<string, number>) };
      }
      return { id: `${borderName}-${Math.random()}`, name: borderName, prices };
    })
  );

  const [extras, setExtras] = useState<Array<{ id: string; name: string; price: number }>>(() =>
    Object.entries(item.extraOptions || {}).map(([extraName, extraPrice]) => ({
      id: `${extraName}-${Math.random()}`,
      name: extraName,
      price: extraPrice as number,
    }))
  );

  const [ingredients, setIngredients] = useState<Array<{ id: string; value: string }>>(() =>
    (item.ingredients || []).map((value) => ({
      id: `${value}-${Math.random()}`,
      value,
    }))
  );

  const [tab, setTab] = useState<ItemEditorSection>('basic');

  const handleSave = async () => {
    if (saving) return;
    if (!name.trim() || !category || !Number.isFinite(price) || price < 0) {
      setSaveError('Informe o nome, a categoria e um preço válido.');
      setTab('basic');
      return;
    }

    setSaving(true);
    setSaveError('');

    const sizesObj: Record<string, number> = {};
    sizes.forEach((s) => {
      if (s.name) sizesObj[s.name] = s.price;
    });

    const bordersObj: Record<string, Record<string, number>> = {};
    borders.forEach((b) => {
      if (!b.name) return;
      const prices: Record<string, number> = {};
      sizes.forEach((s) => {
        if (s.name) prices[s.name] = resolveBorderSizePrice(b.prices, s.name) ?? 0;
      });
      bordersObj[b.name] = prices;
    });

    const extrasObj: Record<string, number> = {};
    extras.forEach((e) => {
      if (e.name) extrasObj[e.name] = e.price;
    });

    const ingredientsArr = ingredients.map((i) => i.value).filter((v) => v);

    try {
      await onSave({
        ...item,
        name,
        description,
        price,
        category,
        image,
        destaque,
        sizes: sizesObj,
        borderOptions: bordersObj,
        extraOptions: extrasObj,
        ingredients: ingredientsArr,
      });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Erro ao salvar o item.');
    } finally {
      setSaving(false);
    }
  };

  const namedSizes = sizes.filter((s) => s.name);

  return (
    <AdminModal
      id="item-modal-title"
      eyebrow="Cardápio · Editor de produto"
      title={item._id ? 'Editar item' : 'Novo item'}
      description={
        item._id
          ? `Atualize as informações e opções de ${item.name}.`
          : 'Organize as informações, foto e opções do produto.'
      }
      icon={item._id ? <LuPencil /> : <LuPlus />}
      onClose={onClose}
      size="xl"
      busy={saving}
      sectionKey={tab}
      sidebarNavigation={
        <div className="space-y-3">
          <p className="hidden md:block text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500 px-2">
            Seções do item
          </p>
          <nav
            aria-label="Seções do item"
            className="grid grid-cols-4 md:grid-cols-1 gap-1.5"
          >
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTab(id)}
                  className={cn(
                    'flex flex-col md:flex-row items-center justify-center md:justify-start gap-1.5 md:gap-2.5 min-h-11 md:min-h-10 rounded-xl px-2 md:px-3 py-2 text-[11px] md:text-sm font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-red-500/15 text-white border border-red-500/30'
                      : 'text-zinc-400 border border-transparent hover:bg-white/[0.05] hover:text-zinc-100'
                  )}
                >
                  <Icon
                    className={cn('h-4 w-4 shrink-0', active ? 'text-red-400' : 'text-zinc-500')}
                    aria-hidden="true"
                  />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </nav>
          <p className="hidden md:block text-[11px] text-zinc-500 px-2 leading-relaxed">
            Preencha cada seção e salve quando terminar.
          </p>
        </div>
      }
      footer={
        <div className="flex flex-col w-full gap-2.5">
          {saveError && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/35 bg-red-500/12 px-3 py-2 text-xs text-red-200"
            >
              {saveError}
            </p>
          )}
          <div className="flex w-full sm:w-auto sm:ml-auto items-center justify-end gap-2.5">
            <AdminButton
              variant="secondary"
              className="flex-1 sm:flex-initial"
              disabled={saving}
              onClick={onClose}
            >
              Cancelar
            </AdminButton>
            <AdminButton
              variant="primary"
              className="flex-1 sm:flex-initial"
              loading={saving}
              onClick={() => void handleSave()}
            >
              <LuSave className="h-4 w-4" aria-hidden="true" />
              {item._id ? 'Salvar alterações' : 'Salvar item'}
            </AdminButton>
          </div>
        </div>
      }
    >
      {tab === 'basic' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-8">
              <FieldLabel htmlFor="admin-item-name" required>
                Nome
              </FieldLabel>
              <AdminInput
                id="admin-item-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Pizza Calabresa"
                required
              />
            </div>
            <div className="sm:col-span-4">
              <FieldLabel htmlFor="admin-item-price" required>
                Preço base (R$)
              </FieldLabel>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-xs text-zinc-500">
                  R$
                </span>
                <AdminInput
                  id="admin-item-price"
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                  step="0.01"
                  min="0"
                  className="pl-10 tabular-nums"
                  required
                />
              </div>
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="admin-item-category" required>
              Categoria
            </FieldLabel>
            <AdminSelect
              id="admin-item-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </AdminSelect>
          </div>

          <div>
            <FieldLabel htmlFor="admin-item-description">Descrição</FieldLabel>
            <AdminTextarea
              id="admin-item-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Descrição curta do produto exibida no cardápio…"
            />
          </div>

          <label className="flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 cursor-pointer hover:bg-white/[0.04] transition-colors select-none">
            <input
              type="checkbox"
              checked={destaque}
              onChange={(e) => setDestaque(e.target.checked)}
              className="form-checkbox mt-0.5 shrink-0"
            />
            <div>
              <p className="text-sm font-semibold text-zinc-100">Item em destaque</p>
              <p className="text-xs text-zinc-400 mt-0.5">
                Exibe o produto na seção de destaques do cardápio público.
              </p>
            </div>
          </label>
        </div>
      )}

      {tab === 'image' && (
        <div className="space-y-4">
          <div>
            <h3 className="font-display text-base font-bold text-white">Imagem do produto</h3>
            <p className="text-xs text-zinc-400 mt-0.5">Confira a foto inteira antes de salvar.</p>
          </div>

          <div>
            <FieldLabel htmlFor="admin-item-image">URL da imagem</FieldLabel>
            <AdminInput
              id="admin-item-image"
              type="url"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://exemplo.com/imagem.jpg ou /pizzas/calabresa.jpg"
              aria-describedby="admin-item-image-help"
            />
            <p id="admin-item-image-help" className="mt-1.5 text-xs text-zinc-500">
              Cole o link direto ou caminho local da foto exibida no cardápio.
            </p>
          </div>

          <ItemImagePreview key={image} src={image} name={name} />
        </div>
      )}

      {tab === 'options' && (
        <div className="space-y-5">
          {/* Tamanhos */}
          <section className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-zinc-300">
                Tamanhos e preços
              </h3>
              <AdminButton
                size="sm"
                variant="secondary"
                onClick={() => setSizes([...sizes, { id: `new-${Date.now()}`, name: '', price: 0 }])}
              >
                <LuPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Adicionar tamanho
              </AdminButton>
            </div>

            {sizes.length === 0 ? (
              <p className="text-xs text-zinc-500">Nenhum tamanho cadastrado (será usado apenas o preço base).</p>
            ) : (
              <div className="space-y-2">
                {sizes.map((size, idx) => (
                  <div
                    key={size.id}
                    className="grid grid-cols-[minmax(0,1fr)_110px_40px] items-center gap-2"
                  >
                    <AdminInput
                      type="text"
                      aria-label={`Nome do tamanho ${idx + 1}`}
                      value={size.name}
                      onChange={(e) => {
                        const next = [...sizes];
                        next[idx] = { ...size, name: e.target.value };
                        setSizes(next);
                      }}
                      placeholder="Ex: P, M, G"
                    />
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-[11px] text-zinc-500">
                        R$
                      </span>
                      <AdminInput
                        type="number"
                        aria-label={`Preço do tamanho ${idx + 1}`}
                        value={size.price}
                        onChange={(e) => {
                          const next = [...sizes];
                          next[idx] = { ...size, price: parseFloat(e.target.value) || 0 };
                          setSizes(next);
                        }}
                        step="0.01"
                        min="0"
                        className="pl-8 tabular-nums"
                      />
                    </div>
                    <AdminButton
                      variant="ghost"
                      size="icon"
                      className="text-zinc-400 hover:text-rose-300 hover:bg-rose-500/12"
                      aria-label="Remover tamanho"
                      onClick={() => setSizes(sizes.filter((_, i) => i !== idx))}
                    >
                      <LuTrash2 className="h-4 w-4" aria-hidden="true" />
                    </AdminButton>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Bordas */}
          <section className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-zinc-300">
                  Opções de borda
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  O preço da borda pode variar por tamanho.
                </p>
              </div>
              <AdminButton
                size="sm"
                variant="secondary"
                onClick={() =>
                  setBorders([...borders, { id: `new-${Date.now()}`, name: '', prices: {} }])
                }
              >
                <LuPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Adicionar borda
              </AdminButton>
            </div>

            {borders.length === 0 ? (
              <p className="text-xs text-zinc-500">Nenhuma opção de borda configurada.</p>
            ) : (
              <div className="space-y-3">
                {borders.map((border, idx) => (
                  <div
                    key={border.id}
                    className="rounded-xl border border-white/[0.07] bg-[#0D0D11] p-3 space-y-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <AdminInput
                        type="text"
                        aria-label={`Nome da borda ${idx + 1}`}
                        value={border.name}
                        onChange={(e) => {
                          const next = [...borders];
                          next[idx] = { ...border, name: e.target.value };
                          setBorders(next);
                        }}
                        placeholder="Ex: Catupiry, Cheddar, Chocolate"
                      />
                      <AdminButton
                        variant="ghost"
                        size="icon"
                        className="text-zinc-400 hover:text-rose-300 hover:bg-rose-500/12"
                        aria-label="Remover borda"
                        onClick={() => setBorders(borders.filter((_, i) => i !== idx))}
                      >
                        <LuTrash2 className="h-4 w-4" aria-hidden="true" />
                      </AdminButton>
                    </div>

                    {namedSizes.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {namedSizes.map((size) => (
                          <div
                            key={size.name}
                            className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] pl-2.5 pr-1.5 py-1.5"
                          >
                            <span className="text-[11px] font-bold uppercase text-zinc-400">
                              {size.name}
                            </span>
                            <div className="relative w-24">
                              <span className="pointer-events-none absolute inset-y-0 left-2 flex items-center text-[10px] text-zinc-500">
                                R$
                              </span>
                              <AdminInput
                                type="number"
                                aria-label={`Preço da borda ${border.name || idx + 1}, tamanho ${size.name}`}
                                value={resolveBorderSizePrice(border.prices, size.name) ?? 0}
                                onChange={(e) => {
                                  const next = [...borders];
                                  next[idx] = {
                                    ...border,
                                    prices: {
                                      ...border.prices,
                                      [size.name]: parseFloat(e.target.value) || 0,
                                    },
                                  };
                                  setBorders(next);
                                }}
                                step="0.01"
                                min="0"
                                className="min-h-8 py-1 pl-7 text-xs tabular-nums"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-500">
                        Cadastre os tamanhos acima para definir o preço da borda por tamanho.
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Extras */}
          <section className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-zinc-300">
                Adicionais / Extras
              </h3>
              <AdminButton
                size="sm"
                variant="secondary"
                onClick={() => setExtras([...extras, { id: `new-${Date.now()}`, name: '', price: 0 }])}
              >
                <LuPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Adicionar extra
              </AdminButton>
            </div>

            {extras.length === 0 ? (
              <p className="text-xs text-zinc-500">Nenhum adicional cadastrado.</p>
            ) : (
              <div className="space-y-2">
                {extras.map((extra, idx) => (
                  <div
                    key={extra.id}
                    className="grid grid-cols-[minmax(0,1fr)_110px_40px] items-center gap-2"
                  >
                    <AdminInput
                      type="text"
                      aria-label={`Nome do extra ${idx + 1}`}
                      value={extra.name}
                      onChange={(e) => {
                        const next = [...extras];
                        next[idx] = { ...extra, name: e.target.value };
                        setExtras(next);
                      }}
                      placeholder="Ex: Bacon, Cheddar extra"
                    />
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-[11px] text-zinc-500">
                        R$
                      </span>
                      <AdminInput
                        type="number"
                        aria-label={`Preço do extra ${idx + 1}`}
                        value={extra.price}
                        onChange={(e) => {
                          const next = [...extras];
                          next[idx] = { ...extra, price: parseFloat(e.target.value) || 0 };
                          setExtras(next);
                        }}
                        step="0.01"
                        min="0"
                        className="pl-8 tabular-nums"
                      />
                    </div>
                    <AdminButton
                      variant="ghost"
                      size="icon"
                      className="text-zinc-400 hover:text-rose-300 hover:bg-rose-500/12"
                      aria-label="Remover extra"
                      onClick={() => setExtras(extras.filter((_, i) => i !== idx))}
                    >
                      <LuTrash2 className="h-4 w-4" aria-hidden="true" />
                    </AdminButton>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'ingredients' && (
        <section className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-zinc-300">
                Ingredientes
              </h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Liste os ingredientes exibidos na descrição detalhada do produto.
              </p>
            </div>
            <AdminButton
              size="sm"
              variant="secondary"
              onClick={() => setIngredients([...ingredients, { id: `new-${Date.now()}`, value: '' }])}
            >
              <LuPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Adicionar ingrediente
            </AdminButton>
          </div>

          {ingredients.length === 0 ? (
            <p className="text-xs text-zinc-500">Nenhum ingrediente cadastrado.</p>
          ) : (
            <div className="space-y-2">
              {ingredients.map((ing, idx) => (
                <div key={ing.id} className="grid grid-cols-[minmax(0,1fr)_40px] items-center gap-2">
                  <AdminInput
                    type="text"
                    aria-label={`Ingrediente ${idx + 1}`}
                    value={ing.value}
                    onChange={(e) => {
                      const next = [...ingredients];
                      next[idx] = { ...ing, value: e.target.value };
                      setIngredients(next);
                    }}
                    placeholder="Ex: Mussarela, Molho artesanal, Orégano…"
                  />
                  <AdminButton
                    variant="ghost"
                    size="icon"
                    className="text-zinc-400 hover:text-rose-300 hover:bg-rose-500/12"
                    aria-label="Remover ingrediente"
                    onClick={() => setIngredients(ingredients.filter((_, i) => i !== idx))}
                  >
                    <LuTrash2 className="h-4 w-4" aria-hidden="true" />
                  </AdminButton>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </AdminModal>
  );
}
