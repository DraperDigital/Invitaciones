-- =============================================================================
-- INVITTO — Planes cobrados en dólares en Vendora (invitto.com.mx/us)
-- Ejecutar en el SQL Editor del self-hosted (supabase.drapersystems.online)
-- ANTES de desplegar vendora-checkout, vendora-activacion y usar-plan-pagado.
-- Tabla nueva; no toca ninguna tabla existente.
-- =============================================================================

SET search_path = invitto, public;

CREATE TABLE IF NOT EXISTS planes_vendora (
  token         text PRIMARY KEY,                  -- referencia que viaja a Vendora y regresa en el aviso
  user_id       uuid NOT NULL REFERENCES auth.users(id), -- cuenta de Invitto que inició el pago
  email_cuenta  text,
  plan_code     text NOT NULL CHECK (plan_code IN ('clasico','pro','premium','concierge')),
  event_id      uuid,                              -- invitación, si pagó al publicar
  estado        text NOT NULL DEFAULT 'esperando_pago'
                CHECK (estado IN ('esperando_pago','pagado','usado','reembolsado')),
  venta_id      text UNIQUE,                       -- id de la venta en Vendora
  monto         numeric,
  moneda        text,
  email_compra  text,                              -- el que puso en el checkout de Vendora
  created_at    timestamptz NOT NULL DEFAULT now(),
  pagado_at     timestamptz,
  usado_at      timestamptz,
  usado_en_event uuid                              -- invitación donde se aplicó
);

CREATE INDEX IF NOT EXISTS planes_vendora_user_idx ON planes_vendora (user_id, estado);

-- Solo las funciones (service_role) la leen y escriben. Sin políticas: la app no la ve.
ALTER TABLE planes_vendora ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON planes_vendora FROM anon, authenticated;
GRANT ALL ON planes_vendora TO service_role;

-- Verificación
SELECT count(*) AS filas FROM planes_vendora;
