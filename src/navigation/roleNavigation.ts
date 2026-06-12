import type { MarketplaceResult, UserRole } from '../types/auth';
import type { ActivityIconName } from '../components/common/ActivityIcon';

export type RoleStackParamList = {
  Home: undefined;
  Profile: undefined;
  EditProfile: undefined;
  Publications: undefined;
  EditPublication: { publicationId?: string } | undefined;
  Marketplace: undefined;
  ProductDetail: { result: MarketplaceResult };
  PreventaCheckout: { result: MarketplaceResult };
  MyReservations: undefined;
  Cart: undefined;
  CartCheckout: undefined;
  QRPayment: {
    preventaOrderIds: string[];
    directOrderIds: string[];
    advanceAmount: number;
    reference: string;
    productNames: string[];
  };
  ProducerOrders: undefined;
};

export const ROLE_HOME_COPY: Record<UserRole, {
  title: string;
  subtitle: string;
  primaryLabel: string;
  activity: { title: string; description: string; icon: ActivityIconName }[];
}> = {
  producer: {
    title: 'Panel de productor',
    subtitle: 'Gestioná tu producción y prepará tus próximas publicaciones.',
    primaryLabel: 'Publicar cosecha',
    activity: [
      { title: 'Catálogo productivo', description: 'Prepará lotes, precios y ventanas de entrega.', icon: 'catalog' },
      { title: 'Estado de cosecha', description: 'Controlá qué productos están listos para ofertar.', icon: 'harvest' },
    ],
  },
  buyer: {
    title: 'Panel de comprador',
    subtitle: 'Explorá productores registrados y organizá tus próximas compras.',
    primaryLabel: 'Buscar productos',
    activity: [
      { title: 'Oportunidades activas', description: 'Detectá productores que encajen con tu demanda.', icon: 'target' },
      { title: 'Compras en curso', description: 'Hacé seguimiento de acuerdos y entregas.', icon: 'cart' },
    ],
  },
  carrier: {
    title: 'Panel de transportista',
    subtitle: 'Administrá viajes, rutas y coordinación logística.',
    primaryLabel: 'Ver viajes disponibles',
    activity: [
      { title: 'Rutas pendientes', description: 'Coordiná retiros y entregas confirmadas.', icon: 'route' },
      { title: 'Capacidad operativa', description: 'Organizá vehículos, cobertura y ventanas de trabajo.', icon: 'truck' },
    ],
  },
};
