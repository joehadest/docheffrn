'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { motion, useIsPresent, useReducedMotion } from 'framer-motion';
import type { Season } from '@/lib/seasonalTheme';

type MenuModalProps = {
    children: ReactNode;
    onClose: () => void;
    backdropClassName: string;
    panelClassName: string;
    titleId: string;
    descriptionId?: string;
    id?: string;
    season?: Season;
};

let activeModalCount = 0;
let savedBodyOverflow = '';

function lockBodyScroll() {
    if (typeof document === 'undefined') return;
    if (activeModalCount === 0) {
        savedBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
    }
    activeModalCount += 1;
}

function unlockBodyScroll() {
    if (typeof document === 'undefined') return;
    activeModalCount = Math.max(0, activeModalCount - 1);
    if (activeModalCount === 0) {
        document.body.style.overflow = savedBodyOverflow;
    }
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_IN_FAST: [number, number, number, number] = [0.4, 0, 1, 1];

export default function MenuModal({
    children, onClose, backdropClassName, panelClassName, titleId, descriptionId, id, season,
}: MenuModalProps) {
    const reducedMotion = useReducedMotion();
    const isPresent = useIsPresent();
    const [isMobile] = useState(() =>
        typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
    );

    useEffect(() => {
        lockBodyScroll();
        return () => unlockBodyScroll();
    }, []);

    useEffect(() => {
        if (!isPresent) return;
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEscape);
        return () => window.removeEventListener('keydown', handleEscape);
    }, [isPresent, onClose]);

    // Mobile: deslize suave de folha inferior sem scale (evita repaint/borrão).
    // Desktop: entrada elegante com micro-elevação e escala sutil.
    const panelInitial = reducedMotion
        ? false
        : isMobile
          ? { opacity: 0, y: 44 }
          : { opacity: 0, y: 14, scale: 0.98 };

    const panelAnimate = isMobile
        ? { opacity: 1, y: 0 }
        : { opacity: 1, y: 0, scale: 1 };

    const panelExit = reducedMotion
        ? undefined
        : isMobile
          ? { opacity: 0, y: 28, transition: { duration: 0.16, ease: EASE_IN_FAST } }
          : { opacity: 0, y: 10, scale: 0.985, transition: { duration: 0.14, ease: EASE_IN_FAST } };

    return (
        <motion.div
            className={`menu-modal-backdrop ${backdropClassName}`}
            data-season={season}
            style={{ willChange: 'opacity' }}
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, transition: { duration: 0.15, ease: 'easeIn' } }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={event => { if (isPresent && event.target === event.currentTarget) onClose(); }}
        >
            <motion.section
                id={id}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                className={panelClassName}
                style={{ willChange: 'transform, opacity' }}
                inert={!isPresent}
                initial={panelInitial}
                animate={panelAnimate}
                exit={panelExit}
                transition={{ duration: isMobile ? 0.28 : 0.23, ease: EASE_OUT_EXPO }}
            >
                {children}
            </motion.section>
        </motion.div>
    );
}
