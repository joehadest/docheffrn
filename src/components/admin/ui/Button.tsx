'use client';

import React, { forwardRef } from 'react';
import { cn } from './cn';

export type AdminButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
export type AdminButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface AdminButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
  loading?: boolean;
}

const variantStyles: Record<AdminButtonVariant, string> = {
  primary:
    'bg-red-600 text-white border border-red-500/80 shadow-[0_1px_0_0_rgba(255,255,255,0.18)_inset,0_8px_20px_-8px_rgba(220,38,38,0.65)] hover:bg-red-500 active:bg-red-700',
  secondary:
    'bg-white/[0.045] text-zinc-100 border border-white/[0.1] hover:bg-white/[0.085] hover:border-white/[0.16] active:bg-white/[0.11]',
  ghost:
    'bg-transparent text-zinc-300 border border-transparent hover:bg-white/[0.06] hover:text-white active:bg-white/[0.09]',
  danger:
    'bg-red-500/12 text-red-300 border border-red-500/30 hover:bg-red-500/20 hover:text-red-200 hover:border-red-500/45 active:bg-red-500/25',
  success:
    'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 hover:text-emerald-200 active:bg-emerald-500/30',
};

const sizeStyles: Record<AdminButtonSize, string> = {
  sm: 'min-h-10 sm:min-h-8 px-3 py-1.5 text-xs gap-1.5 rounded-lg',
  md: 'min-h-11 sm:min-h-10 px-4 py-2 text-sm gap-2 rounded-xl',
  lg: 'min-h-12 px-5 py-2.5 text-sm gap-2 rounded-xl',
  icon: 'h-11 w-11 sm:h-9 sm:w-9 p-0 rounded-xl shrink-0',
};

export const AdminButton = forwardRef<HTMLButtonElement, AdminButtonProps>(
  ({ className, variant = 'secondary', size = 'md', loading = false, disabled, type = 'button', children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(
          'inline-flex items-center justify-center font-medium select-none transition-all duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]',
          'disabled:opacity-45 disabled:pointer-events-none active:scale-[0.98] whitespace-nowrap cursor-pointer',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {loading && (
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin shrink-0"
          />
        )}
        {children}
      </button>
    );
  }
);

AdminButton.displayName = 'AdminButton';
