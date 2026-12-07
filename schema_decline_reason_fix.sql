-- =============================================================================
-- INVITTO — Fix persistencia de motivo justificatorio al declinar RSVP
-- Ejecutar en Supabase SQL Editor (schema invitto).
-- 100% ADITIVO e IDEMPOTENTE.
--
-- Corrige:
--   1. submit_rsvp_by_token ahora guarda también guests.decline_reason (vía
--      SECURITY DEFINER, sin depender de UPDATE directo bloqueado por RLS).
--   2. register_rsvp_by_name acepta p_message (opcional, default null), lo
--      guarda en rsvps.message (también en ON CONFLICT) y persiste
--      guests.decline_reason cuando el invitado declina.
--   3. Backfill de guests.decline_reason para invitados que ya habían declinado
--      y cuyo mensaje quedó guardado en rsvps.message.
-- =============================================================================

set search_path = invitto, public;

-- 1. Asegurar columna decline_reason en guests
alter table guests add column if not exists decline_reason text;
comment on column guests.decline_reason is 'Motivo opcional de por qué el invitado no podrá asistir';

-- 2. Actualizar submit_rsvp_by_token para persistir también guests.decline_reason
create or replace function submit_rsvp_by_token(
  p_token      uuid,
  p_slug       text,
  p_status     text,
  p_plus_ones  integer default 0,
  p_dietary    text    default null,
  p_message    text    default null
)
returns json
language plpgsql
security definer
set search_path = invitto, public
as $$
declare
  v_guest          guests%rowtype;
  v_decline_reason text;
begin
  if p_status not in ('yes', 'no', 'maybe') then
    raise exception 'invalid_status';
  end if;

  select g.* into v_guest
  from guests g
  join events e on e.id = g.event_id
  where (g.guest_token = p_token or g.id = p_token)
    and e.slug        = p_slug
    and e.is_published = true;

  if v_guest.id is null then
    raise exception 'invalid_token';
  end if;

  if p_plus_ones < 0 or p_plus_ones > coalesce(v_guest.max_plus_ones, 0) then
    raise exception 'invalid_plus_ones';
  end if;

  if p_status = 'no' then
    v_decline_reason := nullif(trim(regexp_replace(coalesce(p_message, ''), '^\[Declinó\]\s*', '')), '');
    if v_decline_reason = 'Declinó asistencia' then
      v_decline_reason := null;
    end if;
  else
    v_decline_reason := null;
  end if;

  insert into rsvps (event_id, guest_id, status, plus_ones_confirmed, dietary_restrictions, message)
  values (v_guest.event_id, v_guest.id, p_status, p_plus_ones, p_dietary, p_message)
  on conflict (guest_id) do update set
    status               = excluded.status,
    plus_ones_confirmed  = excluded.plus_ones_confirmed,
    dietary_restrictions = excluded.dietary_restrictions,
    message              = excluded.message;

  update guests
  set
    status = case p_status
      when 'yes' then 'confirmed'
      when 'no'  then 'declined'
      else 'pending'
    end,
    decline_reason = v_decline_reason
  where id = v_guest.id;

  return json_build_object('success', true, 'guest_id', v_guest.id);
end;
$$;

-- 3. Reemplazar register_rsvp_by_name para aceptar p_message y persistir guests.decline_reason
--    (se elimina la sobrecarga anterior de 4 parámetros para evitar ambigüedad)
drop function if exists register_rsvp_by_name(text, text, text, integer);

create or replace function register_rsvp_by_name(
  p_slug      text,
  p_name      text,
  p_status    text,
  p_plus_ones integer default 0,
  p_message   text    default null
)
returns json
language plpgsql
security definer
set search_path = invitto, public
as $$
declare
  v_event          events%rowtype;
  v_guest_id       uuid;
  v_message        text;
  v_decline_reason text;
begin
  if p_status not in ('yes', 'no', 'maybe') then
    raise exception 'invalid_status';
  end if;

  if trim(p_name) = '' then
    raise exception 'invalid_name';
  end if;

  select * into v_event
  from events
  where slug = p_slug and is_published = true;

  if v_event.id is null then
    raise exception 'event_not_found';
  end if;

  v_message := coalesce(
    nullif(trim(p_message), ''),
    case when p_status = 'no' then 'Declinó asistencia' else 'Registro Directo' end
  );

  if p_status = 'no' then
    v_decline_reason := nullif(trim(regexp_replace(coalesce(p_message, ''), '^\[Declinó\]\s*', '')), '');
    if v_decline_reason = 'Declinó asistencia' then
      v_decline_reason := null;
    end if;
  else
    v_decline_reason := null;
  end if;

  -- Buscar invitado existente por nombre (case-insensitive)
  select id into v_guest_id
  from guests
  where event_id = v_event.id
    and lower(name) = lower(trim(p_name))
  limit 1;

  -- Si no existe, crear registro general
  if v_guest_id is null then
    insert into guests (event_id, name, group_name, status, max_plus_ones, decline_reason)
    values (v_event.id, trim(p_name), 'Registro General', 'pending', p_plus_ones, v_decline_reason)
    returning id into v_guest_id;
  end if;

  insert into rsvps (event_id, guest_id, status, plus_ones_confirmed, message)
  values (v_event.id, v_guest_id, p_status, p_plus_ones, v_message)
  on conflict (guest_id) do update set
    status              = excluded.status,
    plus_ones_confirmed = excluded.plus_ones_confirmed,
    message             = excluded.message;

  update guests
  set
    status = case p_status
      when 'yes' then 'confirmed'
      when 'no'  then 'declined'
      else 'pending'
    end,
    decline_reason = v_decline_reason
  where id = v_guest_id;

  return json_build_object('success', true, 'guest_id', v_guest_id);
end;
$$;

-- 4. Permisos de ejecución para invitados públicos y usuarios autenticados
grant execute on function submit_rsvp_by_token(uuid, text, text, integer, text, text) to anon, authenticated;
grant execute on function register_rsvp_by_name(text, text, text, integer, text)      to anon, authenticated;

-- 5. Backfill: recuperar en guests.decline_reason los motivos que ya existían en rsvps.message
update guests g
set decline_reason = nullif(trim(regexp_replace(r.message, '^\[Declinó\]\s*', '')), '')
from rsvps r
where r.guest_id = g.id
  and (r.status = 'no' or g.status = 'declined')
  and (g.decline_reason is null or trim(g.decline_reason) = '')
  and r.message is not null
  and trim(r.message) <> ''
  and trim(r.message) not in ('Declinó asistencia', 'Registro Directo');
