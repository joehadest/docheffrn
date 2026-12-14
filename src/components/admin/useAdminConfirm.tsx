'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { LuTriangleAlert } from 'react-icons/lu';
import { AdminButton, AdminModal } from './ui';

type Confirmation = {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
};

/** Accessible alertdialog confirmation flow shared across admin modules. */
export function useAdminConfirm() {
  const id = useId();
  const [prompt, setPrompt] = useState<Confirmation | null>(null);
  const pending = useRef<((confirmed: boolean) => void) | null>(null);

  const confirm = useCallback(
    (options: Confirmation) =>
      new Promise<boolean>((resolve) => {
        pending.current?.(false);
        pending.current = resolve;
        setPrompt(options);
      }),
    []
  );

  const settle = useCallback((confirmed: boolean) => {
    pending.current?.(confirmed);
    pending.current = null;
    setPrompt(null);
  }, []);

  useEffect(
    () => () => {
      pending.current?.(false);
    },
    []
  );

  const confirmationDialog = prompt && (
    <AdminModal
      id={`admin-confirm-${id}`}
      role="alertdialog"
      describedBy={`admin-confirm-message-${id}`}
      title={prompt.title}
      icon={<LuTriangleAlert />}
      iconTone={prompt.destructive ? 'ember' : 'amber'}
      onClose={() => settle(false)}
      size="sm"
      footer={
        <div className="flex w-full sm:w-auto items-center justify-end gap-2.5">
          <AdminButton variant="secondary" className="flex-1 sm:flex-initial" onClick={() => settle(false)}>
            Cancelar
          </AdminButton>
          <AdminButton
            variant={prompt.destructive ? 'danger' : 'primary'}
            className="flex-1 sm:flex-initial"
            onClick={() => settle(true)}
          >
            {prompt.confirmLabel}
          </AdminButton>
        </div>
      }
    >
      <p id={`admin-confirm-message-${id}`} className="text-sm text-zinc-300 leading-relaxed break-words">
        {prompt.message}
      </p>
    </AdminModal>
  );

  return { confirm, confirmationDialog };
}
