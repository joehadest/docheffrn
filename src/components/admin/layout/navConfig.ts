import React from 'react';
import {
  LuArmchair,
  LuBike,
  LuBookOpen,
  LuChartColumn,
  LuChefHat,
  LuClipboardList,
  LuLayoutDashboard,
  LuSettings,
  LuUsers,
  LuWallet,
} from 'react-icons/lu';

export type AdminTab =
  | 'overview'
  | 'orders'
  | 'kitchen'
  | 'mesas'
  | 'deliveries'
  | 'menu'
  | 'customers'
  | 'financeiro'
  | 'reports'
  | 'settings';

export type NavGroupId = 'operacao' | 'gestao' | 'sistema';

export interface NavItemConfig {
  id: AdminTab;
  label: string;
  shortLabel?: string;
  group: NavGroupId;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

export const NAV_GROUPS: { id: NavGroupId; label: string }[] = [
  { id: 'operacao', label: 'Operação' },
  { id: 'gestao', label: 'Gestão' },
  { id: 'sistema', label: 'Sistema' },
];

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'overview',
    label: 'Visão Geral',
    shortLabel: 'Início',
    group: 'operacao',
    icon: LuLayoutDashboard,
    description: 'Indicadores do dia e fila em andamento',
  },
  {
    id: 'orders',
    label: 'Pedidos',
    group: 'operacao',
    icon: LuClipboardList,
    description: 'Central de pedidos em tempo real',
  },
  {
    id: 'kitchen',
    label: 'Cozinha',
    group: 'operacao',
    icon: LuChefHat,
    description: 'Fila de preparo e liberação',
  },
  {
    id: 'mesas',
    label: 'Mesas',
    group: 'operacao',
    icon: LuArmchair,
    description: 'Atendimento presencial e contas',
  },
  {
    id: 'deliveries',
    label: 'Entregas',
    group: 'operacao',
    icon: LuBike,
    description: 'Expedição e equipe de entregadores',
  },
  {
    id: 'menu',
    label: 'Cardápio',
    group: 'gestao',
    icon: LuBookOpen,
    description: 'Produtos, disponibilidade e categorias',
  },
  {
    id: 'customers',
    label: 'Clientes',
    group: 'gestao',
    icon: LuUsers,
    description: 'Base de clientes e histórico',
  },
  {
    id: 'financeiro',
    label: 'Financeiro',
    group: 'gestao',
    icon: LuWallet,
    description: 'Faturamento, períodos e fechamentos',
  },
  {
    id: 'reports',
    label: 'Relatórios',
    group: 'gestao',
    icon: LuChartColumn,
    description: 'Vendas, produtos e horários de pico',
  },
  {
    id: 'settings',
    label: 'Configurações',
    shortLabel: 'Ajustes',
    group: 'sistema',
    icon: LuSettings,
    description: 'Horários, taxas, PIX e segurança',
  },
];

export const MOBILE_PRIMARY_TABS: AdminTab[] = ['orders', 'kitchen', 'menu'];

export function getNavItem(tab: AdminTab): NavItemConfig {
  return NAV_ITEMS.find((item) => item.id === tab) || NAV_ITEMS[0];
}
