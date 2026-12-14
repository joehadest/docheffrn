'use client';

import React, { useState, type FormEvent } from 'react';
import { LuSave, LuSmile, LuTag } from 'react-icons/lu';
import EmojiPicker, { type EmojiClickData, Theme } from 'emoji-picker-react';
import { AdminButton, AdminInput, AdminModal, FieldLabel } from '../ui';

export interface AdminCategoryRecord {
  _id?: string;
  value: string;
  label: string;
  icon?: string;
  order?: number;
  allowHalfAndHalf?: boolean;
}

export function MenuCategoryEditorModal({
  category,
  onClose,
  onSaved,
}: {
  category: AdminCategoryRecord;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = Boolean(category._id);
  const [form, setForm] = useState(() => ({
    value: category.value || '',
    label: category.label || '',
    icon: category.icon || '',
    order: category.order || 0,
    allowHalfAndHalf: category.allowHalfAndHalf || false,
  }));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPicker, setShowPicker] = useState(false);

  const onEmojiClick = (emojiData: EmojiClickData) => {
    setForm((prev) => ({ ...prev, icon: emojiData.emoji }));
    setShowPicker(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const method = isEdit ? 'PUT' : 'POST';
      const body = isEdit ? { ...form, _id: category._id } : form;
      const res = await fetch('/api/categories', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        onSaved();
        onClose();
      } else {
        setError(data.error || 'Erro ao salvar categoria.');
      }
    } catch {
      setError('Erro de conexão.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminModal
      id="category-modal-title"
      eyebrow="Cardápio · Organização"
      title={isEdit ? 'Editar categoria' : 'Nova categoria'}
      description={
        isEdit
          ? `Atualize as opções da categoria ${category.label}.`
          : 'Defina como esta categoria aparece no cardápio.'
      }
      icon={<LuTag />}
      onClose={onClose}
      busy={loading}
      size="md"
      footer={
        <div className="flex w-full sm:w-auto items-center justify-end gap-2.5">
          <AdminButton
            variant="secondary"
            className="flex-1 sm:flex-initial"
            disabled={loading}
            onClick={onClose}
          >
            Cancelar
          </AdminButton>
          <AdminButton
            type="submit"
            form="admin-category-form"
            variant="primary"
            className="flex-1 sm:flex-initial"
            loading={loading}
          >
            <LuSave className="h-4 w-4" aria-hidden="true" />
            {isEdit ? 'Salvar alterações' : 'Criar categoria'}
          </AdminButton>
        </div>
      }
    >
      <form id="admin-category-form" onSubmit={handleSubmit} className="space-y-5">
        <div>
          <FieldLabel htmlFor="admin-category-name" required>
            Nome da categoria
          </FieldLabel>
          <AdminInput
            id="admin-category-name"
            type="text"
            value={form.label}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                label: e.target.value,
                value: e.target.value.toLowerCase().replace(/\s+/g, '-'),
              }))
            }
            placeholder="Ex: Pizzas"
            required
          />
          {form.value && (
            <p className="mt-1.5 text-xs text-zinc-500">
              Slug: <span className="font-mono text-zinc-300">{form.value}</span>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-8">
            <FieldLabel htmlFor="admin-category-icon">Ícone (Emoji)</FieldLabel>
            <div className="relative">
              <AdminInput
                id="admin-category-icon"
                type="text"
                value={form.icon}
                onChange={(e) => setForm((prev) => ({ ...prev, icon: e.target.value }))}
                placeholder="Ex: 🍕"
                className="pr-11"
              />
              <button
                type="button"
                aria-label="Escolher emoji da categoria"
                aria-expanded={showPicker}
                onClick={() => setShowPicker((v) => !v)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.08] hover:text-zinc-100 transition-colors cursor-pointer"
              >
                <LuSmile className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="sm:col-span-4">
            <FieldLabel htmlFor="admin-category-order">Ordem</FieldLabel>
            <AdminInput
              id="admin-category-order"
              type="number"
              min={0}
              value={form.order}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, order: parseInt(e.target.value, 10) || 0 }))
              }
              className="tabular-nums"
            />
          </div>
        </div>

        {showPicker && (
          <div className="rounded-2xl overflow-hidden border border-white/[0.1]">
            <EmojiPicker
              width="100%"
              height={300}
              theme={Theme.DARK}
              searchPlaceHolder="Pesquisar emoji"
              previewConfig={{ showPreview: false }}
              onEmojiClick={onEmojiClick}
            />
          </div>
        )}

        <label className="flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 cursor-pointer hover:bg-white/[0.04] transition-colors select-none">
          <input
            type="checkbox"
            className="form-checkbox mt-0.5 shrink-0"
            checked={form.allowHalfAndHalf}
            onChange={(e) => setForm((prev) => ({ ...prev, allowHalfAndHalf: e.target.checked }))}
          />
          <div>
            <p className="text-sm font-semibold text-zinc-100">Permitir Meio a Meio</p>
            <p className="text-xs text-zinc-400 mt-0.5">
              Clientes poderão dividir o item em dois sabores diferentes.
            </p>
          </div>
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/35 bg-red-500/12 px-3.5 py-2.5 text-xs text-red-200"
          >
            {error}
          </p>
        )}
      </form>
    </AdminModal>
  );
}
