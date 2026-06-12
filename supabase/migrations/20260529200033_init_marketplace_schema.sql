-- AgroDirecto — modelo de datos del marketplace (identidad geográfica)
-- Stack: Supabase / Postgres. Esta migración crea el esquema base del proyecto.

create type user_role as enum ('producer', 'buyer', 'carrier', 'admin');
create type geo_status as enum ('pending', 'verified', 'rejected');
create type location_source as enum ('manual', 'gps', 'map_pin', 'admin');
create type publication_status as enum ('draft', 'published', 'paused', 'sold_out');
create type order_status as enum ('open', 'negotiating', 'confirmed', 'in_transit', 'completed', 'cancelled');

create table if not exists profiles (
  id uuid primary key,
  email text not null unique,
  full_name text not null,
  phone text null,
  role user_role not null,

  -- identidad geográfica
  department text null,
  province text null,
  municipality text null,
  community text null,
  farm_name text null,
  latitude numeric(9,6) null,
  longitude numeric(9,6) null,
  geo_status geo_status not null default 'pending',
  location_source location_source null,
  location_precision_meters integer null,
  location_notes text null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists producer_profiles (
  profile_id uuid primary key references profiles(id) on delete cascade,
  production_type text null,
  cultivated_area_ha numeric(10,2) null,
  estimated_capacity_kg numeric(12,2) null,
  harvest_window_start date null,
  harvest_window_end date null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists buyer_profiles (
  profile_id uuid primary key references profiles(id) on delete cascade,
  company_name text null,
  buyer_type text null,
  monthly_demand_kg numeric(12,2) null,
  coverage_area text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists carrier_profiles (
  profile_id uuid primary key references profiles(id) on delete cascade,
  company_name text null,
  fleet_size integer null,
  capacity_kg numeric(12,2) null,
  cold_chain boolean not null default false,
  coverage_area text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists product_publications (
  id uuid primary key default gen_random_uuid(),
  producer_id uuid not null references profiles(id) on delete cascade,
  product_name text not null,
  category text null,
  quantity_kg numeric(12,2) not null,
  unit_price numeric(12,2) null,
  currency text not null default 'BOB',
  available_from date null,
  available_until date null,
  origin_profile_id uuid not null references profiles(id),
  status publication_status not null default 'draft',
  photo_urls text[] not null default '{}'::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  publication_id uuid not null references product_publications(id) on delete cascade,
  buyer_id uuid not null references profiles(id),
  carrier_id uuid null references profiles(id),
  requested_quantity_kg numeric(12,2) not null,
  offered_price numeric(12,2) null,
  status order_status not null default 'open',
  pickup_latitude numeric(9,6) null,
  pickup_longitude numeric(9,6) null,
  delivery_latitude numeric(9,6) null,
  delivery_longitude numeric(9,6) null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
