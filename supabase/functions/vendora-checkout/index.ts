// vendora-checkout
// La llama la página /pagar-us de Invitto con la sesión de la persona.
// - Si la cuenta ya tiene un plan en dólares pagado y sin usar: lo dice (no cobra de nuevo).
// - Si no: crea una referencia ligada a esa cuenta (y a la invitación, si viene) y
//   regresa la URL del checkout de Vendora con ?ref_invitto=<referencia>.
// - Con consultar: true, solo regresa cómo va el último pago de la cuenta.
// La referencia es aleatoria y vive en invitto.planes_vendora: Vendora solo la
// guarda y la regresa en su aviso firmado. Nadie puede inventar una válida.
//
// Variables de entorno (opcionales):
//   VENDORA_CHECKOUTS  "clasico:https://...,pro:https://...,premium:https://...,concierge:https://..."

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { PLAN_CODES, serviceClient, usuarioDe, invitacionLibre, json, corsHeaders } from '../_shared/planesVendora.ts'

const supabase = serviceClient()

const DEFAULT_CHECKOUTS: Record<string, string> = {
  clasico: 'https://vendora.drapersystems.online/t/invitto/checkout/invitto-clasica-ee-uu',
  pro: 'https://vendora.drapersystems.online/t/invitto/checkout/invitto-pro-ee-uu',
  premium: 'https://vendora.drapersystems.online/t/invitto/checkout/invitto-premium-ee-uu',
  concierge: 'https://vendora.drapersystems.online/t/invitto/checkout/invitto-concierge-ee-uu',
}

function checkouts(): Record<string, string> {
  const raw = Deno.env.get('VENDORA_CHECKOUTS')
  if (!raw) return DEFAULT_CHECKOUTS
  const out: Record<string, string> = { ...DEFAULT_CHECKOUTS }
  for (const pair of raw.split(',')) {
    const i = pair.indexOf(':')
    const plan = pair.slice(0, i).trim()
    const url = pair.slice(i + 1).trim()
    if (PLAN_CODES.includes(plan) && url.startsWith('https://')) out[plan] = url
  }
  return out
}

function tokenNuevo(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('')
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const user = await usuarioDe(req, supabase)
    if (!user) return json({ error: 'Inicia sesión para continuar.' }, 401, true)

    const body = await req.json().catch(() => ({}))
    const plan = String(body.plan || '').toLowerCase()
    const eventId = body.eventId ? String(body.eventId) : null

    // Plan pagado y sin usar en esta cuenta (el más viejo primero)
    const { data: credito } = await supabase
      .from('planes_vendora')
      .select('token, plan_code, created_at')
      .eq('user_id', user.id)
      .eq('estado', 'pagado')
      .order('pagado_at', { ascending: true })
      .limit(1)
      .maybeSingle()

    if (body.consultar) {
      const { data: ultimo } = await supabase
        .from('planes_vendora')
        .select('estado, plan_code, event_id, usado_en_event, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      return json({ credito: credito ? { plan: credito.plan_code } : null, ultimo: ultimo ?? null, email: user.email }, 200, true)
    }

    if (credito) {
      return json({ credito: { plan: credito.plan_code }, email: user.email }, 200, true)
    }

    if (!PLAN_CODES.includes(plan)) return json({ error: 'Plan no válido.' }, 400, true)

    if (eventId) {
      const libre = await invitacionLibre(supabase, eventId, user.id)
      if (!libre.ok) return json({ error: libre.motivo }, 400, true)
    }

    const token = tokenNuevo()
    const { error } = await supabase.from('planes_vendora').insert({
      token,
      user_id: user.id,
      email_cuenta: user.email ?? null,
      plan_code: plan,
      event_id: eventId,
    })
    if (error) throw error

    const url = new URL(checkouts()[plan])
    url.searchParams.set('ref_invitto', token)
    if (user.email) url.searchParams.set('email', user.email)
    return json({ url: url.toString(), email: user.email }, 200, true)
  } catch (err: any) {
    console.error('vendora-checkout:', err?.message || err)
    return json({ error: 'No pudimos preparar tu pago. Intenta de nuevo.' }, 400, true)
  }
})
