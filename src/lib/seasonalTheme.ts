export type Season = 'natal' | undefined;

// Textos sazonais e de configuração sujeitos à aprovação do cliente.
export const christmas = {
    greeting: 'Feliz Natal',
    badge: 'Natal',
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
    // Sugestão de Natal — aprovar com o cliente antes de ativar.
    natal: {
        image: '/natal/hero-natal.jpg',
        alt: 'Fatia de pizza de catfrango sendo servida',
        eyebrow: 'NATAL NO DO’CHEFF',
        firstLine: 'É Natal.',
        secondLine: 'Vamos ',
        highlight: 'dividir?',
        description: 'Escolha seus sabores favoritos e reúna quem você ama em volta da mesa.',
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
