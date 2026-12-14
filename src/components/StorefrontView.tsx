'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export default function StorefrontView({ children, className }: { children: ReactNode; className: string }) {
    const reducedMotion = useReducedMotion();

    return (
        <motion.div
            className={className}
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
        >
            {children}
        </motion.div>
    );
}
