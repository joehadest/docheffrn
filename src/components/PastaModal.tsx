'use client';
import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LuCheck,
    LuMessageSquare,
    LuMinus,
    LuPlus,
    LuRuler,
    LuShoppingBag,
    LuUtensils,
    LuX,
} from 'react-icons/lu';
import { formatCurrency } from '../utils/formatCurrency';
import { MenuItem } from '../types/menu';

interface PastaModalProps {
    item: MenuItem;
    onClose: () => void;
    onAddToCart: (quantity: number, observation: string, size?: 'P' | 'G') => void;
    submitLabel?: string;
}

const overlayVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
    exit: { opacity: 0 },
};

const panelVariants = {
    hidden: { opacity: 0, y: '100%' },
    visible: {
        opacity: 1,
        y: 0,
        transition: { type: 'spring', damping: 30, stiffness: 330 },
    },
    exit: { opacity: 0, y: '35%', transition: { duration: 0.2 } },
};

const panelVariantsDesktop = {
    hidden: { opacity: 0, scale: 0.96, y: 16 },
    visible: {
        opacity: 1,
        scale: 1,
        y: 0,
        transition: { type: 'spring', damping: 28, stiffness: 350 },
    },
    exit: { opacity: 0, scale: 0.97, y: 10, transition: { duration: 0.18 } },
};

export default function PastaModal({
    item,
    onClose,
    onAddToCart,
    submitLabel = 'Adicionar',
}: PastaModalProps) {
    const [quantity, setQuantity] = useState(1);
    const [observation, setObservation] = useState('');
    const [selectedSize, setSelectedSize] = useState<'P' | 'G'>('P');
    const [isDesktop, setIsDesktop] = useState(false);
    const [scrolledPastHero, setScrolledPastHero] = useState(false);

    useEffect(() => {
        setQuantity(1);
        setObservation('');
        setSelectedSize('P');
    }, [item]);

    useEffect(() => {
        const mq = window.matchMedia('(min-width: 640px)');
        const sync = () => setIsDesktop(mq.matches);
        sync();
        mq.addEventListener('change', sync);
        return () => mq.removeEventListener('change', sync);
    }, []);

    useEffect(() => {
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [onClose]);

    const unitPrice = item.sizes ? item.sizes[selectedSize] || item.price : item.price;
    const total = unitPrice * quantity;

    const basePrice = useMemo(() => {
        if (item.sizes && Object.keys(item.sizes).length > 0) {
            return Math.min(...Object.values(item.sizes));
        }
        return item.price;
    }, [item]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onAddToCart(quantity, observation, selectedSize);
    };

    return (
        <AnimatePresence>
            <motion.div
                className="product-modal-overlay fixed inset-0 z-[80] flex items-end justify-center bg-black/75 backdrop-blur-md sm:items-center sm:p-4"
                variants={overlayVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                onClick={onClose}
                role="dialog"
                aria-modal="true"
                aria-labelledby="pasta-modal-title"
            >
                <motion.div
                    className="product-modal-panel relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-white/10 bg-surface-raised shadow-2xl sm:max-h-[90vh] sm:max-w-[540px] sm:rounded-[26px]"
                    variants={isDesktop ? panelVariantsDesktop : panelVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    onClick={(e) => e.stopPropagation()}
                    role="document"
                >
                    <div
                        className={`product-modal-sticky-bar pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-4 py-2.5 transition-all duration-200 ${
                            scrolledPastHero
                                ? 'is-visible pointer-events-auto border-b border-white/[0.08] bg-surface-raised/95 opacity-100 shadow-sm backdrop-blur-md'
                                : 'opacity-100'
                        }`}
                    >
                        <div
                            className={`min-w-0 flex-1 transition-all duration-200 ${
                                scrolledPastHero ? 'translate-y-0 opacity-100' : '-translate-y-1 opacity-0'
                            }`}
                        >
                            <p className="truncate font-display text-sm font-bold text-ink">{item.name}</p>
                            <p className="truncate text-[11px] font-semibold tabular-nums text-ember-400">
                                {formatCurrency(total)}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className={`pointer-events-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition hover:scale-105 active:scale-95 ${
                                scrolledPastHero
                                    ? 'product-modal-close-scrolled border-white/15 bg-white/10 text-ink hover:bg-white/15'
                                    : 'product-modal-close border-white/20 bg-black/55 text-white shadow-lg backdrop-blur-md hover:bg-black/75'
                            }`}
                            aria-label="Fechar"
                        >
                            <LuX className="h-[18px] w-[18px]" aria-hidden="true" />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                        <div
                            className="product-modal-scroll flex-1 overflow-y-auto overscroll-contain"
                            onScroll={(e) => setScrolledPastHero(e.currentTarget.scrollTop > 195)}
                        >
                            <div className="product-modal-hero relative h-[242px] overflow-hidden sm:h-[264px]">
                                <div className="pointer-events-none absolute inset-x-0 top-2.5 z-20 flex justify-center sm:hidden" aria-hidden="true">
                                    <span className="h-1 w-10 rounded-full bg-white/60 shadow-sm" />
                                </div>

                                {item.image ? (
                                    <>
                                        <Image
                                            src={item.image}
                                            alt=""
                                            fill
                                            aria-hidden="true"
                                            sizes="(max-width: 640px) 100vw, 540px"
                                            className="scale-115 object-cover opacity-55 blur-2xl saturate-125"
                                            unoptimized={item.image.startsWith('http')}
                                        />
                                        <div
                                            aria-hidden="true"
                                            className="product-modal-hero-vignette absolute inset-0 bg-gradient-to-b from-black/35 via-black/10 to-black/45"
                                        />
                                        <div className="relative z-10 flex h-full w-full items-center justify-center px-5 pb-4 pt-7 sm:px-7 sm:pb-5 sm:pt-6">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={item.image}
                                                alt={item.name}
                                                className="max-h-full max-w-full rounded-2xl object-contain shadow-[0_18px_40px_-10px_rgba(0,0,0,0.7)] ring-1 ring-white/25"
                                            />
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-surface-overlay text-ink-faint">
                                        <LuUtensils className="h-12 w-12 opacity-40" aria-hidden="true" />
                                    </div>
                                )}

                                <span className="product-modal-cat-pill absolute bottom-3 left-3.5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-md">
                                    <LuUtensils className="h-3 w-3 text-amber-300" aria-hidden="true" />
                                    Massas
                                </span>
                            </div>

                            <div className="product-modal-header border-b border-white/[0.08] px-4 pb-4 pt-4 sm:px-5">
                                <div className="flex items-start justify-between gap-3">
                                    <h2
                                        id="pasta-modal-title"
                                        className="font-display text-[22px] font-extrabold leading-tight tracking-tight text-ink sm:text-2xl"
                                    >
                                        {item.name}
                                    </h2>
                                    <div className="product-modal-base-price shrink-0 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-right">
                                        <span className="block text-[9px] font-bold uppercase tracking-wider text-ink-faint">
                                            A partir de
                                        </span>
                                        <strong className="font-display text-sm font-extrabold tabular-nums text-ember-400">
                                            {formatCurrency(basePrice)}
                                        </strong>
                                    </div>
                                </div>
                                {item.description && (
                                    <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted">
                                        {item.description}
                                    </p>
                                )}
                            </div>

                            <div className="product-modal-body space-y-5 px-4 py-4 sm:px-5 sm:py-5">
                                <section>
                                    <div className="mb-3 flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2.5">
                                            <span className="product-section-icon flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-ember-400">
                                                <LuRuler className="h-3.5 w-3.5" aria-hidden="true" />
                                            </span>
                                            <div>
                                                <h3 className="product-section-title font-display text-sm font-bold leading-tight text-ink">
                                                    Tamanho
                                                </h3>
                                                <p className="product-section-hint text-[11px] leading-snug text-ink-faint">
                                                    Escolha 1 opção
                                                </p>
                                            </div>
                                        </div>
                                        <span className="product-section-badge is-selected shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                                            Selecionado
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2.5">
                                        {(['P', 'G'] as const).map((size) => {
                                            const selected = selectedSize === size;
                                            const price = item.sizes?.[size];
                                            return (
                                                <button
                                                    key={size}
                                                    type="button"
                                                    aria-pressed={selected}
                                                    onClick={() => setSelectedSize(size)}
                                                    className={`product-option ${selected ? 'is-selected' : ''} relative flex min-h-[64px] w-full items-start gap-2.5 rounded-2xl border px-3 py-3 text-left transition-all duration-150 active:scale-[0.98] ${
                                                        selected
                                                            ? 'border-ember-500/75 bg-ember-950/50 text-ink shadow-[0_6px_18px_-10px_rgba(184,45,37,0.45)]'
                                                            : 'border-white/10 bg-white/[0.03] text-ink-muted hover:border-white/20 hover:bg-white/[0.06]'
                                                    }`}
                                                >
                                                    <span
                                                        aria-hidden="true"
                                                        className={`product-option-indicator mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors ${
                                                            selected
                                                                ? 'is-selected border-ember-600 bg-ember-600 text-white'
                                                                : 'border-white/25 bg-transparent'
                                                        }`}
                                                    >
                                                        {selected && <LuCheck className="h-3 w-3 stroke-[3]" />}
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="text-[13.5px] font-semibold leading-snug">
                                                            {size === 'P' ? 'Pequena' : 'Grande'}
                                                        </div>
                                                        <div
                                                            className={`mt-1 text-xs font-bold tabular-nums ${
                                                                selected ? 'text-ember-300' : 'text-ink-faint'
                                                            }`}
                                                        >
                                                            {formatCurrency(price ?? item.price)}
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </section>

                                <section>
                                    <div className="mb-3 flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2.5">
                                            <span className="product-section-icon flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-ember-400">
                                                <LuMessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                                            </span>
                                            <div>
                                                <h3 className="product-section-title font-display text-sm font-bold leading-tight text-ink">
                                                    Observação
                                                </h3>
                                                <p className="product-section-hint text-[11px] leading-snug text-ink-faint">
                                                    Algum detalhe no preparo?
                                                </p>
                                            </div>
                                        </div>
                                        <span className="product-section-badge shrink-0 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-faint">
                                            {observation.length}/180
                                        </span>
                                    </div>
                                    <textarea
                                        value={observation}
                                        maxLength={180}
                                        onChange={(e) => setObservation(e.target.value)}
                                        placeholder="Ex: Sem cebola, mais queijo…"
                                        className="form-input min-h-[84px] resize-none"
                                        rows={3}
                                    />
                                </section>
                            </div>
                        </div>

                        <div
                            className="product-modal-footer shrink-0 border-t border-white/[0.08] bg-surface-raised/95 px-4 py-3 backdrop-blur-md sm:px-5 sm:py-3.5"
                            style={{ paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom, 0px))' }}
                        >
                            <p className="mb-2.5 truncate text-[11.5px] font-medium text-ink-muted">
                                Porção {selectedSize === 'P' ? 'Pequena' : 'Grande'}
                            </p>
                            <div className="flex items-center gap-3">
                                <div className="product-qty-stepper inline-flex shrink-0 items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1">
                                    <button
                                        type="button"
                                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                        disabled={quantity <= 1}
                                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-ink transition hover:bg-white/15 disabled:opacity-40"
                                        aria-label="Diminuir quantidade"
                                    >
                                        <LuMinus className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                    <span className="min-w-[1.5rem] text-center text-base font-bold tabular-nums text-ink">
                                        {quantity}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setQuantity(quantity + 1)}
                                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-ember-600 text-white transition hover:bg-ember-500"
                                        aria-label="Aumentar quantidade"
                                    >
                                        <LuPlus className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </div>

                                <motion.button
                                    whileTap={{ scale: 0.985 }}
                                    type="submit"
                                    className="product-modal-submit flex min-h-[48px] flex-1 items-center justify-between gap-2 rounded-2xl bg-ember-600 px-4 py-3 text-sm font-bold text-white shadow-glow transition hover:bg-ember-500"
                                >
                                    <span className="inline-flex items-center gap-2 truncate">
                                        <LuShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        <span className="truncate">{submitLabel}</span>
                                    </span>
                                    <span className="shrink-0 rounded-lg bg-black/15 px-2 py-0.5 font-display text-sm font-extrabold tabular-nums">
                                        {formatCurrency(total)}
                                    </span>
                                </motion.button>
                            </div>
                        </div>
                    </form>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
