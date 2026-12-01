-- =============================================================================
-- INVITTO — Mesa de Regalos (Fase 1 — MVP sin pagos, Plan Pro en adelante)
-- Ejecutar en Supabase SQL Editor (self-hosted supabase.drapersystems.online)
-- DESPUÉS de schema.sql y planes_gating_fix.sql.
--
-- 100% ADITIVO e IDEMPOTENTE. No borra ni modifica datos existentes.
-- Patrón:
--   · Schema 'invitto' (search_path = invitto, public).
--   · RLS estricto: el dueño solo gestiona su propia mesa.
--   · Acceso público de invitados anónimos EXCLUSIVAMENTE vía RPCs SECURITY DEFINER.
--   · La dirección de envío NUNCA se expone en el listado público: solo la
--     recibe quien aparta el regalo presentando su reservation_token.
--   · Gating por plan 100% data-driven vía tabla features + plan_features
--     (feature code = 'gift_registry', habilitada en pro, premium y concierge).
-- =============================================================================

set search_path = invitto, public;

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. FEATURE GATING (plan Pro en adelante)
-- ─────────────────────────────────────────────────────────────────────────────
insert into features (code, name, description, category, ui_group, is_active)
values (
  'gift_registry',
  'Mesa de Regalos',
  'Registro de regalos por enlace con apartado anti-duplicados, dirección de envío privada y seguimiento de agradecimientos.',
  'invitation',
  'pro',
  true
)
on conflict (code) do update set
  name        = excluded.name,
  description = excluded.description,
  category    = excluded.category,
  ui_group    = excluded.ui_group,
  is_active   = true;

insert into plan_features (plan_id, feature_id)
select p.id, f.id
from plans p
join features f on f.code = 'gift_registry'
where p.code in ('pro', 'premium', 'concierge')
on conflict (plan_id, feature_id) do nothing;

-- Asegurar que Clásica NO tenga la feature
delete from plan_features pf
using plans p, features f
where pf.plan_id = p.id
  and pf.feature_id = f.id
  and p.code = 'clasico'
  and f.code = 'gift_registry';


-- ─────────────────────────────────────────────────────────────────────────────
-- 2. TABLA REGISTRIES — Una mesa de regalos por evento
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists registries (
  id              uuid primary key default gen_random_uuid(),
  event_id        text references events(id) on delete cascade not null unique,
  is_visible      boolean not null default false,
  welcome_message text check (welcome_message is null or char_length(welcome_message) <= 300),

  -- Dirección de envío (PRIVADA: jamás expuesta en carga pública)
  ship_to_name    text,
  ship_street     text,
  ship_colonia    text,
  ship_zip        text,
  ship_city       text,
  ship_state      text,
  ship_references text,

  created_at      timestamp with time zone not null default timezone('utc', now()),
  updated_at      timestamp with time zone not null default timezone('utc', now())
);

create index if not exists idx_registries_event_id on registries (event_id);


-- ─────────────────────────────────────────────────────────────────────────────
-- 3. TABLA REGISTRY_GIFTS — Productos / regalos de la mesa
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists registry_gifts (
  id          uuid primary key default gen_random_uuid(),
  registry_id uuid references registries(id) on delete cascade not null,
  title       text not null,
  store_name  text,
  store_url   text,
  image_url   text,
  price_mxn   numeric(12,2) check (price_mxn is null or price_mxn >= 0),
  quantity    integer not null default 1 check (quantity >= 1),
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamp with time zone not null default timezone('utc', now()),
  updated_at  timestamp with time zone not null default timezone('utc', now())
);

create index if not exists idx_registry_gifts_registry_id on registry_gifts (registry_id, sort_order, created_at);


-- ─────────────────────────────────────────────────────────────────────────────
-- 4. TABLA REGISTRY_RESERVATIONS — Apartados y compras de invitados
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists registry_reservations (
  id                uuid primary key default gen_random_uuid(),
  gift_id           uuid references registry_gifts(id) on delete cascade not null,
  guest_id          uuid references guests(id) on delete set null,
  guest_name        text not null,
  guest_contact     text,
  status            text not null default 'reserved' check (status in ('reserved', 'purchased')),
  reservation_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  thanked           boolean not null default false,
  thanked_at        timestamp with time zone,
  created_at        timestamp with time zone not null default timezone('utc', now())
);

create index if not exists idx_registry_reservations_gift_id on registry_reservations (gift_id);
create index if not exists idx_registry_reservations_token on registry_reservations (reservation_token);


-- ─────────────────────────────────────────────────────────────────────────────
-- 5. TRIGGER updated_at
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function registry_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists trg_registries_updated_at on registries;
create trigger trg_registries_updated_at
  before update on registries
  for each row execute function registry_touch_updated_at();

drop trigger if exists trg_registry_gifts_updated_at on registry_gifts;
create trigger trg_registry_gifts_updated_at
  before update on registry_gifts
  for each row execute function registry_touch_updated_at();


-- ─────────────────────────────────────────────────────────────────────────────
-- 6. RLS — Solo el dueño autenticado accede directo; anon solo vía RPCs
-- ─────────────────────────────────────────────────────────────────────────────
alter table registries enable row level security;
alter table registry_gifts enable row level security;
alter table registry_reservations enable row level security;

drop policy if exists "Owners crud registries" on registries;
create policy "Owners crud registries"
  on registries for all
  to authenticated
  using (
    exists (
      select 1 from events e
      where e.id = registries.event_id
        and e.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from events e
      where e.id = registries.event_id
        and e.user_id = auth.uid()
    )
  );

drop policy if exists "Owners crud registry_gifts" on registry_gifts;
create policy "Owners crud registry_gifts"
  on registry_gifts for all
  to authenticated
  using (
    exists (
      select 1 from registries r
      join events e on e.id = r.event_id
      where r.id = registry_gifts.registry_id
        and e.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from registries r
      join events e on e.id = r.event_id
      where r.id = registry_gifts.registry_id
        and e.user_id = auth.uid()
    )
  );

drop policy if exists "Owners crud registry_reservations" on registry_reservations;
create policy "Owners crud registry_reservations"
  on registry_reservations for all
  to authenticated
  using (
    exists (
      select 1 from registry_gifts g
      join registries r on r.id = g.registry_id
      join events e on e.id = r.event_id
      where g.id = registry_reservations.gift_id
        and e.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from registry_gifts g
      join registries r on r.id = g.registry_id
      join events e on e.id = r.event_id
      where g.id = registry_reservations.gift_id
        and e.user_id = auth.uid()
    )
  );


-- ─────────────────────────────────────────────────────────────────────────────
-- 7. HELPER INTERNO: event_has_feature(p_event_id, p_feature_code)
--    Resuelve el plan del evento y valida en plan_features (sin hardcode).
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function event_has_feature(p_event_id text, p_feature_code text)
returns boolean
language plpgsql
security definer
stable
set search_path = invitto, public
as $$
declare
  v_plan_id   uuid;
  v_raw_plan  text;
  v_norm_plan text;
  v_enabled   boolean := false;
begin
  -- 1. Suscripción activa del evento
  select es.plan_id
  into   v_plan_id
  from   event_subscriptions es
  where  es.event_id::text = p_event_id
    and  es.status = 'active'
  limit 1;

  -- 2. Plan en events.theme_config->>'plan' / 'plan_tier' (invitto.events no tiene columna `plan`)
  if v_plan_id is null then
    select coalesce(
      nullif(trim(e.theme_config->>'plan'), ''),
      nullif(trim(e.theme_config->>'plan_tier'), '')
    )
    into v_raw_plan
    from events e
    where e.id = p_event_id
    limit 1;

    if v_raw_plan is not null then
      v_norm_plan := case lower(v_raw_plan)
        when 'classic'       then 'clasico'
        when 'clasica'       then 'clasico'
        when 'clásica'       then 'clasico'
        when 'personalizado' then 'pro'
        when 'personalized'  then 'pro'
        else lower(v_raw_plan)
      end;

      select id into v_plan_id from plans where code = v_norm_plan limit 1;
    end if;
  end if;

  -- 3. Plan del perfil del dueño (mismo orden que get_event_feature_access)
  if v_plan_id is null then
    select pl.id
    into   v_plan_id
    from   events e
    join   profiles pr on pr.id = e.user_id
    join   plans pl on pl.code = case lower(coalesce(pr.plan_tier, 'clasico'))
      when 'classic'       then 'clasico'
      when 'clasica'       then 'clasico'
      when 'clásica'       then 'clasico'
      when 'personalizado' then 'pro'
      when 'personalized'  then 'pro'
      else lower(coalesce(pr.plan_tier, 'clasico'))
    end
    where  e.id = p_event_id
    limit 1;
  end if;

  -- 4. Fallback a plan clásico (restrictivo por defecto)
  if v_plan_id is null then
    select id into v_plan_id from plans where code = 'clasico' limit 1;
  end if;

  if v_plan_id is null then
    return false;
  end if;

  select exists (
    select 1
    from plan_features pf
    join features f on f.id = pf.feature_id
    where pf.plan_id = v_plan_id
      and f.code = p_feature_code
      and f.is_active = true
  )
  into v_enabled;

  return coalesce(v_enabled, false);
end;
$$;


-- ─────────────────────────────────────────────────────────────────────────────
-- 8. RPC PÚBLICO: get_public_registry(p_slug)
--    Resolución EXACTA por slug.
--    Retorna null si el slug no existe, el plan no incluye gift_registry,
--    o la mesa no está visible (is_visible = false).
--    JAMÁS expone dirección de envío ni datos privados de invitados.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function get_public_registry(p_slug text)
returns jsonb
language plpgsql
security definer
stable
set search_path = invitto, public
as $$
declare
  v_clean_slug text;
  v_event      events%rowtype;
  v_registry   registries%rowtype;
  v_has_addr   boolean;
  v_gifts      jsonb;
begin
  v_clean_slug := trim(coalesce(p_slug, ''));
  if v_clean_slug = '' then
    return null;
  end if;

  -- Resolución EXACTA por slug (nunca fuzzy ni fallback a otro evento)
  select *
  into   v_event
  from   events
  where  slug = v_clean_slug
    and  (is_published = true or user_id = auth.uid())
  limit 1;

  if v_event.id is null then
    return null;
  end if;

  -- Gating por plan (solo Pro en adelante según tabla plan_features)
  if not event_has_feature(v_event.id, 'gift_registry') then
    return null;
  end if;

  select *
  into   v_registry
  from   registries
  where  event_id = v_event.id
    and  is_visible = true
  limit 1;

  if v_registry.id is null then
    return null;
  end if;

  v_has_addr := (
    nullif(trim(coalesce(v_registry.ship_street, '')), '') is not null
    or nullif(trim(coalesce(v_registry.ship_city, '')), '') is not null
  );

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id',              g.id,
        'title',           g.title,
        'store_name',      g.store_name,
        'store_url',       g.store_url,
        'image_url',       g.image_url,
        'price_mxn',       g.price_mxn,
        'quantity',        g.quantity,
        'sort_order',      g.sort_order,
        'reserved_count',  coalesce(rc.cnt, 0),
        'purchased_count', coalesce(rc.purchased_cnt, 0),
        'available_count', greatest(g.quantity - coalesce(rc.cnt, 0), 0),
        'is_available',    (coalesce(rc.cnt, 0) < g.quantity)
      )
      order by g.sort_order asc, g.created_at asc
    ),
    '[]'::jsonb
  )
  into v_gifts
  from registry_gifts g
  left join lateral (
    select
      count(*)::int as cnt,
      count(*) filter (where rr.status = 'purchased')::int as purchased_cnt
    from registry_reservations rr
    where rr.gift_id = g.id
  ) rc on true
  where g.registry_id = v_registry.id
    and g.is_active = true;

  return jsonb_build_object(
    'registry', jsonb_build_object(
      'id',                   v_registry.id,
      'event_id',             v_registry.event_id,
      'is_visible',           v_registry.is_visible,
      'welcome_message',      v_registry.welcome_message,
      'has_shipping_address', v_has_addr
    ),
    'gifts', v_gifts
  );
end;
$$;

grant execute on function get_public_registry(text) to anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 9. RPC PÚBLICO: reserve_gift(...)
--    Aparta o marca comprado un regalo de forma atómica (FOR UPDATE) para
--    evitar regalos duplicados. Devuelve éxito REAL solo si se persistió.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function reserve_gift(
  p_gift_id       uuid,
  p_guest_name    text,
  p_status        text default 'reserved',
  p_guest_contact text default null,
  p_guest_token   uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = invitto, public
as $$
declare
  v_clean_name    text;
  v_clean_contact text;
  v_gift          registry_gifts%rowtype;
  v_registry      registries%rowtype;
  v_event         events%rowtype;
  v_reserved_cnt  integer;
  v_guest_id      uuid;
  v_reservation   registry_reservations%rowtype;
  v_has_addr      boolean;
begin
  v_clean_name    := trim(coalesce(p_guest_name, ''));
  v_clean_contact := nullif(trim(coalesce(p_guest_contact, '')), '');

  if v_clean_name = '' then
    raise exception 'guest_name_required';
  end if;

  if char_length(v_clean_name) > 120 then
    raise exception 'guest_name_too_long';
  end if;

  if p_status not in ('reserved', 'purchased') then
    raise exception 'invalid_status';
  end if;

  -- Lock de la fila del regalo para evitar apartados duplicados concurrentes
  select *
  into   v_gift
  from   registry_gifts
  where  id = p_gift_id
    and  is_active = true
  for update;

  if v_gift.id is null then
    raise exception 'gift_not_found';
  end if;

  select *
  into   v_registry
  from   registries
  where  id = v_gift.registry_id
    and  is_visible = true
  limit 1;

  if v_registry.id is null then
    raise exception 'registry_not_available';
  end if;

  select *
  into   v_event
  from   events
  where  id = v_registry.event_id
    and  (is_published = true or user_id = auth.uid())
  limit 1;

  if v_event.id is null then
    raise exception 'event_not_available';
  end if;

  if not event_has_feature(v_event.id, 'gift_registry') then
    raise exception 'feature_not_enabled';
  end if;

  -- Verificar disponibilidad (anti-duplicados)
  select count(*)::int
  into   v_reserved_cnt
  from   registry_reservations
  where  gift_id = v_gift.id;

  if v_reserved_cnt >= v_gift.quantity then
    raise exception 'gift_already_reserved';
  end if;

  -- Si el invitado llegó con token, cruzar opcionalmente con la tabla guests
  if p_guest_token is not null then
    select g.id
    into   v_guest_id
    from   guests g
    where  g.event_id::text = v_event.id
      and  (g.guest_token = p_guest_token or g.id = p_guest_token)
    limit 1;
  end if;

  insert into registry_reservations (
    gift_id,
    guest_id,
    guest_name,
    guest_contact,
    status
  )
  values (
    v_gift.id,
    v_guest_id,
    v_clean_name,
    v_clean_contact,
    p_status
  )
  returning * into v_reservation;

  if v_reservation.id is null then
    raise exception 'reservation_failed';
  end if;

  v_has_addr := (
    nullif(trim(coalesce(v_registry.ship_street, '')), '') is not null
    or nullif(trim(coalesce(v_registry.ship_city, '')), '') is not null
  );

  return jsonb_build_object(
    'success',              true,
    'reservation_id',       v_reservation.id,
    'reservation_token',    v_reservation.reservation_token,
    'gift_id',              v_reservation.gift_id,
    'guest_name',           v_reservation.guest_name,
    'status',               v_reservation.status,
    'has_shipping_address', v_has_addr
  );
end;
$$;

grant execute on function reserve_gift(uuid, text, text, text, uuid) to anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 10. RPC PÚBLICO: get_shipping_address(p_gift_id, p_reservation_token)
--     Devuelve la dirección de envío SOLO a quien presenta un token de
--     reservación válido para ese regalo.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function get_shipping_address(
  p_gift_id           uuid,
  p_reservation_token text
)
returns jsonb
language plpgsql
security definer
stable
set search_path = invitto, public
as $$
declare
  v_clean_token text;
  v_registry    registries%rowtype;
begin
  v_clean_token := trim(coalesce(p_reservation_token, ''));
  if p_gift_id is null or v_clean_token = '' then
    return null;
  end if;

  select r.*
  into   v_registry
  from   registry_reservations rr
  join   registry_gifts g on g.id = rr.gift_id
  join   registries r     on r.id = g.registry_id
  where  rr.gift_id = p_gift_id
    and  rr.reservation_token = v_clean_token
  limit 1;

  if v_registry.id is null then
    return null;
  end if;

  return jsonb_build_object(
    'ship_to_name',    v_registry.ship_to_name,
    'ship_street',     v_registry.ship_street,
    'ship_colonia',    v_registry.ship_colonia,
    'ship_zip',        v_registry.ship_zip,
    'ship_city',       v_registry.ship_city,
    'ship_state',      v_registry.ship_state,
    'ship_references', v_registry.ship_references
  );
end;
$$;

grant execute on function get_shipping_address(uuid, text) to anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────────
-- 11. RPC PRIVADO: mark_thanked(p_reservation_id, p_thanked)
--     Solo el dueño del evento puede marcar/desmarcar como agradecido.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function mark_thanked(
  p_reservation_id uuid,
  p_thanked        boolean
)
returns jsonb
language plpgsql
security definer
set search_path = invitto, public
as $$
declare
  v_updated registry_reservations%rowtype;
begin
  if auth.uid() is null then
    raise exception 'unauthorized';
  end if;

  update registry_reservations rr
  set
    thanked    = p_thanked,
    thanked_at = case when p_thanked then timezone('utc', now()) else null end
  from registry_gifts g
  join registries r on r.id = g.registry_id
  join events e     on e.id = r.event_id
  where rr.id = p_reservation_id
    and g.id  = rr.gift_id
    and e.user_id = auth.uid()
  returning rr.* into v_updated;

  if v_updated.id is null then
    raise exception 'reservation_not_found_or_forbidden';
  end if;

  return jsonb_build_object(
    'id',         v_updated.id,
    'thanked',    v_updated.thanked,
    'thanked_at', v_updated.thanked_at
  );
end;
$$;

grant execute on function mark_thanked(uuid, boolean) to authenticated;
