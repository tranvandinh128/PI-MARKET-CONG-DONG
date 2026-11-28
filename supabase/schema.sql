-- PI MARKET CỘNG ĐỒNG: initial schema draft for Supabase PostgreSQL.
-- Review and test all RLS policies before production.

create extension if not exists pgcrypto;

create type public.market_role as enum ('customer', 'seller', 'moderator', 'super_admin');
create type public.shop_status as enum ('pending', 'approved', 'rejected', 'suspended');
create type public.product_status as enum ('draft', 'pending', 'approved', 'rejected', 'suspended');
create type public.order_status as enum ('pending_payment', 'confirmed', 'processing', 'shipped', 'delivered', 'completed', 'cancelled', 'disputed', 'refunded');
create type public.payment_status as enum ('unpaid', 'pending', 'paid', 'failed', 'refunded', 'cod_due', 'cod_collected', 'reconciled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  phone text,
  pi_uid text unique,
  created_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.market_role not null,
  granted_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  name text not null,
  description text,
  contact_phone text,
  pickup_address jsonb,
  status public.shop_status not null default 'pending',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id),
  title text not null,
  description text,
  category text not null,
  sku text,
  price_vnd bigint not null check (price_vnd > 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  images jsonb not null default '[]'::jsonb,
  origin text,
  quality_documents jsonb not null default '[]'::jsonb,
  status public.product_status not null default 'pending',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid not null references public.profiles(id),
  shop_id uuid not null references public.shops(id),
  status public.order_status not null default 'pending_payment',
  goods_vnd bigint not null check (goods_vnd >= 0),
  goods_pi numeric(24,8) not null check (goods_pi >= 0),
  shipping_vnd bigint not null default 0 check (shipping_vnd >= 0),
  pi_vnd_rate numeric(24,8) not null check (pi_vnd_rate > 0),
  pricing_mode text not null check (pricing_mode in ('FIXED','MARKET_REFERENCE')),
  pricing_source text,
  pricing_observed_at timestamptz,
  pricing_snapshot jsonb not null default '{}'::jsonb,
  shipping_address jsonb not null,
  created_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id),
  product_title_snapshot text not null,
  unit_price_vnd bigint not null,
  quantity integer not null check (quantity > 0),
  line_total_vnd bigint not null
);

create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  carrier text not null,
  tracking_number text not null,
  tracking_url text,
  shipped_at timestamptz,
  delivery_status text not null default 'label_created',
  last_synced_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id),
  method text not null check (method in ('PI','COD','VND_OTHER')),
  status public.payment_status not null default 'unpaid',
  amount_pi numeric(24,8),
  amount_vnd bigint,
  provider_reference text,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id),
  account_code text not null,
  direction text not null check (direction in ('debit','credit')),
  asset text not null check (asset in ('PI','VND')),
  amount numeric(24,8) not null check (amount > 0),
  reference text not null,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable RLS. Add narrowly scoped policies after roles and authorization helpers
-- have been implemented and tested. Do not expose service-role credentials.
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.shops enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.shipments enable row level security;
alter table public.payments enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.audit_logs enable row level security;

-- IMPORTANT: No permissive policies are included intentionally.
-- Until explicit policies are added, access is denied to client roles.
