'use client';
import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LuCheck,
    LuCircleDot,
    LuLayers,
    LuMessageSquare,
    LuMinus,
    LuPizza,
    LuPlus,
    LuRuler,
    LuShoppingBag,
    LuSparkles,
    LuUtensils,
    LuX,
} from 'react-icons/lu';
import { MenuItem } from '../types/menu';
import { calculatePizzaPrice, getBorderPrice } from '../utils/priceCalculator';
import { formatCurrency } from '../utils/formatCurrency';

interface ItemModalProps {
    item: MenuItem;
    onClose: () => void;
    onAddToCart: (
        item: MenuItem,
        quantity: number,
        unitPrice: number,
        observation: string,
        size?: string,
        border?: string,
        extras?: string[],
        flavors?: string[]
    ) => void;
    allPizzas?: MenuItem[];
    categories?: { value?: string; name?: string; allowHalfAndHalf?: boolean }[];
    allowHalfAndHalf?: boolean;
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

function SectionHeading({
    icon,
    title,
    hint,
    badge,
    badgeTone = 'muted',
}: {
    icon: React.ReactNode;
    title: string;
    hint?: string;
    badge?: string;
    badgeTone?: 'muted' | 'selected' | 'required';
}) {
    return (
        <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
                <span className="product-section-icon flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-ember-400">
                    {icon}
                </span>
                <div className="min-w-0">
                    <h3 className="product-section-title font-display text-sm font-bold leading-tight text-ink">
                        {title}
                    </h3>
                    {hint && <p className="product-section-hint text-[11px] leading-snug text-ink-faint">{hint}</p>}
                </div>
            </div>
            {badge && (
                <span
                    className={`product-section-badge shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase ${
                        badgeTone === 'selected'
                            ? 'is-selected bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : badgeTone === 'required'
                              ? 'is-required bg-ember-500/15 text-ember-300 border border-ember-500/30'
                              : 'bg-white/[0.06] text-ink-faint border border-white/10'
                    }`}
                >
                    {badge}
                </span>
            )}
        </div>
    );
}

function OptionChip({
    selected,
    title,
    subtitle,
    mode = 'radio',
    onClick,
}: {
    selected: boolean;
    title: string;
    subtitle?: string;
    mode?: 'radio' | 'checkbox';
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selected}
            className={`product-option ${selected ? 'is-selected' : ''} group relative flex min-h-[64px] w-full items-start gap-2.5 rounded-2xl border px-3 py-3 text-left transition-all duration-150 active:scale-[0.98] ${
                selected
                    ? 'border-ember-500/75 bg-ember-950/50 text-ink shadow-[0_6px_18px_-10px_rgba(184,45,37,0.45)]'
                    : 'border-white/10 bg-white/[0.03] text-ink-muted hover:border-white/20 hover:bg-white/[0.06] hover:text-ink'
            }`}
        >
            <span
                aria-hidden="true"
                className={`product-option-indicator mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center border transition-colors ${
                    mode === 'radio' ? 'rounded-full' : 'rounded-[6px]'
                } ${
                    selected
                        ? 'is-selected border-ember-600 bg-ember-600 text-white'
                        : 'border-white/25 bg-transparent'
                }`}
            >
                {selected && <LuCheck className="h-3 w-3 stroke-[3]" />}
            </span>
            <div className="min-w-0 flex-1">
                <div className={`text-[13.5px] font-semibold leading-snug ${selected ? 'text-ink' : ''}`}>
                    {title}
                </div>
                {subtitle && (
                    <div
                        className={`mt-1 text-xs font-bold tabular-nums ${
                            selected ? 'text-ember-300' : 'text-ink-faint'
                        }`}
                    >
                        {subtitle}
                    </div>
                )}
            </div>
        </button>
    );
}

export default function ItemModal({
    item,
    onClose,
    onAddToCart,
    allPizzas,
    categories = [],
    submitLabel = 'Adicionar',
}: ItemModalProps) {
    const [quantity, setQuantity] = useState(1);
    const [observation, setObservation] = useState('');
    const defaultSize = item.sizes ? Object.keys(item.sizes)[0] : 'P';
    const [selectedSize, setSelectedSize] = useState<string>(defaultSize);
    const [selectedBorder, setSelectedBorder] = useState<string>('');
    const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
    const [isHalf, setIsHalf] = useState(false);
    const [half1, setHalf1] = useState<MenuItem | null>(item);
    const [half2, setHalf2] = useState<MenuItem | null>(null);
    const [error, setError] = useState('');
    const [isDesktop, setIsDesktop] = useState(false);
    const [scrolledPastHero, setScrolledPastHero] = useState(false);

    useEffect(() => {
        setHalf1(item);
        setHalf2(null);
        setIsHalf(false);
        setQuantity(1);
        setObservation('');
        setSelectedBorder('');
        setSelectedExtras([]);
        setSelectedSize(item.sizes ? Object.keys(item.sizes)[0] : 'P');
        setError('');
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

    const itemCategory = categories.find((c) => c.value === item.category || c.name === item.category);
    const rawCategoryLabel = (itemCategory?.name || item.category || 'Cardápio').trim();
    const categoryLabel = rawCategoryLabel ? rawCategoryLabel.charAt(0).toUpperCase() + rawCategoryLabel.slice(1) : 'Cardápio';
    const canHalf = Boolean(itemCategory?.allowHalfAndHalf && allPizzas?.length);
    const halfIncomplete = isHalf && (!half1 || !half2);

    const unitPrice = calculatePizzaPrice(
        item,
        selectedSize,
        selectedBorder,
        selectedExtras,
        isHalf && half1 && half2 ? `Meio a meio: ${half1.name} / ${half2.name}` : undefined,
        allPizzas
    );
    const total = unitPrice * quantity;

    const basePrice = useMemo(() => {
        if (item.sizes && Object.keys(item.sizes).length > 0) {
            return Math.min(...Object.values(item.sizes));
        }
        return item.price;
    }, [item]);

    const borderKeys = useMemo(() => {
        if (item.category !== 'pizzas' || !item.borderOptions) return [];
        return Object.keys(item.borderOptions).filter((key) => !/^sem borda$/i.test(key.trim()));
    }, [item]);

    const extraEntries = useMemo(() => {
        if (item.category !== 'pizzas' || !item.extraOptions) return [];
        return Object.entries(item.extraOptions);
    }, [item]);

    const selectionSummary = useMemo(() => {
        const parts: string[] = [];
        if (item.sizes && Object.keys(item.sizes).length > 0 && selectedSize) {
            parts.push(selectedSize);
        }
        if (isHalf && half1 && half2) {
            parts.push('Meio a meio');
        }
        if (selectedBorder) {
            parts.push(`Borda ${selectedBorder}`);
        }
        if (selectedExtras.length > 0) {
            parts.push(
                selectedExtras.length === 1
                    ? `+1 adicional`
                    : `+${selectedExtras.length} adicionais`
            );
        }
        return parts.join(' · ');
    }, [item.sizes, selectedSize, isHalf, half1, half2, selectedBorder, selectedExtras]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (halfIncomplete) {
            setError('Selecione os dois sabores para meio a meio.');
            return;
        }
        setError('');

        if (isHalf && half1 && half2) {
            const description = `Meio a meio: ${half1.name} / ${half2.name}`;
            onAddToCart(
                item,
                quantity,
                unitPrice,
                observation ? `${description} - ${observation}` : description,
                selectedSize,
                selectedBorder,
                selectedExtras,
                [half1.name, half2.name]
            );
        } else {
            onAddToCart(item, quantity, unitPrice, observation, selectedSize, selectedBorder, selectedExtras);
        }
    };

    const toggleExtra = (extra: string) => {
        setSelectedExtras((prev) => (prev.includes(extra) ? prev.filter((e) => e !== extra) : [...prev, extra]));
    };

    const sizeCount = item.sizes ? Object.keys(item.sizes).length : 0;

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
                aria-labelledby="item-modal-title"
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
                    {/* Barra superior compacta que aparece ao rolar além da foto */}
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

                    {/* Formulário com hero + opções em rolagem contínua e rodapé fixo */}
                    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                        <div
                            className="product-modal-scroll flex-1 overflow-y-auto overscroll-contain"
                            onScroll={(e) => setScrolledPastHero(e.currentTarget.scrollTop > 195)}
                        >
                            {/* Hero estúdio sem corte da foto em mobile/desktop */}
                            <div className="product-modal-hero relative h-[242px] overflow-hidden sm:h-[264px]">
                                {/* Handle mobile flutuante sobre o palco */}
                                <div className="pointer-events-none absolute inset-x-0 top-2.5 z-20 flex justify-center sm:hidden" aria-hidden="true">
                                    <span className="h-1 w-10 rounded-full bg-white/60 shadow-sm" />
                                </div>

                                {item.image ? (
                                    <>
                                        {/* Camada ambiente desfocada combinando com as cores do prato */}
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
                                        {/* Foto completa enquadrada sem cortar topo ou bordas */}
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
                                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-surface-overlay text-ink-faint">
                                        {item.category === 'pizzas' ? (
                                            <LuPizza className="h-12 w-12 opacity-40" aria-hidden="true" />
                                        ) : (
                                            <LuUtensils className="h-12 w-12 opacity-40" aria-hidden="true" />
                                        )}
                                    </div>
                                )}

                                {/* Etiqueta de categoria discreta */}
                                <span className="product-modal-cat-pill absolute bottom-3 left-3.5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-md">
                                    {item.category === 'pizzas' ? (
                                        <LuPizza className="h-3 w-3 text-amber-300" aria-hidden="true" />
                                    ) : (
                                        <LuUtensils className="h-3 w-3 text-amber-300" aria-hidden="true" />
                                    )}
                                    {categoryLabel}
                                </span>
                            </div>

                            {/* Cabeçalho editorial do prato abaixo da foto */}
                            <div className="product-modal-header border-b border-white/[0.08] px-4 pb-4 pt-4 sm:px-5">
                                <div className="flex items-start justify-between gap-3">
                                    <h2
                                        id="item-modal-title"
                                        className="font-display text-[22px] font-extrabold leading-tight tracking-tight text-ink sm:text-2xl"
                                    >
                                        {item.name}
                                    </h2>
                                    <div className="product-modal-base-price shrink-0 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-right">
                                        <span className="block text-[9px] font-bold uppercase tracking-wider text-ink-faint">
                                            {sizeCount > 1 ? 'A partir de' : 'Valor'}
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

                            {/* Personalizações */}
                            <div className="product-modal-body space-y-5 px-4 py-4 sm:px-5 sm:py-5">
                                {/* Tamanhos */}
                                {item.sizes && sizeCount > 0 && (
                                    <section>
                                        <SectionHeading
                                            icon={<LuRuler className="h-3.5 w-3.5" aria-hidden="true" />}
                                            title="Tamanho"
                                            hint="Escolha 1 opção"
                                            badge="Selecionado"
                                            badgeTone="selected"
                                        />
                                        <div
                                            className={`grid gap-2.5 ${
                                                sizeCount === 1
                                                    ? 'grid-cols-1'
                                                    : sizeCount === 2
                                                      ? 'grid-cols-2'
                                                      : 'grid-cols-2 sm:grid-cols-3'
                                            }`}
                                        >
                                            {Object.entries(item.sizes).map(([sizeKey, price]) => (
                                                <OptionChip
                                                    key={sizeKey}
                                                    mode="radio"
                                                    selected={selectedSize === sizeKey}
                                                    title={sizeKey}
                                                    subtitle={formatCurrency(price)}
                                                    onClick={() => setSelectedSize(sizeKey)}
                                                />
                                            ))}
                                        </div>
                                    </section>
                                )}

                                {/* Meio a meio */}
                                {canHalf && (
                                    <section
                                        className={`product-half-card rounded-2xl border p-3.5 transition-colors ${
                                            isHalf
                                                ? 'is-active border-ember-600/45 bg-ember-950/35'
                                                : 'border-white/10 bg-white/[0.025]'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="product-section-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-ember-400">
                                                <LuLayers className="h-4 w-4" aria-hidden="true" />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="font-display text-sm font-bold text-ink">
                                                    Pizza meio a meio
                                                </p>
                                                <p className="text-xs text-ink-muted">
                                                    Combine 2 sabores na mesma pizza
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                role="switch"
                                                aria-checked={isHalf}
                                                aria-label="Ativar pizza meio a meio"
                                                onClick={() => {
                                                    setIsHalf((prev) => !prev);
                                                    setError('');
                                                }}
                                                className={`product-switch relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors ${
                                                    isHalf
                                                        ? 'is-on border-ember-600 bg-ember-600'
                                                        : 'border-white/15 bg-white/10'
                                                }`}
                                            >
                                                <span
                                                    className={`block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                                                        isHalf ? 'translate-x-5' : 'translate-x-0'
                                                    }`}
                                                />
                                            </button>
                                        </div>

                                        <AnimatePresence>
                                            {isHalf && allPizzas && (
                                                <motion.div
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    className="mt-3.5 grid gap-3 overflow-hidden border-t border-white/[0.08] pt-3.5 sm:grid-cols-2"
                                                >
                                                    <div>
                                                        <label className="form-label">1º sabor</label>
                                                        <select
                                                            className="form-input"
                                                            value={half1?.name || ''}
                                                            onChange={(e) => {
                                                                setHalf1(
                                                                    allPizzas.find((p) => p.name === e.target.value) ||
                                                                        null
                                                                );
                                                                setError('');
                                                            }}
                                                        >
                                                            {allPizzas.map((pizza) => (
                                                                <option key={pizza._id} value={pizza.name}>
                                                                    {pizza.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label className="form-label">2º sabor</label>
                                                        <select
                                                            className="form-input"
                                                            value={half2?.name || ''}
                                                            onChange={(e) => {
                                                                setHalf2(
                                                                    allPizzas.find((p) => p.name === e.target.value) ||
                                                                        null
                                                                );
                                                                setError('');
                                                            }}
                                                        >
                                                            <option value="">Selecione o 2º sabor…</option>
                                                            {allPizzas
                                                                .filter((p) => p.name !== half1?.name)
                                                                .map((pizza) => (
                                                                    <option key={pizza._id} value={pizza.name}>
                                                                        {pizza.name}
                                                                    </option>
                                                                ))}
                                                        </select>
                                                    </div>
                                                    {half1 && half2 && (
                                                        <p className="product-half-summary rounded-xl border border-ember-700/35 bg-ember-950/35 px-3 py-2 text-center text-xs font-semibold text-ember-200 sm:col-span-2">
                                                            ½ {half1.name} + ½ {half2.name}
                                                        </p>
                                                    )}
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </section>
                                )}

                                {/* Bordas */}
                                {borderKeys.length > 0 && (
                                    <section>
                                        <SectionHeading
                                            icon={<LuCircleDot className="h-3.5 w-3.5" aria-hidden="true" />}
                                            title="Borda recheada"
                                            hint="Opcional · escolha até 1"
                                            badge={selectedBorder ? selectedBorder : 'Opcional'}
                                            badgeTone={selectedBorder ? 'selected' : 'muted'}
                                        />
                                        <div className="grid grid-cols-2 gap-2.5">
                                            <OptionChip
                                                mode="radio"
                                                selected={selectedBorder === ''}
                                                title="Tradicional"
                                                subtitle="Sem borda · Incluso"
                                                onClick={() => setSelectedBorder('')}
                                            />
                                            {borderKeys.map((borderKey) => (
                                                <OptionChip
                                                    key={borderKey}
                                                    mode="radio"
                                                    selected={selectedBorder === borderKey}
                                                    title={borderKey}
                                                    subtitle={`+ ${formatCurrency(getBorderPrice(item, borderKey, selectedSize))}`}
                                                    onClick={() => setSelectedBorder(borderKey)}
                                                />
                                            ))}
                                        </div>
                                    </section>
                                )}

                                {/* Extras */}
                                {extraEntries.length > 0 && (
                                    <section>
                                        <SectionHeading
                                            icon={<LuSparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                                            title="Adicionais"
                                            hint="Opcional · escolha quantos quiser"
                                            badge={
                                                selectedExtras.length > 0
                                                    ? `${selectedExtras.length} ${selectedExtras.length === 1 ? 'extra' : 'extras'}`
                                                    : 'Opcional'
                                            }
                                            badgeTone={selectedExtras.length > 0 ? 'selected' : 'muted'}
                                        />
                                        <div className="grid grid-cols-2 gap-2.5">
                                            {extraEntries.map(([extraKey, price]) => (
                                                <OptionChip
                                                    key={extraKey}
                                                    mode="checkbox"
                                                    selected={selectedExtras.includes(extraKey)}
                                                    title={extraKey}
                                                    subtitle={`+ ${formatCurrency(price)}`}
                                                    onClick={() => toggleExtra(extraKey)}
                                                />
                                            ))}
                                        </div>
                                    </section>
                                )}

                                {/* Observação */}
                                <section>
                                    <SectionHeading
                                        icon={<LuMessageSquare className="h-3.5 w-3.5" aria-hidden="true" />}
                                        title="Observação"
                                        hint="Algum detalhe no preparo?"
                                        badge={`${observation.length}/180`}
                                    />
                                    <textarea
                                        value={observation}
                                        maxLength={180}
                                        onChange={(e) => setObservation(e.target.value)}
                                        placeholder="Ex: Sem cebola, bem passada, pouco orégano…"
                                        className="form-input min-h-[84px] resize-none"
                                        rows={3}
                                    />
                                </section>

                                <AnimatePresence>
                                    {error && (
                                        <motion.p
                                            initial={{ opacity: 0, y: -4 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0 }}
                                            className="rounded-xl border border-ember-800/50 bg-ember-950/50 px-3 py-2 text-center text-xs font-medium text-ember-200"
                                        >
                                            {error}
                                        </motion.p>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        {/* Rodapé compacto com resumo + quantidade + CTA com total */}
                        <div
                            className="product-modal-footer shrink-0 border-t border-white/[0.08] bg-surface-raised/95 px-4 py-3 backdrop-blur-md sm:px-5 sm:py-3.5"
                            style={{ paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom, 0px))' }}
                        >
                            {selectionSummary && (
                                <p className="mb-2.5 truncate text-[11.5px] font-medium text-ink-muted">
                                    {selectionSummary}
                                </p>
                            )}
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
                                    whileTap={halfIncomplete ? {} : { scale: 0.985 }}
                                    type="submit"
                                    disabled={halfIncomplete}
                                    className={`product-modal-submit flex min-h-[48px] flex-1 items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition ${
                                        halfIncomplete
                                            ? 'cursor-not-allowed bg-white/10 text-ink-faint'
                                            : 'bg-ember-600 text-white shadow-glow hover:bg-ember-500'
                                    }`}
                                >
                                    <span className="inline-flex items-center gap-2 truncate">
                                        <LuShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        <span className="truncate">
                                            {halfIncomplete ? 'Escolha os 2 sabores' : submitLabel}
                                        </span>
                                    </span>
                                    {!halfIncomplete && (
                                        <span className="shrink-0 rounded-lg bg-black/15 px-2 py-0.5 font-display text-sm font-extrabold tabular-nums">
                                            {formatCurrency(total)}
                                        </span>
                                    )}
                                </motion.button>
                            </div>
                        </div>
                    </form>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
