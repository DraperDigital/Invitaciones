// Piezas compartidas por vendora-checkout, vendora-activacion y usar-plan-pagado.
// Planes de Invitto cobrados en dólares en Vendora (invitto.com.mx/us).
// La activación copia exactamente lo que hace stripe-webhook en México.

import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

export const PLAN_CODES = ['clasico', 'pro', 'premium', 'concierge']

export function serviceClient(): SupabaseClient {
  return createClient(
    Deno.env.get('SUPABASE_URL') || '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '',
    { db: { schema: Deno.env.get('SUPABASE_DB_SCHEMA') || 'invitto' } },
  )
}

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

export function json(body: unknown, status = 200, cors = false) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...(cors ? corsHeaders : {}) },
  })
}

/** Usuario de Invitto que hace la llamada (token de sesión de la app). */
export async function usuarioDe(req: Request, supabase: SupabaseClient) {
  const auth = req.headers.get('Authorization') || ''
  const token = auth.replace('Bearer ', '')
  if (!token) return null
  const { data: { user } } = await supabase.auth.getUser(token)
  return user ?? null
}

/** Revisa que la invitación sea de esa cuenta y que aún no tenga plan pagado. */
export async function invitacionLibre(supabase: SupabaseClient, eventId: string, userId: string) {
  const { data: ev } = await supabase
    .from('events')
    .select('id, user_id, is_published')
    .eq('id', eventId)
    .maybeSingle()
  if (!ev || ev.user_id !== userId) return { ok: false, motivo: 'La invitación no es de tu cuenta.' }
  const { data: sub } = await supabase
    .from('event_subscriptions')
    .select('id')
    .eq('event_id', eventId)
    .eq('status', 'active')
    .maybeSingle()
  if (sub) return { ok: false, motivo: 'Esta invitación ya tiene un plan activo.' }
  return { ok: true, motivo: '' }
}

/** Activa el plan en la invitación y la publica, igual que stripe-webhook en México. */
export async function activarPlanEnInvitacion(supabase: SupabaseClient, eventId: string, planCode: string) {
  const { data: plan, error: planErr } = await supabase
    .from('plans').select('id').eq('code', planCode).single()
  if (planErr || !plan) throw new Error(`Plan no encontrado: ${planCode}`)

  const { data: existing, error: findErr } = await supabase
    .from('event_subscriptions').select('id').eq('event_id', eventId).maybeSingle()
  if (findErr) throw findErr
  const { error: subErr } = existing
    ? await supabase.from('event_subscriptions').update({ plan_id: plan.id, status: 'active' }).eq('event_id', eventId)
    : await supabase.from('event_subscriptions').insert({ event_id: eventId, plan_id: plan.id, status: 'active' })
  if (subErr) throw subErr

  const { data: ev, error: evErr } = await supabase
    .from('events').select('user_id, theme_config').eq('id', eventId).single()
  if (evErr || !ev) throw new Error(`Invitación no encontrada: ${eventId}`)

  let tc: any = ev.theme_config || {}
  if (typeof tc === 'string') { try { tc = JSON.parse(tc) } catch { tc = {} } }
  const isPremium = planCode === 'premium' || planCode === 'concierge'
  const isPro = planCode === 'pro' || isPremium
  const { error: updErr } = await supabase
    .from('events')
    .update({ is_published: true, theme_config: { ...tc, plan_tier: planCode, isPremium, isPro } })
    .eq('id', eventId)
  if (updErr) throw updErr

  if (ev.user_id) {
    await supabase.from('profiles').update({ plan_tier: planCode }).eq('id', ev.user_id)
  }
}
