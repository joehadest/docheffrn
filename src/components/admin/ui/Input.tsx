'use client';

import React, { forwardRef } from 'react';
import { LuSearch, LuX } from 'react-icons/lu';
import { cn } from './cn';

const fieldBase =
  'w-full min-h-11 sm:min-h-10 rounded-xl border border-white/[0.1] bg-[#0B0B0E] px-3.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 ' +
  'transition-colors hover:border-white/[0.18] focus:outline-none focus:border-red-500/70 focus:ring-2 focus:ring-red-500/20 ' +
  'disabled:opacity-45 disabled:cursor-not-allowed';

export function FieldLabel({
  htmlFor,
  required,
  className,
  children,
}: {
  htmlFor?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn(
        'block text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400 mb-1.5',
        className
      )}
    >
      {children}
      {required && <span className="text-red-400 ml-0.5">*</span>}
    </label>
  );
}

export const AdminInput = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(fieldBase, className)} {...props} />
  )
);
AdminInput.displayName = 'AdminInput';

export const AdminSelect = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        fieldBase,
        'appearance-none pr-9 bg-[length:1rem] bg-[right_0.75rem_center] bg-no-repeat cursor-pointer',
        className
      )}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%239ca3af'%3E%3Cpath fill-rule='evenodd' d='M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z' clip-rule='evenodd'/%3E%3C/svg%3E\")",
      }}
      {...props}
    >
      {children}
    </select>
  )
);
AdminSelect.displayName = 'AdminSelect';

export const AdminTextarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(fieldBase, 'min-h-[88px] resize-y py-2.5', className)} {...props} />
  )
);
AdminTextarea.displayName = 'AdminTextarea';

export function SearchInput({
  value,
  onChange,
  placeholder = 'Buscar…',
  id,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  id?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn('relative', className)}>
      <LuSearch
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500"
      />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={cn(fieldBase, 'pl-10', value ? 'pr-10' : 'pr-3.5')}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Limpar busca"
          className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-colors"
        >
          <LuX className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function AdminSwitch({
  checked,
  onChange,
  disabled,
  label,
  ariaLabel,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <label
      className={cn(
        'inline-flex items-center gap-2.5 min-h-11 sm:min-h-9 cursor-pointer select-none',
        disabled && 'opacity-50 pointer-events-none',
        className
      )}
    >
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        aria-checked={checked}
        aria-label={ariaLabel}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only peer"
      />
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200',
          'peer-focus-visible:ring-2 peer-focus-visible:ring-red-400/80 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[#121216]',
          checked
            ? 'bg-emerald-500/85 border-emerald-400/50'
            : 'bg-white/[0.08] border-white/[0.12]'
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200',
            checked ? 'translate-x-5.5' : 'translate-x-1'
          )}
        />
      </span>
      {label && (
        <span className={cn('text-xs font-medium', checked ? 'text-emerald-300' : 'text-zinc-400')}>
          {label}
        </span>
      )}
    </label>
  );
}
