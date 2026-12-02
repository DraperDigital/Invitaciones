import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import Stripe from "npm:stripe@13.6.0"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
})

// Initialize Supabase Client with Service Role Key
const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const dbSchema = Deno.env.get('SUPABASE_DB_SCHEMA') || 'invitto';
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  db: { schema: dbSchema }
});

const META_PIXEL_ID = Deno.env.get('META_PIXEL_ID') || '2108628290018190';
const META_GRAPH_VERSION = 'v22.0';

async function sha256Hex(value: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function isProductionOrigin(origin?: string | null): boolean {
  if (!origin) return true; // Sesiones anteriores sin metadata source_origin
  try {
    const hostname = new URL(origin).hostname.toLowerCase();
    return hostname === 'invitto.com.mx' || hostname.endsWith('.invitto.com.mx');
  } catch {
    return false;
  }
}

serve(async (req) => {
  const signature = req.headers.get('stripe-signature')

  if (!signature) {
    return new Response('No signature', { status: 400 })
  }

  try {
    const body = await req.text()
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET') || ''
    
    let event;
    try {
      event = await stripe.webhooks.constructEventAsync(
        body, signature, webhookSecret, undefined, Stripe.createSubtleCryptoProvider()
      )
    } catch (err) {
      console.error(`Webhook signature verification failed: ${err.message}`)
      return new Response(`Webhook Error: ${err.message}`, { status: 400 })
    }

    const session = event.data.object as any
    const pagado =
      (event.type === 'checkout.session.completed' && session.payment_status === 'paid') ||
      event.type === 'checkout.session.async_payment_succeeded'
    if (pagado) {
      
      const eventId = session.metadata?.eventId
      const planId = session.metadata?.planId
      let eventOwnerUserId: string | undefined = undefined

      // EXTRA: Save the Date pagado → solo se marca en el evento (no cambia el plan)
      if (eventId && session.metadata?.addon === 'save_the_date') {
        const { data: stdEv, error: stdErr } = await supabase
          .from('events')
          .select('theme_config')
          .eq('id', eventId)
          .single();
        if (stdErr || !stdEv) {
          console.error(`Save the Date: no se encontró el evento ${eventId}`, stdErr);
        } else {
          let tc: any = stdEv.theme_config || {};
          if (typeof tc === 'string') { try { tc = JSON.parse(tc); } catch { tc = {}; } }
          const { error: stdUpdErr } = await supabase
            .from('events')
            .update({ theme_config: { ...tc, save_the_date_paid: true, save_the_date_paid_at: new Date().toISOString() } })
            .eq('id', eventId);
          if (stdUpdErr) console.error(`Save the Date: error al activar ${eventId}`, stdUpdErr);
          else console.log(`Save the Date activado para el evento ${eventId}`);
        }
      }
      
      if (eventId && planId) {
        // 1. Get the exact plan UUID from our plans table
        const { data: planData, error: planError } = await supabase
          .from('plans')
          .select('id')
          .eq('code', planId)
          .single();

        if (planError || !planData) {
          console.error(`Error finding plan UUID for code: ${planId}`, planError);
          return new Response('Plan not found in DB', { status: 400 });
        }

        // Check if subscription already exists to avoid ON CONFLICT database constraint issues
        const { data: existingSub, error: findSubError } = await supabase
          .from('event_subscriptions')
          .select('id')
          .eq('event_id', eventId)
          .maybeSingle();

        if (findSubError) {
          console.error(`Error finding subscription for event ${eventId}:`, findSubError);
          return new Response('DB Error checking subscription', { status: 500 });
        }

        let subError;
        if (existingSub) {
          const { error } = await supabase
            .from('event_subscriptions')
            .update({ 
              plan_id: planData.id,
              status: 'active'
            })
            .eq('event_id', eventId);
          subError = error;
        } else {
          const { error } = await supabase
            .from('event_subscriptions')
            .insert({ 
              event_id: eventId,
              plan_id: planData.id,
              status: 'active'
            });
          subError = error;
        }

        if (subError) {
          console.error(`Error updating subscription for event ${eventId}:`, subError);
          return new Response('DB Error updating subscription', { status: 500 });
        }

        // 3. Get the user ID and current theme_config to update profile tier and publish the event
        const { data: eventData, error: eventFetchError } = await supabase
          .from('events')
          .select('user_id, theme_config')
          .eq('id', eventId)
          .single();

        if (eventFetchError) {
          console.error(`Error fetching event data for ${eventId}:`, eventFetchError);
        } else {
          // Parse theme_config safely
          let themeConfig = eventData.theme_config || {};
          if (typeof themeConfig === 'string') {
            try {
              themeConfig = JSON.parse(themeConfig);
            } catch {
              themeConfig = {};
            }
          }

          // Add or update the plan_tier, isPremium, isPro in the theme_config JSON
          const isPrem = planId === 'premium' || planId === 'concierge';
          const isPr = planId === 'pro' || isPrem;
          const updatedThemeConfig = {
            ...themeConfig,
            plan_tier: planId,
            isPremium: isPrem,
            isPro: isPr
          };

          // Update events table (publish event and save updated theme_config)
          const { error: eventUpdateError } = await supabase
            .from('events')
            .update({
              is_published: true,
              theme_config: updatedThemeConfig
            })
            .eq('id', eventId);

          if (eventUpdateError) {
            console.error(`Error updating event ${eventId}:`, eventUpdateError);
          } else {
            console.log(`Successfully published event ${eventId} and updated theme_config`);
          }

          // Update user's profile plan tier
          if (eventData.user_id) {
            eventOwnerUserId = String(eventData.user_id);
            const { error: profileUpdateError } = await supabase
              .from('profiles')
              .update({ plan_tier: planId })
              .eq('id', eventData.user_id);

            if (profileUpdateError) {
              console.error(`Error updating profile for user ${eventData.user_id}:`, profileUpdateError);
            } else {
              console.log(`Successfully updated profile tier to ${planId} for user ${eventData.user_id}`);
            }
          }
        }

        // Incrementar uso del cupón si se aplicó en la orden pagada
        const usedCoupon = session.metadata?.coupon;
        if (usedCoupon && typeof usedCoupon === 'string' && usedCoupon.trim()) {
          try {
            const { error: incError } = await supabase.rpc('increment_coupon_use', {
              coupon_code: usedCoupon.trim().toUpperCase(),
            });
            if (incError) {
              console.error(`Error incrementing coupon use for ${usedCoupon}:`, incError);
            } else {
              console.log(`Successfully incremented coupon use for ${usedCoupon}`);
            }
          } catch (cErr) {
            console.error(`Exception incrementing coupon ${usedCoupon}:`, cErr);
          }
        }

        console.log(`Successfully upgraded event ${eventId} to plan ${planId}`);
      }

      // Meta Conversions API (CAPI) - Purchase event from server (deduplicated via purchase_<session.id>)
      try {
        const sourceOrigin = session.metadata?.source_origin;
        if (!isProductionOrigin(sourceOrigin)) {
          console.log(`Meta CAPI skipped for non-production origin: ${sourceOrigin}`);
        } else {
          const metaCapiToken =
            Deno.env.get('META_CAPI_TOKEN') ||
            Deno.env.get('META_CONVERSIONS_API_TOKEN') ||
            Deno.env.get('FB_CAPI_TOKEN');

          if (!metaCapiToken) {
            console.error(
              'Meta CAPI ERROR: META_CAPI_TOKEN no está configurado en las variables de entorno de stripe-webhook. El evento Purchase NO se envió a Meta.'
            );
          } else {
            const rawEmail = session.customer_details?.email || session.customer_email;
            const rawPhone = session.metadata?.telefono || session.customer_details?.phone;
            const rawName = session.metadata?.nombre || session.customer_details?.name;

            const userData: Record<string, unknown> = {
              // Meta CAPI requiere client_user_agent cuando action_source === 'website'
              client_user_agent:
                session.metadata?.client_ua ||
                'Mozilla/5.0 (compatible; InvittoCheckout/1.0; +https://invitto.com.mx)',
            };

            if (session.metadata?.client_ip) {
              userData.client_ip_address = session.metadata.client_ip;
            }
            if (rawEmail && typeof rawEmail === 'string' && rawEmail.trim()) {
              userData.em = [await sha256Hex(rawEmail.trim().toLowerCase())];
            }
            if (rawPhone && typeof rawPhone === 'string') {
              const digits = rawPhone.replace(/\D/g, '');
              if (digits.length >= 10) {
                const normalizedPhone = digits.length === 10 ? `52${digits}` : digits;
                userData.ph = [await sha256Hex(normalizedPhone)];
              }
            }
            if (rawName && typeof rawName === 'string' && rawName.trim()) {
              const firstName = rawName.trim().toLowerCase().split(/\s+/)[0];
              if (firstName) {
                userData.fn = [await sha256Hex(firstName)];
              }
            }
            if (eventOwnerUserId) {
              userData.external_id = [await sha256Hex(eventOwnerUserId)];
            }
            if (session.metadata?.fbp) {
              userData.fbp = session.metadata.fbp;
            }
            if (session.metadata?.fbc) {
              userData.fbc = session.metadata.fbc;
            }

            const itemCode = session.metadata?.planId || session.metadata?.addon || 'plan';
            const eventSourceUrl =
              session.metadata?.event_source_url || 'https://invitto.com.mx/checkout';
            const testEventCode = Deno.env.get('META_CAPI_TEST_EVENT_CODE');

            const capiPayload: Record<string, unknown> = {
              data: [
                {
                  event_name: 'Purchase',
                  event_time: Math.floor(Date.now() / 1000),
                  event_id: `purchase_${session.id}`,
                  action_source: 'website',
                  event_source_url: eventSourceUrl,
                  user_data: userData,
                  custom_data: {
                    value: (session.amount_total || 0) / 100,
                    currency: 'MXN',
                    content_ids: [itemCode],
                    content_type: 'product',
                    num_items: 1,
                    content_name: itemCode,
                    order_id: session.id,
                  },
                },
              ],
            };

            if (testEventCode && testEventCode.trim()) {
              capiPayload.test_event_code = testEventCode.trim();
            }

            const metaRes = await fetch(
              `https://graph.facebook.com/${META_GRAPH_VERSION}/${META_PIXEL_ID}/events?access_token=${encodeURIComponent(metaCapiToken.trim())}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(capiPayload),
              }
            );

            const metaJson = await metaRes.json();
            if (!metaRes.ok) {
              console.error('Meta CAPI HTTP error:', metaRes.status, JSON.stringify(metaJson));
            } else {
              console.log('Meta CAPI Purchase recorded:', JSON.stringify(metaJson));
            }
          }
        }
      } catch (metaErr: any) {
        console.error('Meta CAPI request failed:', metaErr?.message || metaErr);
      }
    }

    return new Response(JSON.stringify({ received: true }), { status: 200 })
  } catch (error) {
    console.error('Webhook processing failed:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400 }
    )
  }
})
