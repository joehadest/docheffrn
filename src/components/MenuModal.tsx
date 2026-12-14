'use client';

import { useEffect, type ReactNode } from 'react';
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

export default function MenuModal({
    children, onClose, backdropClassName, panelClassName, titleId, descriptionId, id, season,
}: MenuModalProps) {
    const reducedMotion = useReducedMotion();
    const isPresent = useIsPresent();

    useEffect(() => {
        if (!isPresent) return;
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEscape);
        return () => window.removeEventListener('keydown', handleEscape);
    }, [isPresent, onClose]);

    return (
        <motion.div
            className={`menu-modal-backdrop ${backdropClassName}`}
            data-season={season}
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, transition: { duration: 0.16 } }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={event => { if (isPresent && event.target === event.currentTarget) onClose(); }}
        >
            <motion.section
                id={id}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                className={panelClassName}
                inert={!isPresent}
                initial={reducedMotion ? false : { y: 28, scale: 0.97 }}
                animate={{ y: 0, scale: 1 }}
                exit={reducedMotion ? undefined : { y: 18, scale: 0.98, transition: { duration: 0.16, ease: 'easeIn' } }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
                {children}
            </motion.section>
        </motion.div>
    );
}
