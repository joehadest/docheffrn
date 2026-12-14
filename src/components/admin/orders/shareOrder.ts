import type { Pedido } from '@/types/cart';
import { fetchCurrentCheckoutSettings, pixPaymentLine } from '@/utils/checkoutSettings';
import { financialOrderTotal, FINANCE_TIME_ZONE } from '@/utils/financePeriod';
import { formatCurrency } from '@/utils/formatCurrency';

export const STATUS_DISPLAY_TEXT: Record<Pedido['status'], string> = {
  pendente: 'Pendente',
  preparando: 'Preparando',
  pronto: 'Pronto',
  em_entrega: 'Em Entrega',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
};

export function formatOrderDateTime(dateString: string) {
  return new Date(dateString).toLocaleString('pt-BR', {
    timeZone: FINANCE_TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calculateOrderSubtotal(pedido: Pedido) {
  return pedido.itens.reduce((acc, item) => acc + item.preco * item.quantidade, 0);
}

export function calculateOrderDeliveryFee(pedido: Pedido) {
  return pedido.tipoEntrega === 'entrega' ? (pedido.endereco?.deliveryFee ?? 0) : 0;
}

export async function shareOrderSummary(pedido: Pedido): Promise<{ ok: boolean; notice?: string }> {
  let pixLine = '';
  if (pedido.formaPagamento?.toLowerCase() === 'pix') {
    try {
      pixLine = pixPaymentLine(await fetchCurrentCheckoutSettings(true), '*Chave PIX:*');
    } catch (error) {
      return {
        ok: false,
        notice: error instanceof Error ? error.message : 'Não foi possível conferir a chave PIX.',
      };
    }
  }

  const endereco = pedido.endereco;
  const enderecoFormatado =
    pedido.tipoEntrega === 'local'
      ? `Mesa: ${pedido.mesa || '-'}`
      : pedido.tipoEntrega === 'retirada' || !endereco?.address
      ? 'Retirada no local'
      : `${endereco.address.street}, ${endereco.address.number}${
          endereco.address.complement ? ` - ${endereco.address.complement}` : ''
        }\nBairro: ${endereco.address.neighborhood}\nPonto de Referência: ${
          endereco.address.referencePoint || 'Nenhum'
        }`;

  const formaPagamento =
    pedido.formaPagamento?.toLowerCase() === 'pix'
      ? 'PIX'
      : pedido.formaPagamento === 'cartao'
      ? 'Cartão'
      : 'Dinheiro';

  const troco =
    pedido.formaPagamento === 'dinheiro' && pedido.troco ? `\nTroco para: R$ ${pedido.troco}` : '';

  const taxaEntregaValor = calculateOrderDeliveryFee(pedido);
  const taxaEntrega = taxaEntregaValor > 0 ? `\nTaxa de Entrega: ${formatCurrency(taxaEntregaValor)}` : '';

  const itensFormatados = pedido.itens
    .map(
      (item) =>
        `*${item.quantidade}x ${item.nome}*${item.size ? ` (${item.size})` : ''}${
          item.border ? `\n  - Borda: ${item.border}` : ''
        }${item.extras && item.extras.length > 0 ? `\n  - Extras: ${item.extras.join(', ')}` : ''}${
          item.observacao ? `\n  - _Obs: ${item.observacao}_` : ''
        }\n  - ${formatCurrency(item.preco * item.quantidade)}`
    )
    .join('\n\n');

  const subtotal = calculateOrderSubtotal(pedido);
  const total = financialOrderTotal(pedido);

  const message =
    `*Do'Cheff - Pedido #${pedido._id.slice(-6)}*\n\n` +
    `*Data:* ${formatOrderDateTime(pedido.data)}\n` +
    `*Status:* ${STATUS_DISPLAY_TEXT[pedido.status]}\n\n` +
    `*Cliente:*\nNome: ${pedido.cliente.nome}\nTelefone: ${pedido.cliente.telefone}\n\n` +
    `*Endereço de Entrega:*\n${enderecoFormatado}\n\n` +
    `*Itens do Pedido:*\n${itensFormatados}\n\n` +
    `*Resumo Financeiro:*\nSubtotal: ${formatCurrency(subtotal)}${taxaEntrega}\n*Total: ${formatCurrency(total)}*\n\n` +
    `*Forma de Pagamento:* ${formaPagamento}${troco}${
      pedido.formaPagamento?.toLowerCase() === 'pix' ? `\n${pixLine}` : ''
    }\n\n` +
    `*Observações Gerais:*\n${pedido.observacoes || 'Nenhuma'}`;

  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title: `Pedido Do'Cheff #${pedido._id.slice(-6)}`, text: message });
      return { ok: true };
    } catch {
      /* User canceled or share unsupported -> fallback silently */
      return { ok: true };
    }
  }

  try {
    await navigator.clipboard.writeText(message);
    return { ok: true, notice: 'Pedido copiado para a área de transferência!' };
  } catch {
    return { ok: false, notice: 'Não foi possível copiar o pedido.' };
  }
}
