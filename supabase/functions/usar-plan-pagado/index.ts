// usar-plan-pagado
// La llama la página /pagar-us cuando la cuenta ya tiene un plan en dólares pagado
// en Vendora y quiere publicar una invitación con él. Activa el plan en esa
// invitación y la publica, igual que México, sin volver a cobrar.
// Solo usa planes pagados de la misma cuenta que hace la llamada.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { serviceClient, usuarioDe, invitacionLibre, activarPlanEnInvitacion, json, corsHeaders } from '../_shared/planesVendora.ts'

const supabase = serviceClient()

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const user = await usuarioDe(req, supabase)
    if (!user) return json({ error: 'Inicia sesión para continuar.' }, 401, true)

    const { eventId } = await req.json().catch(() => ({}))
    if (!eventId) return json({ error: 'Elige la invitación que quieres publicar.' }, 400, true)

    const libre = await invitacionLibre(supabase, String(eventId), user.id)
    if (!libre.ok) return json({ error: libre.motivo }, 400, true)

    const { data: credito } = await supabase
      .from('planes_vendora')
      .select('token, plan_code')
      .eq('user_id', user.id)
      .eq('estado', 'pagado')
      .order('pagado_at', { ascending: true })
      .limit(1)
      .maybeSingle()
    if (!credito) return json({ error: 'No encontramos un plan pagado en tu cuenta.' }, 404, true)

    // Se marca primero, para que el mismo pago no sirva dos veces
    const { data: tomado, error: lockErr } = await supabase
      .from('planes_vendora')
      .update({ estado: 'usado', usado_at: new Date().toISOString(), usado_en_event: eventId })
      .eq('token', credito.token)
      .eq('estado', 'pagado')
      .select('token')
    if (lockErr || !tomado?.length) return json({ error: 'Intenta de nuevo.' }, 409, true)

    try {
      await activarPlanEnInvitacion(supabase, String(eventId), credito.plan_code)
    } catch (e) {
      // Si falla, el plan regresa a disponible
      await supabase.from('planes_vendora')
        .update({ estado: 'pagado', usado_at: null, usado_en_event: null })
        .eq('token', credito.token)
      throw e
    }

    return json({ ok: true, plan: credito.plan_code }, 200, true)
  } catch (err: any) {
    console.error('usar-plan-pagado:', err?.message || err)
    return json({ error: 'No pudimos activar tu plan. Intenta de nuevo.' }, 400, true)
  }
})
