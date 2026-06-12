import type { UnitOfMeasure } from './auth';

export interface CartItem {
  id: string;
  product_name: string;
  producer_id: string;
  producer_name: string;
  quantity: number;
  stock: number;
  unit_price: number;
  currency: string;
  unit_of_measure: UnitOfMeasure;
  available_from: string | null;
  available_until: string | null;
}

export interface CartGroup {
  producer_id: string;
  producer_name: string;
  items: CartItem[];
  subtotal: number;
}
