'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useRestaurantStatus } from '@/hooks/useRestaurantStatus';
import type { BusinessHoursConfig } from '../utils/timeUtils';
import RestaurantInfo from './RestaurantInfo';
import { useSeason } from './Season';
import { DEFAULT_WHATSAPP_NUMBER } from '@/utils/whatsapp';
import { FaRegCompass, FaArrowUpRightFromSquare } from 'react-icons/fa6';

export default function Header() {
    const [whatsappNumber, setWhatsAppNumber] = useState(DEFAULT_WHATSAPP_NUMBER);
    const [showInfo, setShowInfo] = useState(false);
    const [businessHours, setBusinessHours] = useState<BusinessHoursConfig | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'menu' | 'orders'>('menu');
    const [hasOrderNotification, setHasOrderNotification] = useState(false);
    const pathname = usePathname();
    const router = useRouter();
    const isHome = pathname === '/' || pathname === '';
    const isNatal = useSeason() === 'natal';

    const closeInfo = useCallback(() => setShowInfo(false), []);

    const { isOpen, openingLabel, currentDay } = useRestaurantStatus(businessHours);
    const statusLabel = loading ? '…' : isOpen ? 'Aberto' : openingLabel ?? 'Fechado';

    useEffect(() => {
        async function fetchSettings() {
            setLoading(true);
            try {
                const res = await fetch('/api/settings', { cache: 'no-store' });
                const data = await res.json();
                if (data.success && data.data) {
                    if (data.data.businessHours) setBusinessHours(data.data.businessHours);
                    if (data.data.whatsappNumber) setWhatsAppNumber(data.data.whatsappNumber);
                }
            } catch {
                setBusinessHours(null);
            } finally {
                setLoading(false);
            }
        }
        fetchSettings();
    }, []);

    // Expõe abertura do modal de info para o hero via evento custom
    useEffect(() => {
        const openInfo = () => setShowInfo(true);
        const onTabState = (e: Event) => {
            const detail = (e as CustomEvent).detail as { tab?: 'menu' | 'orders'; hasNotification?: boolean };
            if (detail?.tab) setActiveTab(detail.tab);
            if (typeof detail?.hasNotification === 'boolean') setHasOrderNotification(detail.hasNotification);
        };
        window.addEventListener('docheff-open-info', openInfo);
        window.addEventListener('docheff-tab-state', onTabState);
        return () => {
            window.removeEventListener('docheff-open-info', openInfo);
            window.removeEventListener('docheff-tab-state', onTabState);
        };
    }, []);

    return (
        <header data-public-header className="public-site-header border-b border-white/[0.06] bg-surface/80 backdrop-blur-xl">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3">
                <motion.button
                    type="button"
                    onClick={() => {
                        if (isHome) window.dispatchEvent(new Event('docheff-tab-menu'));
                        else router.push('/');
                    }}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2.5"
                >
                    <span className={isNatal ? 'christmas-header-logo' : 'relative inline-flex'}>
                        <Image
                            src="/logo.jpg"
                            alt="Do'Cheff"
                            width={40}
                            height={40}
                            className="h-9 w-9 rounded-full object-cover ring-1 ring-white/15 sm:h-10 sm:w-10"
                            priority
                        />
                    </span>
                    <span className="text-left">
                        <span className="flex items-center gap-2">
                            <span className="font-display text-base font-bold tracking-tight text-ink sm:text-lg">
                                Do&apos;Cheff
                            </span>
                            {isNatal && (
                                <span className="christmas-brand-pill" aria-hidden="true">
                                    Natal
                                </span>
                            )}
                        </span>
                        <span
                            className={`block text-[11px] font-semibold leading-tight sm:hidden ${
                                isOpen ? 'text-[var(--sf-open)]' : 'text-ink-muted'
                            }`}
                        >
                            {statusLabel}
                        </span>
                    </span>
                </motion.button>

                <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-1.5 sm:gap-2"
                >
                    <div className="relative mr-1 hidden grid-cols-2 rounded-full border border-white/10 bg-white/[0.03] p-0.5 sm:grid">
                        {isHome && (
                            <span
                                aria-hidden="true"
                                className={`pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-0.125rem)] rounded-full bg-ember-600 motion-safe:transition-transform motion-safe:duration-250 motion-safe:ease-out ${
                                    activeTab === 'orders' ? 'translate-x-full' : ''
                                }`}
                            />
                        )}
                        <button
                            type="button"
                            aria-current={isHome && activeTab === 'menu' ? 'page' : undefined}
                            onClick={() => {
                                if (isHome) window.dispatchEvent(new Event('docheff-tab-menu'));
                                else router.push('/');
                            }}
                            className={`relative rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                                isHome && activeTab === 'menu' ? 'text-white' : 'text-ink-muted hover:text-ink'
                            }`}
                        >
                            Cardápio
                        </button>
                        <button
                            type="button"
                            aria-current={isHome && activeTab === 'orders' ? 'page' : undefined}
                            onClick={() => {
                                if (isHome) window.dispatchEvent(new Event('docheff-tab-orders'));
                                else router.push('/?tab=orders');
                            }}
                            className={`relative rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                                isHome && activeTab === 'orders' ? 'text-white' : 'text-ink-muted hover:text-ink'
                            }`}
                        >
                            Pedidos
                            {hasOrderNotification && (
                                <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-amber-400" />
                            )}
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            if (isHome) window.dispatchEvent(new Event('docheff-tab-orders'));
                            else router.push('/?tab=orders');
                        }}
                        className="relative rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:bg-white/[0.08] hover:text-ink sm:hidden"
                    >
                        Pedidos
                        {hasOrderNotification && (
                            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-amber-400" />
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowInfo(true)}
                        aria-haspopup="dialog"
                        aria-expanded={showInfo}
                        className="storefront-info-trigger"
                        aria-label="Informações do restaurante"
                    >
                        <span className="storefront-info-trigger-icon"><FaRegCompass aria-hidden="true" /></span>
                        <span className="storefront-info-trigger-label">Sobre a casa</span>
                        <FaArrowUpRightFromSquare className="storefront-info-trigger-arrow" aria-hidden="true" />
                    </button>
                    <div
                        role="status"
                        className={`max-sm:hidden inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                            isOpen
                                ? 'border-emerald-500/25 bg-emerald-950/40 text-emerald-300'
                                : 'border-white/10 bg-white/[0.04] text-ink-muted'
                        }`}
                    >
                        <span className="relative flex h-2 w-2">
                            {isOpen && (
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                            )}
                            <span
                                className={`relative inline-flex h-2 w-2 rounded-full ${isOpen ? 'bg-emerald-400' : 'bg-ink-faint'}`}
                            />
                        </span>
                        <span>{statusLabel}</span>
                    </div>
                </motion.div>
            </div>

            <AnimatePresence>
                {showInfo && (
                    <RestaurantInfo
                        onClose={closeInfo}
                        hours={businessHours}
                        today={currentDay}
                        openingLabel={openingLabel}
                        whatsappNumber={whatsappNumber}
                        isOpen={isOpen}
                        loading={loading}
                    />
                )}
            </AnimatePresence>
        </header>
    );
}
