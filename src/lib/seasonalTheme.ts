export type Season = 'natal' | undefined;

export const christmas = {
    greeting: 'Feliz Natal',
    badge: 'Especial de Natal',
    bannerText: "Boas Festas no Do'Cheff · Sabores artesanais para celebrar em família",
    bannerShort: "Feliz Natal no Do'Cheff",
    menuEyebrow: "ESPECIAL DE NATAL · DO'CHEFF",
    menuTitleStart: 'Mesa farta, ',
    menuTitleHighlight: 'forno quente.',
    menuSubtitle: 'Monte seu pedido natalino e compartilhe o melhor sabor com quem você ama.',
    footerHeading: "Feliz Natal do Do'Cheff",
    footerMessage: 'Desejamos uma noite iluminada, mesa cheia e momentos inesquecíveis ao lado de quem você ama.',
    caption: 'Noite de Natal em família.',
    captionDetail: 'Do nosso forno artesanal direto para a sua ceia.',
} as const;

export const hero = {
    off: {
        image: '/pizzas/pizzadecalabresa.jpg',
        alt: 'Pizza de calabresa com queijo e borda dourada',
        eyebrow: 'FEITO COM CAPRICHO. FEITO PRA VOCÊ.',
        firstLine: 'Seu próximo',
        secondLine: 'momento ',
        highlight: 'favorito.',
        description: "Uma pizza para compartilhar. Uma massa para se apaixonar. Escolha seu sabor e deixe o resto com o Do'Cheff.",
    },
    natal: {
        image: '/natal/hero-natal.jpg',
        alt: 'Fatia de pizza artesanal sendo servida na noite de Natal do Do’Cheff',
        eyebrow: "NATAL NO DO'CHEFF · ALTO RODRIGUES",
        firstLine: 'É Natal.',
        secondLine: 'Vamos ',
        highlight: 'celebrar?',
        description: 'Massas artesanais, pizzas quentinhas e ingredientes selecionados para reunir quem você ama em volta da mesa.',
    },
} as const;

export const heroLabels = {
    order: 'Escolher meu pedido',
    about: 'Conheça a casa',
    city: 'Alto Rodrigues, RN',
    loading: 'Consultando horário',
    open: 'Aberto para pedidos',
    closed: 'Fechado no momento',
    caption: 'O sabor de estar em casa.',
    captionDetail: 'Do nosso cardápio para a sua mesa.',
    stamp: ["DO'CHEFF", 'feito com', 'capricho', 'ALTO RODRIGUES'],
} as const;

export const themeModes = ['off', 'natal', 'auto'] as const;
export type ThemeMode = typeof themeModes[number];

export function isThemeMode(value: unknown): value is ThemeMode {
    return themeModes.some(mode => mode === value);
}

export function resolveSeason(mode: unknown, now = new Date()): Season {
    if (mode === 'natal') return 'natal';
    if (mode !== 'auto') return undefined;

    const parts = new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Fortaleza', month: 'numeric', day: 'numeric',
    }).formatToParts(now);
    const month = Number(parts.find(part => part.type === 'month')?.value);
    const day = Number(parts.find(part => part.type === 'day')?.value);
    return month === 12 || (month === 1 && day <= 6) ? 'natal' : undefined;
}

export const themeLabels = {
    title: 'Aparência',
    label: 'Tema sazonal',
    options: { off: 'Desligado', natal: 'Natal', auto: 'Automático' },
    help: 'No automático, o Natal aparece de 1º de dezembro a 6 de janeiro, pelo horário de Fortaleza.',
    save: 'Salvar tema',
    saving: 'Salvando…',
    saved: 'Tema salvo. A mudança aparece imediatamente no painel e ao recarregar o cardápio.',
    error: 'Não foi possível salvar o tema. Tente novamente.',
    invalid: 'Tema sazonal inválido.',
} as const;
