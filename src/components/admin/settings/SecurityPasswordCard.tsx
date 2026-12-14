'use client';

import React, { useState, type FormEvent } from 'react';
import { LuCircleCheck, LuEye, LuEyeOff, LuKeyRound } from 'react-icons/lu';
import { AdminButton, AdminInput, FieldLabel, SectionHeader, Surface } from '../ui';

export function SecurityPasswordCard() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFeedback(null);

    if (newPassword.length < 6) {
      setFeedback({ ok: false, text: 'A nova senha deve ter pelo menos 6 caracteres.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ ok: false, text: 'A confirmação da nova senha não confere.' });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setFeedback({
          ok: true,
          text: 'Senha atualizada com sucesso. Outras sessões antigas foram encerradas.',
        });
      } else {
        setFeedback({ ok: false, text: data.message || 'Não foi possível alterar a senha.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'Erro de conexão ao atualizar a senha.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Surface className="space-y-4">
      <SectionHeader
        title="Segurança e senha de acesso"
        description="Altere a senha administrativa do painel. Ao salvar, sessões anteriores são revogadas."
        icon={<LuKeyRound />}
        action={
          <AdminButton
            size="sm"
            variant="ghost"
            onClick={() => setShowPasswords((prev) => !prev)}
          >
            {showPasswords ? (
              <>
                <LuEyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Ocultar
              </>
            ) : (
              <>
                <LuEye className="h-3.5 w-3.5" aria-hidden="true" />
                Mostrar
              </>
            )}
          </AdminButton>
        }
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <div>
          <FieldLabel htmlFor="admin-current-password" required>
            Senha atual
          </FieldLabel>
          <AdminInput
            id="admin-current-password"
            type={showPasswords ? 'text' : 'password'}
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>
        <div>
          <FieldLabel htmlFor="admin-new-password" required>
            Nova senha
          </FieldLabel>
          <AdminInput
            id="admin-new-password"
            type={showPasswords ? 'text' : 'password'}
            autoComplete="new-password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
          />
        </div>
        <div>
          <FieldLabel htmlFor="admin-confirm-password" required>
            Confirmar nova senha
          </FieldLabel>
          <AdminInput
            id="admin-confirm-password"
            type={showPasswords ? 'text' : 'password'}
            autoComplete="new-password"
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repita a nova senha"
          />
        </div>

        <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
          {feedback ? (
            <p
              role={feedback.ok ? 'status' : 'alert'}
              className={
                feedback.ok
                  ? 'inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300'
                  : 'text-xs font-medium text-red-300'
              }
            >
              {feedback.ok && <LuCircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" />}
              {feedback.text}
            </p>
          ) : (
            <span className="text-xs text-zinc-500">
              Recomendamos uma senha forte com letras, números e símbolos.
            </span>
          )}
          <AdminButton
            type="submit"
            variant="secondary"
            loading={saving}
            disabled={!currentPassword || !newPassword || !confirmPassword}
          >
            Atualizar senha
          </AdminButton>
        </div>
      </form>
    </Surface>
  );
}
