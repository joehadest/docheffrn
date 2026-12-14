'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function StorefrontView({ children, className }: { children: ReactNode; className: string }) {
    const reducedMotion = useReducedMotion();

    return (
        <motion.div
            className={className}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -4, transition: { duration: 0.11, ease: 'easeIn' } }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
        >
            {children}
        </motion.div>
    );
}
