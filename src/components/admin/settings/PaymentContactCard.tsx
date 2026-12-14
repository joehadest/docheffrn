'use client';

import React from 'react';
import { LuMessageCircle, LuQrCode } from 'react-icons/lu';
import { AdminInput, FieldLabel, SectionHeader, Surface } from '../ui';

export function PaymentContactCard({
  whatsappNumber,
  pixKey,
  pixKeyEnabled,
  onChangeWhatsapp,
  onChangePixKey,
  onChangePixKeyEnabled,
}: {
  whatsappNumber: string;
  pixKey: string;
  pixKeyEnabled: boolean;
  onChangeWhatsapp: (value: string) => void;
  onChangePixKey: (value: string) => void;
  onChangePixKeyEnabled: (enabled: boolean) => void;
}) {
  return (
    <div className="space-y-5">
      <Surface className="space-y-4">
        <SectionHeader
          title="WhatsApp de atendimento"
          description="Número oficial que recebe os pedidos dos clientes."
          icon={<LuMessageCircle />}
        />
        <div>
          <FieldLabel htmlFor="admin-whatsapp">Número com DDD</FieldLabel>
          <AdminInput
            id="admin-whatsapp"
            type="tel"
            autoComplete="tel"
            value={whatsappNumber}
            onChange={(e) => onChangeWhatsapp(e.target.value)}
            placeholder="55 84 98729-1269"
          />
          <p className="mt-1.5 text-xs text-zinc-500 leading-relaxed">
            Informe o DDI + DDD + telefone do restaurante. Este contato é independente da chave PIX.
          </p>
        </div>
      </Surface>

      <Surface className="space-y-4">
        <SectionHeader
          title="Chave PIX"
          description="Configuração de recebimento via PIX nos pedidos do cardápio."
          icon={<LuQrCode />}
        />

        <label className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={pixKeyEnabled}
            onChange={(e) => onChangePixKeyEnabled(e.target.checked)}
            className="form-checkbox mt-0.5 shrink-0"
          />
          <span className="text-sm font-semibold text-zinc-100">
            Enviar chave PIX na mensagem do pedido
            <span className="block mt-1 text-xs font-normal text-zinc-400 leading-relaxed">
              Desmarque para cobrar o PIX na maquininha: o pedido mostra &ldquo;PIX&rdquo; e &ldquo;Pagamento na entrega&rdquo;, sem a chave.
            </span>
          </span>
        </label>

        <div>
          <FieldLabel htmlFor="admin-pix">Chave para recebimento</FieldLabel>
          <AdminInput
            id="admin-pix"
            type="text"
            value={pixKey}
            onChange={(e) => onChangePixKey(e.target.value)}
            placeholder="CPF, e-mail, telefone ou chave aleatória"
          />
          <p className="mt-1.5 text-xs text-zinc-500 leading-relaxed">
            Exibida nas mensagens de WhatsApp quando o cliente escolhe pagar via PIX.
          </p>
        </div>

        {pixKeyEnabled && !pixKey.trim() && (
          <p
            role="status"
            className="rounded-xl border border-amber-500/35 bg-amber-500/12 px-3.5 py-2.5 text-xs text-amber-200 leading-relaxed"
          >
            Cadastre uma chave ou desmarque o envio da chave para disponibilizar o pagamento via PIX no cardápio.
          </p>
        )}
      </Surface>
    </div>
  );
}
