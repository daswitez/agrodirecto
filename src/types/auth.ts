export type UserRole = 'producer' | 'buyer' | 'carrier';

export type UnitOfMeasure = 'kg' | 'arroba' | 'quintal' | 'tonelada' | 'unidad' | 'caja' | 'docena';
export type ProductCategory = 'verdura' | 'fruta' | 'tuberculo' | 'grano' | 'legumbre' | 'otro';

export type GeoStatus = 'pending' | 'verified' | 'rejected';
export type LocationSource = 'manual' | 'gps' | 'map_pin' | 'admin';
export type PublicationStatus = 'draft' | 'published' | 'paused' | 'sold_out';
export type ProximitySortOrder = 'nearest' | 'farthest';

export interface ProducerProfileData {
  production_type?: string | null;
  cultivated_area_ha?: number | null;
  estimated_capacity_kg?: number | null;
  harvest_window_start?: string | null;
  harvest_window_end?: string | null;
}

export interface BuyerProfileData {
  company_name?: string | null;
  buyer_type?: string | null;
  monthly_demand_kg?: number | null;
  coverage_area?: string | null;
}

export interface CarrierProfileData {
  company_name?: string | null;
  fleet_size?: number | null;
  capacity_kg?: number | null;
  cold_chain?: boolean | null;
  coverage_area?: string | null;
}

export type RoleProfileData = ProducerProfileData & BuyerProfileData & CarrierProfileData;

export interface Profile extends RoleProfileData {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  department?: string | null;
  province?: string | null;
  municipality?: string | null;
  community?: string | null;
  farm_name?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  geo_status?: GeoStatus | null;
  location_source?: LocationSource | null;
  location_precision_meters?: number | null;
  location_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductPublication {
  id: string;
  producer_id: string;
  product_name: string;
  category: ProductCategory | null;
  quantity_kg: number;
  unit_price: number | null;
  currency: string;
  unit_of_measure: UnitOfMeasure;
  available_from: string | null;
  available_until: string | null;
  description: string | null;
  origin_profile_id: string;
  status: PublicationStatus;
  photo_urls: string[];
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MarketplaceResult extends ProductPublication {
  distance_km: number;
  producer_name: string;
  latitude: number | null;
  longitude: number | null;
  municipality: string | null;
}

export interface RegisterForm {
  email: string;
  password: string;
  full_name: string;
  phone?: string;
  role: UserRole;
}

export interface LoginForm {
  email: string;
  password: string;
}

export interface UpdateProfileForm {
  full_name: string;
  phone?: string;
  department?: string;
  province?: string;
  municipality?: string;
  community?: string;
  farm_name?: string;
  latitude?: string;
  longitude?: string;
  location_notes?: string;
  location_source?: LocationSource;
  location_precision_meters?: string;
  production_type?: string;
  cultivated_area_ha?: string;
  estimated_capacity_kg?: string;
  harvest_window_start?: string;
  harvest_window_end?: string;
  company_name?: string;
  buyer_type?: string;
  monthly_demand_kg?: string;
  coverage_area?: string;
  fleet_size?: string;
  capacity_kg?: string;
  cold_chain?: boolean;
}

// ─── Preventa / Payments ──────────────────────────────────────────────────────

export type PaymentStatus =
  | 'pending_advance'   // Seña pendiente — estado inicial
  | 'advance_paid'      // Seña pagada — saldo aún no vencido
  | 'balance_due'       // Saldo pendiente
  | 'completed'         // Pago completo
  | 'cancelled';        // Reserva cancelada

export type OrderStatus = 'open' | 'negotiating' | 'confirmed' | 'in_transit' | 'completed' | 'cancelled';

export interface PreventaOrder {
  id: string;
  publication_id: string;
  buyer_id: string;
  carrier_id: string | null;
  requested_quantity_kg: number;
  offered_price: number | null;
  status: OrderStatus;
  is_preventa: boolean;
  unit_price: number | null;
  total_amount: number | null;
  advance_amount: number | null;
  balance_amount: number | null;
  payment_status: PaymentStatus;
  advance_paid_at: string | null;
  balance_paid_at: string | null;
  available_from: string | null;
  unit_of_measure?: UnitOfMeasure;
  created_at: string;
  updated_at: string;
  // Joined — only present when queried with product_publications
  product_name?: string;
  currency?: string;
}

export interface ProducerOrder extends PreventaOrder {
  buyer_name: string;
  buyer_municipality: string | null;
}

export interface PublicationForm {
  id?: string;
  product_name: string;
  category: ProductCategory | null;
  quantity_kg: string;
  unit_price: string;
  currency: string;
  unit_of_measure: UnitOfMeasure;
  available_from: string;
  available_until: string;
  description: string;
  status: PublicationStatus;
  photo_urls: string[];
}
