'use client';

import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { LuBell, LuCircleCheck, LuCircleX, LuInfo, LuX, LuArrowRight } from 'react-icons/lu';
import { cn } from './cn';

export function AdminToast({
  message,
  tone = 'info',
  duration = 4000,
  onDone,
}: {
  message: string;
  tone?: 'info' | 'success' | 'error';
  duration?: number;
  onDone: () => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, duration);
    return () => window.clearTimeout(timer);
  }, [duration, onDone]);

  const toneStyle =
    tone === 'success'
      ? 'border-emerald-500/35 bg-[#0E1915] text-emerald-200'
      : tone === 'error'
      ? 'border-red-500/40 bg-[#1C1012] text-red-200'
      : 'border-white/[0.14] bg-[#18181D] text-zinc-100';

  const Icon = tone === 'success' ? LuCircleCheck : tone === 'error' ? LuCircleX : LuInfo;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.96 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live="polite"
      className={cn(
        'fixed bottom-24 lg:bottom-6 right-4 left-4 sm:left-auto sm:right-6 z-[95] sm:max-w-sm',
        'flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.9)] backdrop-blur-md',
        toneStyle
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="flex-1 text-sm font-medium leading-snug">{message}</span>
      <button
        type="button"
        onClick={onDone}
        aria-label="Fechar aviso"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-current/70 hover:bg-white/10 hover:text-current transition-colors cursor-pointer"
      >
        <LuX className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </motion.div>
  );
}

export function NewOrderAlertBanner({
  title = 'Novo pedido recebido',
  message,
  onOpenOrders,
  onDismiss,
}: {
  title?: string;
  message: string;
  onOpenOrders?: () => void;
  onDismiss: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.97 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      role="status"
      aria-live="polite"
      className="fixed top-4 left-4 right-4 sm:left-auto sm:right-6 z-[96] sm:w-full sm:max-w-md"
    >
      <div className="relative overflow-hidden rounded-2xl border border-red-500/45 bg-[#181113]/95 p-4 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.95),0_0_40px_-16px_rgba(239,68,68,0.55)] backdrop-blur-xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-red-600 via-amber-400 to-red-600"
        />
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/35 bg-red-500/15 text-red-300"
          >
            <LuBell className="h-5 w-5 animate-bounce" />
          </span>
          <div className="flex-1 min-w-0">
            <h4 className="font-display text-sm font-bold text-white">{title}</h4>
            <p className="mt-0.5 text-xs text-zinc-300 leading-relaxed">{message}</p>
            {onOpenOrders && (
              <button
                type="button"
                onClick={onOpenOrders}
                className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-red-300 hover:text-red-200 transition-colors cursor-pointer"
              >
                Ver na Central de Pedidos
                <LuArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fechar notificação"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <LuX className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
