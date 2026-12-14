'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  LuArrowLeft,
  LuArrowRight,
  LuChefHat,
  LuClipboardList,
  LuEye,
  LuEyeOff,
  LuLock,
  LuShield,
  LuWallet,
} from 'react-icons/lu';
import { ChristmasTrim, useSeason } from '@/components/Season';
import '../admin.css';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const router = useRouter();
  const season = useSeason();
  const isNatal = season === 'natal';

  useEffect(() => {
    passwordInputRef.current?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();

      if (data.success) {
        router.push('/admin');
      } else {
        setError(data.message || 'Senha incorreta');
      }
    } catch {
      setError('Erro ao conectar com o servidor');
    } finally {
      setIsLoading(false);
    }
  };

  const highlights = [
    { icon: LuClipboardList, title: 'Pedidos em tempo real', desc: 'Alertas sonoros, fila organizada e comprovantes PIX.' },
    { icon: LuChefHat, title: 'Cozinha e mesas integradas', desc: 'Do preparo à expedição e fechamento de contas.' },
    { icon: LuWallet, title: 'Financeiro transparente', desc: 'Períodos flexíveis, relatórios e exportação CSV.' },
  ];

  return (
    <main
      data-season={season}
      className="admin-theme admin-login min-h-dvh grid grid-cols-1 lg:grid-cols-2 bg-[#09090B] text-zinc-100"
    >
      {/* Brand panel (desktop) */}
      <section
        aria-label="Do'Cheff, gestão do restaurante"
        className={`relative hidden lg:flex flex-col justify-between overflow-hidden border-r p-12 xl:p-16 ${
          isNatal
            ? 'border-[#c9a24a]/30 bg-gradient-to-br from-[#1d4534] via-[#122e23] to-[#0c1d17]'
            : 'border-white/[0.07] bg-[#0D0D11]'
        }`}
      >
        {isNatal && <ChristmasTrim className="admin-login-christmas" />}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full blur-[110px] ${
            isNatal ? 'bg-[#d9b468]/20' : 'bg-red-600/18'
          }`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 rounded-full bg-emerald-600/12 blur-[110px]"
        />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div
            className={`relative h-12 w-12 overflow-hidden rounded-2xl bg-black shadow-lg ${
              isNatal ? 'ring-2 ring-[#d9b468] border border-[#f2d38a]/50' : 'border border-white/[0.14]'
            }`}
          >
            <Image src="/logo.jpg" alt="Do'Cheff" fill sizes="48px" className="object-cover" priority />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-display text-base font-bold text-white tracking-tight">Do&apos;Cheff</p>
              {isNatal && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src="/natal/azevinho.svg" alt="" aria-hidden="true" className="h-4 w-auto" />
              )}
            </div>
            <p className={`text-xs ${isNatal ? 'text-[#e5cf99]' : 'text-zinc-400'}`}>
              {isNatal ? 'Feliz Natal · Restaurante & Pizzaria' : 'Restaurante & Pizzaria'}
            </p>
          </div>
        </div>

        {/* Copy + Operational Pillars */}
        <div className="relative z-10 max-w-md space-y-8">
          <div>
            <p
              className={`inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] ${
                isNatal ? 'text-[#f2d38a]' : 'text-red-400'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-0.5 w-4 rounded-full ${isNatal ? 'bg-[#d9b468]' : 'bg-red-500'}`}
              />
              {isNatal ? "Natal no Do'Cheff" : 'Operação centralizada'}
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-white leading-[1.12]">
              Controle total do salão ao delivery.
            </h2>
            <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
              Acompanhe pedidos em tempo real, coordene a cozinha, gerencie mesas, entregas, cardápio e faturamento em um único lugar.
            </p>
          </div>

          <ul className="space-y-4">
            {highlights.map(({ icon: Icon, title, desc }) => (
              <li
                key={title}
                className="flex items-start gap-3.5 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-500/25 bg-red-500/12 text-red-400">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-zinc-100">{title}</p>
                  <p className="mt-0.5 text-xs text-zinc-400">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer with subtle Italian tricolor accent from logo */}
        <div className="relative flex items-center justify-between pt-6 border-t border-white/[0.07] text-xs text-zinc-500">
          <span>Do&apos;Cheff · Painel Administrativo</span>
          <span className="inline-flex h-1.5 w-16 overflow-hidden rounded-full" aria-hidden="true">
            <span className="flex-1 bg-emerald-600" />
            <span className="flex-1 bg-white/90" />
            <span className="flex-1 bg-red-600" />
          </span>
        </div>
      </section>

      {/* Sign-in Form */}
      <div className="relative flex flex-col items-center justify-center px-5 py-10 sm:px-8 overflow-hidden">
        {isNatal && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-28 lg:hidden">
            <ChristmasTrim className="admin-login-christmas-mobile" />
          </div>
        )}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 inset-x-0 h-56 bg-gradient-to-b to-transparent lg:hidden ${
            isNatal ? 'from-[#1d4534]/35' : 'from-red-600/10'
          }`}
        />

        <div className="relative w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-3.5">
            <div
              className={`relative h-14 w-14 overflow-hidden rounded-2xl bg-black shadow-lg ${
                isNatal ? 'ring-2 ring-[#d9b468] border border-[#f2d38a]/50' : 'border border-white/[0.14]'
              }`}
            >
              <Image src="/logo.jpg" alt="Do'Cheff" fill sizes="56px" className="object-cover" priority />
            </div>
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-red-400">
                Acesso administrativo
                {isNatal && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src="/natal/azevinho.svg" alt="" aria-hidden="true" className="h-3.5 w-auto" />
                )}
              </p>
              <h1 id="login-title" className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Bem-vindo de volta
              </h1>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.09] bg-[#121216] p-6 sm:p-7 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.9)]">
            <p className="text-sm text-zinc-400 mb-6">
              Digite a senha da equipe para gerenciar pedidos, cozinha e cardápio.
            </p>

            <form onSubmit={handleSubmit} aria-labelledby="login-title" className="space-y-5">
              <div>
                <label
                  htmlFor="password"
                  className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400 mb-1.5"
                >
                  Senha de acesso
                </label>
                <div className="relative">
                  <LuLock
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500"
                  />
                  <input
                    id="password"
                    name="password"
                    autoComplete="current-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError('');
                    }}
                    disabled={isLoading}
                    placeholder="Digite sua senha"
                    aria-invalid={!!error}
                    aria-describedby={error ? 'login-error' : undefined}
                    ref={passwordInputRef}
                    className="w-full min-h-12 rounded-xl border border-white/[0.1] bg-[#0B0B0E] pl-10 pr-12 text-sm text-zinc-100 placeholder:text-zinc-500 transition-colors hover:border-white/[0.18] focus:outline-none focus:border-red-500/70 focus:ring-2 focus:ring-red-500/20 disabled:opacity-50"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.08] hover:text-zinc-100 transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <LuEyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <LuEye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  id="login-error"
                  role="alert"
                  className="rounded-xl border border-red-500/35 bg-red-500/12 px-3.5 py-2.5 text-sm text-red-200"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                aria-busy={isLoading}
                className="inline-flex w-full min-h-12 items-center justify-center gap-2 rounded-xl border border-red-500/80 bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_1px_0_0_rgba(255,255,255,0.18)_inset,0_10px_24px_-8px_rgba(220,38,38,0.7)] transition-all hover:bg-red-500 active:scale-[0.985] disabled:opacity-55 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin"
                    />
                    Verificando acesso…
                  </>
                ) : (
                  <>
                    Entrar no painel
                    <LuArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 flex items-center gap-2 pt-4 border-t border-white/[0.06] text-xs text-zinc-500">
              <LuShield className="h-3.5 w-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
              <span>Sessão protegida com autenticação segura da equipe Do&apos;Cheff.</span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between text-sm">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
            >
              <LuArrowLeft className="h-4 w-4" aria-hidden="true" />
              Voltar ao cardápio público
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
