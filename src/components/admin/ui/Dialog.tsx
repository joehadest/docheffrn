'use client';

import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { LuX } from 'react-icons/lu';
import { cn } from './cn';

/** Focus trap, Escape handling, body scroll lock and focus restoration for accessible admin dialogs. */
export function useFocusTrapDialog(open: boolean, onClose: () => void, busy = false) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const busyRef = useRef(busy);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const panel = ref.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    const workspace = document.querySelector<HTMLElement>('[data-admin-workspace="true"]');
    const previousInert = workspace?.inert;

    if (workspace && !workspace.contains(panel)) {
      workspace.inert = true;
    }
    document.body.style.overflow = 'hidden';

    const getFocusables = () =>
      Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]'
        )
      ).filter((el) => el.getClientRects().length > 0);

    (getFocusables()[0] || panel).focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (!busyRef.current) closeRef.current();
        return;
      }
      if (event.key === 'Tab') {
        const elements = getFocusables();
        if (!elements.length) {
          event.preventDefault();
          panel.focus();
          return;
        }
        const first = elements[0];
        const last = elements[elements.length - 1];
        if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    panel.addEventListener('keydown', handleKeyDown);
    return () => {
      panel.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (workspace) workspace.inert = previousInert || false;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [open]);

  return ref;
}

export interface AdminModalProps {
  id: string;
  title: string;
  description?: string;
  eyebrow?: string;
  describedBy?: string;
  role?: 'dialog' | 'alertdialog';
  icon?: React.ReactNode;
  iconTone?: 'ember' | 'amber' | 'neutral';
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  navigation?: React.ReactNode;
  sidebarNavigation?: React.ReactNode;
  size?: 'sm' | 'md' | 'wide' | 'xl';
  busy?: boolean;
  sectionKey?: string;
  className?: string;
}

const sizeClasses: Record<NonNullable<AdminModalProps['size']>, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-xl',
  wide: 'sm:max-w-3xl',
  xl: 'sm:max-w-4xl',
};

const iconToneClasses = {
  ember: 'border-red-500/35 bg-red-500/15 text-red-300',
  amber: 'border-amber-500/35 bg-amber-500/15 text-amber-300',
  neutral: 'border-white/[0.1] bg-white/[0.05] text-zinc-200',
};

export function AdminModal({
  id,
  title,
  description,
  eyebrow,
  describedBy,
  role = 'dialog',
  icon,
  iconTone = 'ember',
  onClose,
  children,
  footer,
  navigation,
  sidebarNavigation,
  size = 'md',
  busy = false,
  sectionKey,
  className,
}: AdminModalProps) {
  const dialogRef = useFocusTrapDialog(true, onClose, busy);
  const bodyRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [sectionKey]);

  const handleBackdropClick = () => {
    if (!busy) onClose();
  };

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-4 md:p-6"
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.16 }}
      onClick={handleBackdropClick}
    >
      <motion.div
        ref={dialogRef}
        role={role}
        aria-modal="true"
        aria-labelledby={id}
        aria-describedby={describedBy || (description ? `${id}-description` : undefined)}
        aria-busy={busy || undefined}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
        animate={reducedMotion ? undefined : { opacity: 1, y: 0, scale: 1 }}
        exit={reducedMotion ? undefined : { opacity: 0, y: 14, scale: 0.98 }}
        transition={{ duration: reducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          'relative flex flex-col w-full overflow-hidden outline-none',
          'max-h-[calc(100dvh-max(0.75rem,env(safe-area-inset-top)))] sm:max-h-[min(860px,calc(100dvh-3rem))]',
          'rounded-t-3xl sm:rounded-2xl border border-b-0 sm:border-b border-white/[0.12]',
          'bg-[#131317] text-zinc-100 shadow-[0_32px_96px_-20px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.04)]',
          sizeClasses[size],
          className
        )}
      >
        {/* Top ember highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-red-500/60 to-transparent"
        />

        {/* Header */}
        <header className="flex items-start gap-3.5 px-4 py-4 sm:px-6 sm:py-5 border-b border-white/[0.08] bg-gradient-to-b from-white/[0.03] to-transparent shrink-0">
          {icon && (
            <span
              aria-hidden="true"
              className={cn(
                'flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border text-lg',
                iconToneClasses[iconTone]
              )}
            >
              {icon}
            </span>
          )}
          <div className="flex-1 min-w-0">
            {eyebrow && (
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-red-400 mb-0.5">
                {eyebrow}
              </p>
            )}
            <h2
              id={id}
              className="font-display text-lg sm:text-xl font-bold tracking-tight text-white leading-snug break-words"
            >
              {title}
            </h2>
            {description && (
              <p
                id={`${id}-description`}
                className="mt-0.5 text-xs sm:text-sm text-zinc-400 leading-relaxed break-words"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label={`Fechar ${title.toLocaleLowerCase('pt-BR')}`}
            className="no-print flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1] hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
          >
            <LuX className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Optional top navigation */}
        {navigation && (
          <div className="shrink-0 px-4 pt-3 sm:px-6 border-b border-white/[0.06] bg-[#101014]">
            {navigation}
          </div>
        )}

        {/* Body (with optional desktop sidebar tabs) */}
        {sidebarNavigation ? (
          <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
            <aside className="shrink-0 border-b md:border-b-0 md:border-r border-white/[0.08] bg-[#0F0F13] p-3 md:w-52 md:p-4">
              {sidebarNavigation}
            </aside>
            <div ref={bodyRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
              {children}
            </div>
          </div>
        ) : (
          <div ref={bodyRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
            {children}
          </div>
        )}

        {/* Sticky footer */}
        {footer && (
          <footer className="no-print shrink-0 flex flex-wrap items-center justify-end gap-2.5 border-t border-white/[0.08] bg-[#0E0E12]/95 px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4">
            {footer}
          </footer>
        )}
      </motion.div>
    </motion.div>
  );
}
