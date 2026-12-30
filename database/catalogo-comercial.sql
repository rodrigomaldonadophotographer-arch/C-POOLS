-- C&C Albercas y Más | Catálogo comercial
create extension if not exists pgcrypto;
create table if not exists public.cc_catalog_admins (
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table if not exists public.cc_catalog_settings (
 id integer primary key default 1 check(id=1),
 business_name text not null default 'C&C Albercas y Más',
 tagline text not null default 'Soluciones para albercas',
 about_text text not null default '',
 phone text not null default '',
 whatsapp text not null default '',
 email text not null default '',
 address text not null default '',
 logo_url text not null default 'images/logo-cc.png',
 cover_url text not null default 'images/fondo-albercas.jpg',
 updated_at timestamptz not null default now()
);
insert into public.cc_catalog_settings(id) values(1) on conflict(id) do nothing;
create table if not exists public.cc_catalog_categories (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 description text not null default '',
 image_url text not null default '',
 sort_order int not null default 0,
 active boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.cc_catalog_products (
 id uuid primary key default gen_random_uuid(),
 category_id uuid references public.cc_catalog_categories(id) on delete set null,
 name text not null,
 description text not null default '',
 details text not null default '',
 image_url text not null default '',
 price numeric(12,2),
 price_label text not null default 'Consultar precio',
 unit text not null default 'pieza',
 featured boolean not null default false,
 best_seller boolean not null default false,
 active boolean not null default true,
 sort_order int not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.cc_catalog_promotions (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 description text not null default '',
 image_url text not null default '',
 starts_at timestamptz,
 ends_at timestamptz,
 active boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.cc_catalog_quotes (
 id uuid primary key default gen_random_uuid(),
 customer_name text not null,
 customer_phone text not null,
 customer_email text not null default '',
 notes text not null default '',
 items jsonb not null default '[]'::jsonb,
 status text not null default 'recibida',
 created_at timestamptz not null default now()
);
alter table public.cc_catalog_admins enable row level security;
alter table public.cc_catalog_settings enable row level security;
alter table public.cc_catalog_categories enable row level security;
alter table public.cc_catalog_products enable row level security;
alter table public.cc_catalog_promotions enable row level security;

alter table public.cc_catalog_quotes enable row level security;
create or replace function public.cc_is_catalog_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.cc_catalog_admins where user_id=auth.uid());
$$;
revoke all on function public.cc_is_catalog_admin() from public;
grant execute on function public.cc_is_catalog_admin() to authenticated;
drop policy if exists cc_settings_public_read on public.cc_catalog_settings;
create policy cc_settings_public_read on public.cc_catalog_settings for select using (true);
drop policy if exists cc_categories_public_read on public.cc_catalog_categories;
create policy cc_categories_public_read on public.cc_catalog_categories for select using (active=true);
drop policy if exists cc_products_public_read on public.cc_catalog_products;
create policy cc_products_public_read on public.cc_catalog_products for select using (active=true);
drop policy if exists cc_promotions_public_read on public.cc_catalog_promotions;
create policy cc_promotions_public_read on public.cc_catalog_promotions for select using (active=true and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>=now()));
drop policy if exists cc_quotes_public_insert on public.cc_catalog_quotes;
create policy cc_quotes_public_insert on public.cc_catalog_quotes for insert with check (true);
do $$ declare t text; begin
 foreach t in array array['cc_catalog_admins','cc_catalog_settings','cc_catalog_categories','cc_catalog_products','cc_catalog_promotions','cc_catalog_quotes'] loop
  execute format('drop policy if exists %I on public.%I',t||'_admin_all',t);
  execute format('create policy %I on public.%I for all to authenticated using (public.cc_is_catalog_admin()) with check (public.cc_is_catalog_admin())',t||'_admin_all',t);
 end loop;
end $$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('cc-catalogo','cc-catalogo',true,10485760,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=10485760,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists cc_catalog_images_public_read on storage.objects;
create policy cc_catalog_images_public_read on storage.objects for select using(bucket_id='cc-catalogo');
drop policy if exists cc_catalog_images_admin_insert on storage.objects;
create policy cc_catalog_images_admin_insert on storage.objects for insert to authenticated with check(bucket_id='cc-catalogo' and public.cc_is_catalog_admin());
drop policy if exists cc_catalog_images_admin_update on storage.objects;
create policy cc_catalog_images_admin_update on storage.objects for update to authenticated using(bucket_id='cc-catalogo' and public.cc_is_catalog_admin()) with check(bucket_id='cc-catalogo' and public.cc_is_catalog_admin());
drop policy if exists cc_catalog_images_admin_delete on storage.objects;
create policy cc_catalog_images_admin_delete on storage.objects for delete to authenticated using(bucket_id='cc-catalogo' and public.cc_is_catalog_admin());
grant select on public.cc_catalog_settings,public.cc_catalog_categories,public.cc_catalog_products,public.cc_catalog_promotions to anon,authenticated;
grant insert on public.cc_catalog_quotes to anon,authenticated;
grant all on public.cc_catalog_admins,public.cc_catalog_settings,public.cc_catalog_categories,public.cc_catalog_products,public.cc_catalog_promotions,public.cc_catalog_quotes to authenticated;


-- Extensiones del catálogo comercial
create table if not exists public.cc_catalog_services(id uuid primary key default gen_random_uuid(),title text not null,description text not null default '',details text not null default '',image_url text not null default '',active boolean not null default true,sort_order int not null default 0,created_at timestamptz not null default now());
create table if not exists public.cc_catalog_projects(id uuid primary key default gen_random_uuid(),title text not null,description text not null default '',location text not null default '',image_url text not null default '',active boolean not null default true,sort_order int not null default 0,created_at timestamptz not null default now());
alter table public.cc_catalog_products add column if not exists presentations text not null default '';
alter table public.cc_catalog_services enable row level security;alter table public.cc_catalog_projects enable row level security;
create policy cc_services_public_read on public.cc_catalog_services for select using(active=true);
create policy cc_projects_public_read on public.cc_catalog_projects for select using(active=true);
create policy cc_services_admin_all on public.cc_catalog_services for all to authenticated using(public.cc_is_catalog_admin()) with check(public.cc_is_catalog_admin());
create policy cc_projects_admin_all on public.cc_catalog_projects for all to authenticated using(public.cc_is_catalog_admin()) with check(public.cc_is_catalog_admin());
grant select on public.cc_catalog_services,public.cc_catalog_projects to anon,authenticated;grant all on public.cc_catalog_services,public.cc_catalog_projects to authenticated;

-- Acceso administrativo exclusivamente por invitación de correo
create table if not exists public.cc_catalog_admin_invites(email text primary key,created_at timestamptz not null default now());
alter table public.cc_catalog_admin_invites enable row level security;
revoke all on public.cc_catalog_admin_invites from anon,authenticated;
create or replace function public.cc_register_catalog_admin() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if not exists(select 1 from public.cc_catalog_admin_invites where lower(email)=lower(new.email)) then raise exception 'Este correo no tiene una invitación de administración para C&C.'; end if;
 insert into public.cc_catalog_admins(user_id) values(new.id) on conflict(user_id) do nothing;
 delete from public.cc_catalog_admin_invites where lower(email)=lower(new.email);
 return new;
end;
$$;
drop trigger if exists cc_catalog_admin_signup on auth.users;
create trigger cc_catalog_admin_signup after insert on auth.users for each row execute function public.cc_register_catalog_admin();
