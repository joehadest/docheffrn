'use client';

import { LuRefreshCw, LuWifi, LuWifiOff } from 'react-icons/lu';
import { useAdminData } from '@/contexts/AdminDataContext';
import { AdminButton, cn } from './ui';

export default function AdminDataStatus({ variant = 'bar' }: { variant?: 'compact' | 'bar' }) {
  const { error, loading, refreshing, lastUpdated, sseConnected, refresh } = useAdminData();

  const formattedTime = lastUpdated
    ? lastUpdated.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: variant === 'bar' ? '2-digit' : undefined,
        timeZone: 'America/Sao_Paulo',
      })
    : null;

  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-2">
        <div
          role={error ? 'alert' : 'status'}
          title={
            error
              ? error
              : sseConnected
              ? 'Conexão em tempo real ativa (SSE)'
              : 'Atualização periódica ativa'
          }
          className={cn(
            'hidden md:inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium tabular-nums',
            error
              ? 'border-red-500/35 bg-red-500/10 text-red-300'
              : 'border-white/[0.08] bg-white/[0.03] text-zinc-400'
          )}
        >
          {error ? (
            <LuWifiOff className="h-3.5 w-3.5 text-red-400 shrink-0" aria-hidden="true" />
          ) : (
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              {sseConnected && (
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
              )}
              <span
                className={cn(
                  'relative inline-flex h-2 w-2 rounded-full',
                  sseConnected ? 'bg-emerald-400' : 'bg-amber-400'
                )}
              />
            </span>
          )}
          <span className="max-w-[200px] truncate">
            {error
              ? 'Erro ao sincronizar'
              : loading
              ? 'Carregando…'
              : formattedTime
              ? `Atualizado ${formattedTime}`
              : 'Aguardando…'}
          </span>
        </div>

        <AdminButton
          variant="secondary"
          size="icon"
          onClick={() => void refresh()}
          disabled={refreshing}
          aria-label={refreshing ? 'Atualizando dados' : 'Atualizar dados agora'}
          title="Atualizar dados"
        >
          <LuRefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} aria-hidden="true" />
        </AdminButton>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs',
        error
          ? 'border-red-500/35 bg-red-500/10 text-red-200'
          : 'border-white/[0.08] bg-[#121216] text-zinc-400'
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0" role={error ? 'alert' : 'status'}>
        {error ? (
          <LuWifiOff className="h-4 w-4 text-red-400 shrink-0" aria-hidden="true" />
        ) : (
          <LuWifi
            className={cn('h-4 w-4 shrink-0', sseConnected ? 'text-emerald-400' : 'text-amber-400')}
            aria-hidden="true"
          />
        )}
        <span className="truncate tabular-nums">
          {error ||
            (loading
              ? 'Carregando os dados do estabelecimento…'
              : formattedTime
              ? `Atualizado às ${formattedTime} · ${sseConnected ? 'tempo real ativo' : 'atualização automática'}`
              : 'Aguardando atualização')}
        </span>
      </div>
      <AdminButton
        size="sm"
        variant="secondary"
        onClick={() => void refresh()}
        disabled={refreshing}
      >
        <LuRefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} aria-hidden="true" />
        {refreshing ? 'Atualizando…' : 'Atualizar'}
      </AdminButton>
    </div>
  );
}
