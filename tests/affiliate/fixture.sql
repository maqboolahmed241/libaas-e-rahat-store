create extension if not exists pgcrypto;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key);
create or replace function auth.uid()
returns uuid language sql stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

do $roles$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  -- Supabase provides this predefined API role; mirror it in the disposable test DB.
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin;
  end if;
end $roles$;

create table public.store_admins (
  user_id uuid primary key references auth.users(id),
  role text not null default 'admin'
);

create table public.store_orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null,
  status text not null default 'pending' check (status in ('pending','confirmed','packed','shipped','delivered','cancelled','returned','refunded')),
  subtotal numeric(12,2) not null default 0,
  discount_amount numeric(12,2) not null default 0,
  delivery_fee numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  currency_code text not null default 'PKR',
  phone text,
  items jsonb not null default '[]'::jsonb,
  stock_deducted boolean not null default false
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  stock integer not null default 0,
  updated_at timestamptz not null default now()
);
