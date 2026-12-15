-- C&C ALBERCAS Y MÁS · PLANTILLA LIMPIA DE BASE DE DATOS
-- Esquema preparado para la futura conexión al proyecto dedicado de C&C.
-- No incluye usuarios, datos reales, claves ni acceso público.
-- Todas las tablas expuestas llevan RLS habilitado y no se crean políticas anon.
-- Antes de producción: crear políticas de negocio/sucursal/usuario y permisos.

create extension if not exists pgcrypto;

create table if not exists public.cc_negocios (
 id uuid primary key default gen_random_uuid(),
 nombre text not null,
 zona_horaria text not null default 'America/Mexico_City',
 activo boolean not null default true,
 creado_en timestamptz not null default now()
);
create table if not exists public.cc_sucursales (
 id uuid primary key default gen_random_uuid(),
 negocio_id uuid not null references public.cc_negocios(id) on delete cascade,
 codigo text not null,
 nombre text not null,
 direccion text,
 activa boolean not null default true,
 creado_en timestamptz not null default now(),
 unique (negocio_id,codigo)
);
create table if not exists public.cc_usuarios (
 id uuid primary key default gen_random_uuid(),
 negocio_id uuid not null references public.cc_negocios(id) on delete cascade,
 auth_user_id uuid unique references auth.users(id) on delete set null,
 nombre text not null,
 correo text,
 estado text not null default 'pendiente' check (estado in ('pendiente','activo','suspendido')),
 creado_en timestamptz not null default now()
);
create table if not exists public.cc_roles (
 id uuid primary key default gen_random_uuid(),
 negocio_id uuid not null references public.cc_negocios(id) on delete cascade,
 nombre text not null,
 descripcion text,
 unique (negocio_id,nombre)
);
create table if not exists public.cc_permisos (
 codigo text primary key,
 descripcion text not null
);
create table if not exists public.cc_usuario_roles (
 id uuid primary key default gen_random_uuid(),
 usuario_id uuid not null references public.cc_usuarios(id) on delete cascade,
 rol_id uuid not null references public.cc_roles(id) on delete cascade,
 sucursal_id uuid references public.cc_sucursales(id) on delete cascade,
 unique nulls not distinct (usuario_id,rol_id,sucursal_id)
);
create table if not exists public.cc_rol_permisos (
 rol_id uuid not null references public.cc_roles(id) on delete cascade,
 permiso_codigo text not null references public.cc_permisos(codigo) on delete cascade,
 primary key(rol_id,permiso_codigo)
);
create table if not exists public.cc_categorias (
 id uuid primary key default gen_random_uuid(),
 negocio_id uuid not null references public.cc_negocios(id) on delete cascade,
 nombre text not null,
 activa boolean not null default true,
 unique(negocio_id,nombre)
);
create table if not exists public.cc_catalogo (
 id uuid primary key default gen_random_uuid(),
 negocio_id uuid not null references public.cc_negocios(id) on delete cascade,
 categoria_id uuid references public.cc_categorias(id) on delete set null,
 tipo text not null check(tipo in ('producto','servicio')),
 clave text,
 nombre text not null,
 descripcion text,
 precio numeric(12,2) not null default 0 check(precio>=0),
 costo numeric(12,2) check(costo is null or costo>=0),
 unidad text not null default 'pieza',
 controla_existencia boolean not null default true,
 stock_minimo numeric(12,2) not null default 0,
 imagen_url text,
 activo boolean not null default true,
 creado_en timestamptz not null default now(),
 actualizado_en timestamptz not null default now(),
 unique(negocio_id,clave)
);
create table if not exists public.cc_inventarios (
 id uuid primary key default gen_random_uuid(),
 negocio_id uuid not null references public.cc_negocios(id) on delete cascade,
 sucursal_id uuid not null references public.cc_sucursales(id) on delete cascade,
 catalogo_id uuid not null references public.cc_catalogo(id) on delete cascade,
 existencia numeric(14,3) not null default 0,
 actualizado_en timestamptz not null default now(),
 unique(sucursal_id,catalogo_id)
);
create table if not exists public.cc_cajas (
 id uuid primary key default gen_random_uuid(),
 negocio_id uuid not null references public.cc_negocios(id) on delete cascade,
 sucursal_id uuid not null references public.cc_sucursales(id) on delete cascade,
 nombre text not null default 'Caja principal',
 activa boolean not null default true,
 creado_en timestamptz not null default now(),
 unique(sucursal_id,nombre)
);
create table if not exists public.cc_cortes_caja (
 id uuid primary key default gen_random_uuid(),
 negocio_id uuid not null references public.cc_negocios(id) on delete cascade,
 caja_id uuid not null references public.cc_cajas(id) on delete restrict,
 abierto_por uuid references public.cc_usuarios(id) on delete set null,
 cerrado_por uuid references public.cc_usuarios(id) on delete set null,
 fondo_inicial numeric(12,2) not null default 0,
 total_efectivo numeric(12,2) not null default 0,
 total_tarjeta numeric(12,2) not null default 0,
 total_transferencia numeric(12,2) not null default 0,
 estado text not null default 'abierto' check(estado in ('abierto','cerrado')),
 abierto_en timestamptz not null default now(),
 cerrado_en timestamptz
);
create table if not exists public.cc_ventas (
 id uuid primary key default gen_random_uuid(),
 negocio_id uuid not null references public.cc_negocios(id) on delete cascade,
 sucursal_id uuid not null references public.cc_sucursales(id) on delete restrict,
 corte_caja_id uuid references public.cc_cortes_caja(id) on delete set null,
 folio text not null,
 subtotal numeric(12,2) not null default 0,
 descuento numeric(12,2) not null default 0,
 total numeric(12,2) not null default 0,
 forma_pago text not null check(forma_pago in ('efectivo','tarjeta','transferencia','mixto')),
 estado text not null default 'pagada' check(estado in ('pendiente','pagada','cancelada')),
 registrado_por uuid references public.cc_usuarios(id) on delete set null,
 creado_en timestamptz not null default now(),
 unique(negocio_id,folio)
);
create table if not exists public.cc_venta_detalles (
 id uuid primary key default gen_random_uuid(),
 venta_id uuid not null references public.cc_ventas(id) on delete cascade,
 catalogo_id uuid not null references public.cc_catalogo(id) on delete restrict,
 cantidad numeric(14,3) not null check(cantidad>0),
 precio_unitario numeric(12,2) not null check(precio_unitario>=0),
 importe numeric(12,2) not null check(importe>=0)
);
create table if not exists public.cc_movimientos_inventario (
 id uuid primary key default gen_random_uuid(),
 negocio_id uuid not null references public.cc_negocios(id) on delete cascade,
 sucursal_id uuid not null references public.cc_sucursales(id) on delete restrict,
 catalogo_id uuid not null references public.cc_catalogo(id) on delete restrict,
 tipo text not null check(tipo in ('entrada','salida','ajuste','traspaso_salida','traspaso_entrada')),
 cantidad numeric(14,3) not null check(cantidad>0),
 existencia_anterior numeric(14,3) not null,
 existencia_actual numeric(14,3) not null,
 sucursal_origen_id uuid references public.cc_sucursales(id) on delete set null,
 sucursal_destino_id uuid references public.cc_sucursales(id) on delete set null,
 venta_id uuid references public.cc_ventas(id) on delete set null,
 observaciones text,
 registrado_por uuid references public.cc_usuarios(id) on delete set null,
 creado_en timestamptz not null default now()
);
create table if not exists public.cc_promociones (
 id uuid primary key default gen_random_uuid(),
 negocio_id uuid not null references public.cc_negocios(id) on delete cascade,
 nombre text not null,
 descripcion text,
 inicia_en timestamptz,
 termina_en timestamptz,
 activa boolean not null default false,
 creado_en timestamptz not null default now()
);
create table if not exists public.cc_servicios_programados (
 id uuid primary key default gen_random_uuid(),
 negocio_id uuid not null references public.cc_negocios(id) on delete cascade,
 sucursal_id uuid references public.cc_sucursales(id) on delete set null,
 catalogo_id uuid references public.cc_catalogo(id) on delete set null,
 cliente_nombre text,
 telefono text,
 descripcion text not null,
 estado text not null default 'pendiente' check(estado in ('pendiente','programado','en_proceso','terminado','cancelado')),
 programado_para timestamptz,
 asignado_a uuid references public.cc_usuarios(id) on delete set null,
 creado_en timestamptz not null default now()
);

insert into public.cc_permisos(codigo,descripcion) values
 ('ver_resumen','Consultar el tablero general'),
 ('abrir_caja','Abrir una caja de sucursal'),
 ('registrar_ventas','Registrar ventas y pagos'),
 ('cerrar_caja','Realizar corte y cierre de caja'),
 ('ver_inventario','Consultar existencias'),
 ('gestionar_inventario','Registrar entradas y ajustes'),
 ('realizar_traspasos','Mover existencias entre sucursales'),
 ('gestionar_catalogo','Crear y editar productos y servicios'),
 ('gestionar_promociones','Crear y activar promociones'),
 ('gestionar_servicios','Administrar servicios programados'),
 ('ver_historial','Consultar movimientos e historial'),
 ('gestionar_sucursales','Crear y editar sucursales'),
 ('gestionar_usuarios','Administrar usuarios y roles'),
 ('gestionar_configuracion','Modificar configuraciones del negocio')
on conflict (codigo) do nothing;

create index if not exists cc_sucursales_negocio_idx on public.cc_sucursales(negocio_id);
create index if not exists cc_catalogo_negocio_activo_idx on public.cc_catalogo(negocio_id,activo);
create index if not exists cc_inventarios_sucursal_idx on public.cc_inventarios(sucursal_id);
create index if not exists cc_movimientos_negocio_fecha_idx on public.cc_movimientos_inventario(negocio_id,creado_en desc);
create index if not exists cc_ventas_negocio_fecha_idx on public.cc_ventas(negocio_id,creado_en desc);
create index if not exists cc_cortes_caja_sucursal_estado_idx on public.cc_cortes_caja(caja_id,estado);

alter table public.cc_negocios enable row level security;
alter table public.cc_sucursales enable row level security;
alter table public.cc_usuarios enable row level security;
alter table public.cc_roles enable row level security;
alter table public.cc_permisos enable row level security;
alter table public.cc_usuario_roles enable row level security;
alter table public.cc_rol_permisos enable row level security;
alter table public.cc_categorias enable row level security;
alter table public.cc_catalogo enable row level security;
alter table public.cc_inventarios enable row level security;
alter table public.cc_cajas enable row level security;
alter table public.cc_cortes_caja enable row level security;
alter table public.cc_ventas enable row level security;
alter table public.cc_venta_detalles enable row level security;
alter table public.cc_movimientos_inventario enable row level security;
alter table public.cc_promociones enable row level security;
alter table public.cc_servicios_programados enable row level security;

-- Sin políticas públicas ni GRANT a anon: la demo usa datos locales ficticios.
-- Al contratar: definir aislamiento negocio_id/sucursal_id, permisos por rol y accesos Auth.
