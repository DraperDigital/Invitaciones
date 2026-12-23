// vendora-activacion
// Vendora la llama después de cobrar un plan de Invitto en dólares (checkouts 23-26).
// El aviso trae ref_invitto, la referencia que Invitto le pasó al checkout, y con
// ella se sabe qué cuenta (y qué invitación, si la hay) pagó.
// - Si la venta trae invitación: activa el plan ahí y la publica, igual que México.
// - Si no: el plan queda pagado en esa cuenta y se aplica cuando publique
//   (página /pagar-us y función usar-plan-pagado), sin volver a cobrar.
// No toca el cobro en pesos ni el checkout de México.
//
// Seguridad: solo acepta avisos firmados con VENDORA_WEBHOOK_SECRET
// (HMAC-SHA256 hex del cuerpo, header x-vendora-firma). Repetir un aviso es seguro.
//
// Variables de entorno:
//   VENDORA_WEBHOOK_SECRET   (obligatoria) secreto compartido con Vendora
//   VENDORA_PRODUCTOS        (opcional) "72:clasico,73:pro,74:premium,75:concierge"

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { PLAN_CODES, serviceClient, json, invitacionLibre, activarPlanEnInvitacion } from '../_shared/planesVendora.ts'

const supabase = serviceClient()
const SECRET = Deno.env.get('VENDORA_WEBHOOK_SECRET') || ''

function productMap(): Record<string, string> {
  const raw = Deno.env.get('VENDORA_PRODUCTOS') || '72:clasico,73:pro,74:premium,75:concierge'
  const map: Record<string, string> = {}
  for (const pair of raw.split(',')) {
    const [id, plan] = pair.split(':').map((s) => s.trim().toLowerCase())
    if (id && PLAN_CODES.includes(plan)) map[id] = plan
  }
  return map
}

async function hmacHex(message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message))
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

const corto = (v: unknown, n = 120) => (typeof v === 'string' ? v.trim().slice(0, n) : null)

serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  if (!SECRET) {
    console.error('vendora-activacion: falta VENDORA_WEBHOOK_SECRET')
    return json({ error: 'Not configured' }, 500)
  }

  const raw = await req.text()
  const firma = (req.headers.get('x-vendora-firma') || '').trim().toLowerCase()
  if (!firma || !sameText(firma, await hmacHex(raw))) return json({ error: 'Firma inválida' }, 401)

  let body: any
  try { body = JSON.parse(raw) } catch { return json({ error: 'JSON inválido' }, 400) }

  const evento = String(body.evento || 'venta_pagada')
  const ventaId = String(body.venta_id ?? '').trim()
  const token = String(body.ref_invitto ?? '').trim()
  const planPagado = productMap()[String(body.producto_id ?? '').trim()]
  if (!ventaId) return json({ error: 'Falta venta_id' }, 400)
  if (!planPagado) return json({ error: 'Producto que no es un plan de Invitto en dólares' }, 400)
  if (!token) {
    // Venta sin referencia (alguien entró directo al checkout de Vendora): se activa a mano
    console.error(`vendora-activacion: venta ${ventaId} sin ref_invitto`)
    return json({ ok: false, motivo: 'sin_referencia' }, 422)
  }

  const { data: row, error: findErr } = await supabase
    .from('planes_vendora').select('*').eq('token', token).maybeSingle()
  if (findErr) return json({ error: 'DB error' }, 500)
  if (!row) {
    console.error(`vendora-activacion: venta ${ventaId}, referencia desconocida`)
    return json({ ok: false, motivo: 'referencia_desconocida' }, 404)
  }

  if (evento === 'reembolso') {
    const yaUsado = row.estado === 'usado'
    await supabase.from('planes_vendora').update({ estado: 'reembolsado' }).eq('token', token)
    console.log(`vendora-activacion: reembolso venta ${ventaId}, ya usado=${yaUsado}`)
    // Si ya se usó, el plan sigue activo en la invitación: eso lo decide Carlos a mano
    return json({ ok: true, ya_usado: yaUsado, usado_en_event: row.usado_en_event ?? null })
  }
  if (evento !== 'venta_pagada') return json({ error: `Evento desconocido: ${evento}` }, 400)

  // Aviso repetido: ya se procesó esta venta
  if (row.venta_id === ventaId && (row.estado === 'pagado' || row.estado === 'usado')) {
    return json({ ok: true, repetido: true, estado: row.estado })
  }
  if (row.estado !== 'esperando_pago') {
    console.error(`vendora-activacion: referencia ${token.slice(0, 6)}… ya estaba ${row.estado}`)
    return json({ ok: false, motivo: `referencia_${row.estado}` }, 409)
  }

  // Lo que manda es lo que se cobró: si cambió de plan en Vendora, vale el producto pagado
  const { error: payErr } = await supabase.from('planes_vendora').update({
    estado: 'pagado',
    plan_code: planPagado,
    venta_id: ventaId,
    monto: typeof body.monto === 'number' ? body.monto : null,
    moneda: corto(body.moneda, 8),
    email_compra: corto(body.email)?.toLowerCase() ?? null,
    pagado_at: new Date().toISOString(),
  }).eq('token', token).eq('estado', 'esperando_pago')
  if (payErr) return json({ error: 'DB error' }, 500)

  // Pagó al publicar una invitación: se activa ahí mismo
  if (row.event_id) {
    const libre = await invitacionLibre(supabase, row.event_id, row.user_id)
    if (libre.ok) {
      try {
        await activarPlanEnInvitacion(supabase, row.event_id, planPagado)
        await supabase.from('planes_vendora').update({
          estado: 'usado', usado_at: new Date().toISOString(), usado_en_event: row.event_id,
        }).eq('token', token)
        console.log(`vendora-activacion: venta ${ventaId} -> plan ${planPagado} activo en su invitación`)
        return json({ ok: true, estado: 'usado' })
      } catch (e: any) {
        // El pago ya quedó guardado como plan pagado: puede usarlo desde /pagar-us
        console.error('vendora-activacion: no se pudo activar en la invitación', e?.message || e)
      }
    }
  }

  console.log(`vendora-activacion: venta ${ventaId} -> plan ${planPagado} pagado en la cuenta`)
  return json({ ok: true, estado: 'pagado' })
})
