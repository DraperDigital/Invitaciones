import type {
  Event,
  GiftRegistry,
  RegistryGift,
  RegistryReservation,
} from '../types/database.types';

/**
 * Isolated client-side sandbox for the public Invitto Demo Account.
 *
 * Security / RLS guarantee:
 * - Zero Supabase database queries or writes ever run while in demo mode.
 * - Uses a non-UUID synthetic user id (`demo-invitto-user`) and no Supabase JWT,
 *   so it can NEVER read or mutate any real user's data.
 * - Lives per-tab in sessionStorage with a 30-minute auto-reset TTL plus
 *   an instant manual reset ("Reiniciar demo").
 */

export const DEMO_EMAIL = 'demo@invitto.com.mx';
export const DEMO_PASSWORD = 'InvittoDemo2026!';
export const DEMO_USER_ID = 'demo-invitto-user';
export const DEMO_EVENT_ID = 'demo-boda-camila-diego';
export const DEMO_EVENT_SLUG = 'boda-isabel-rodrigo-premium';
export const DEMO_REGISTRY_ID = 'demo-registry-camila-diego';

export const DEMO_RESET_EVENT = 'invitto:demo-reset';

const DEMO_ACTIVE_KEY = 'invitto_demo_active_v1';
const DEMO_SANDBOX_KEY = 'invitto_demo_sandbox_v1';
const DEMO_TTL_MS = 30 * 60 * 1000; // Auto-reset after 30 minutes

export interface DemoTable {
  id: string;
  event_id: string;
  name: string;
  capacity: number;
  created_at: string;
}

export interface DemoGuest {
  id: string;
  event_id: string;
  name: string;
  group_name: string | null;
  phone: string | null;
  email: string | null;
  status: 'confirmed' | 'pending' | 'declined';
  max_plus_ones: number;
  plus_ones_confirmed: number;
  guest_token: string;
  table_id: string | null;
  invitation_sent: boolean;
  checked_in_at: string | null;
  created_at: string;
  rsvps: Array<{
    id: string;
    guest_id: string;
    event_id: string;
    status: 'yes' | 'no';
    plus_ones_count: number;
    message: string | null;
    dietary_notes?: string | null;
    created_at: string;
  }>;
}

export interface DemoProfile {
  full_name: string;
  whatsapp_number: string;
  plan_tier: string;
}

export interface DemoSandboxState {
  createdAt: number;
  event: Event;
  tables: DemoTable[];
  guests: DemoGuest[];
  registry: GiftRegistry;
  gifts: RegistryGift[];
  reservations: RegistryReservation[];
  profile: DemoProfile;
}

export function matchesDemoCredentials(email: string, password: string): boolean {
  return (
    email.trim().toLowerCase() === DEMO_EMAIL.toLowerCase() &&
    password === DEMO_PASSWORD
  );
}

export function isDemoSessionActive(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return sessionStorage.getItem(DEMO_ACTIVE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setDemoSessionActive(active: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (active) {
      sessionStorage.setItem(DEMO_ACTIVE_KEY, '1');
    } else {
      sessionStorage.removeItem(DEMO_ACTIVE_KEY);
      sessionStorage.removeItem(DEMO_SANDBOX_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function createDemoUserObject() {
  return {
    id: DEMO_USER_ID,
    email: DEMO_EMAIL,
    aud: 'authenticated',
    role: 'authenticated',
    user_metadata: {
      full_name: 'Camila & Diego (Demo)',
      is_demo: true,
    },
    app_metadata: {
      provider: 'demo',
    },
    created_at: new Date().toISOString(),
  } as any;
}

function buildInitialDemoState(): DemoSandboxState {
  const now = Date.now();
  const daysFromNow = (days: number) => new Date(now + days * 86400000).toISOString();
  const daysAgo = (days: number) => new Date(now - days * 86400000).toISOString();

  const event: Event = {
    id: DEMO_EVENT_ID,
    user_id: DEMO_USER_ID,
    title: 'Boda Camila & Diego',
    slug: DEMO_EVENT_SLUG,
    event_type: 'wedding',
    date_time: daysFromNow(64),
    venue_name: 'Hacienda San Gabriel de las Palmas',
    venue_address: 'Carretera Federal Cuernavaca-Chilpancingo Km 41.8, Morelos',
    maps_link: 'https://maps.google.com/?q=Hacienda+San+Gabriel+de+las+Palmas',
    dress_code: 'Formal / Etiqueta Rigurosa',
    rsvp_deadline: daysFromNow(44),
    is_published: true,
    plan: 'pro',
    created_at: daysAgo(12),
    theme_config: {
      theme: 'hacienda',
      plan_tier: 'pro',
      plan: 'pro',
      isPro: true,
      isPremium: false,
      title: 'Boda Camila & Diego',
      heroImage: '/images/templates/hacienda.jpg',
      venue_time: '17:00',
      misa_name: 'Capilla de Guadalupe',
      misa_time: '15:30',
    },
  };

  const tables: DemoTable[] = [
    { id: 'demo-tbl-1', event_id: DEMO_EVENT_ID, name: 'Mesa 1 · Familia Novia', capacity: 10, created_at: daysAgo(10) },
    { id: 'demo-tbl-2', event_id: DEMO_EVENT_ID, name: 'Mesa 2 · Familia Novio', capacity: 10, created_at: daysAgo(10) },
    { id: 'demo-tbl-3', event_id: DEMO_EVENT_ID, name: 'Mesa 3 · Amigos Universidad', capacity: 10, created_at: daysAgo(10) },
    { id: 'demo-tbl-4', event_id: DEMO_EVENT_ID, name: 'Mesa 4 · Padrinos y Trabajo', capacity: 8, created_at: daysAgo(10) },
  ];

  const guests: DemoGuest[] = [
    {
      id: 'demo-g-1',
      event_id: DEMO_EVENT_ID,
      name: 'Familia Mendoza Morales',
      group_name: 'Familia Novia',
      phone: '+52 55 4120 8891',
      email: 'mendoza@ejemplo.mx',
      status: 'confirmed',
      max_plus_ones: 3,
      plus_ones_confirmed: 3,
      guest_token: 'DEMO-QR-MENDOZA-01',
      table_id: 'demo-tbl-1',
      invitation_sent: true,
      checked_in_at: daysAgo(0),
      created_at: daysAgo(11),
      rsvps: [{
        id: 'demo-r-1',
        guest_id: 'demo-g-1',
        event_id: DEMO_EVENT_ID,
        status: 'yes',
        plus_ones_count: 3,
        message: '¡Qué emoción acompañarlos en este día tan especial! Ahí estaremos los 4.',
        created_at: daysAgo(8),
      }],
    },
    {
      id: 'demo-g-2',
      event_id: DEMO_EVENT_ID,
      name: 'Sofía Ramírez & Carlos Vega',
      group_name: 'Amigos Universidad',
      phone: '+52 55 3918 2204',
      email: 'sofia.ramirez@ejemplo.mx',
      status: 'confirmed',
      max_plus_ones: 1,
      plus_ones_confirmed: 1,
      guest_token: 'DEMO-QR-SOFIA-02',
      table_id: 'demo-tbl-3',
      invitation_sent: true,
      checked_in_at: null,
      created_at: daysAgo(11),
      rsvps: [{
        id: 'demo-r-2',
        guest_id: 'demo-g-2',
        event_id: DEMO_EVENT_ID,
        status: 'yes',
        plus_ones_count: 1,
        message: '¡Listos para la pista de baile! Mil felicidades a los dos.',
        created_at: daysAgo(7),
      }],
    },
    {
      id: 'demo-g-3',
      event_id: DEMO_EVENT_ID,
      name: 'Roberto & Elena Salgado',
      group_name: 'Familia Novio',
      phone: '+52 33 1844 7721',
      email: 'rsalgado@ejemplo.mx',
      status: 'confirmed',
      max_plus_ones: 2,
      plus_ones_confirmed: 2,
      guest_token: 'DEMO-QR-SALGADO-03',
      table_id: 'demo-tbl-2',
      invitation_sent: true,
      checked_in_at: daysAgo(0),
      created_at: daysAgo(10),
      rsvps: [{
        id: 'demo-r-3',
        guest_id: 'demo-g-3',
        event_id: DEMO_EVENT_ID,
        status: 'yes',
        plus_ones_count: 2,
        message: 'Con todo nuestro cariño desde Guadalajara, confirmadísimos.',
        created_at: daysAgo(6),
      }],
    },
    {
      id: 'demo-g-4',
      event_id: DEMO_EVENT_ID,
      name: 'Mariana Torres',
      group_name: 'Amigos Universidad',
      phone: '+52 55 2099 4412',
      email: 'mariana.t@ejemplo.mx',
      status: 'confirmed',
      max_plus_ones: 1,
      plus_ones_confirmed: 1,
      guest_token: 'DEMO-QR-MARIANA-04',
      table_id: 'demo-tbl-3',
      invitation_sent: true,
      checked_in_at: null,
      created_at: daysAgo(10),
      rsvps: [{
        id: 'demo-r-4',
        guest_id: 'demo-g-4',
        event_id: DEMO_EVENT_ID,
        status: 'yes',
        plus_ones_count: 1,
        message: '¡No me lo pierdo por nada! Ya aparté un regalito de su mesa.',
        created_at: daysAgo(5),
      }],
    },
    {
      id: 'demo-g-5',
      event_id: DEMO_EVENT_ID,
      name: 'Padrinos Fernando & Lucía',
      group_name: 'Padrinos',
      phone: '+52 55 8112 3309',
      email: 'fernando.padrino@ejemplo.mx',
      status: 'confirmed',
      max_plus_ones: 1,
      plus_ones_confirmed: 1,
      guest_token: 'DEMO-QR-PADRINOS-05',
      table_id: 'demo-tbl-4',
      invitation_sent: true,
      checked_in_at: null,
      created_at: daysAgo(10),
      rsvps: [{
        id: 'demo-r-5',
        guest_id: 'demo-g-5',
        event_id: DEMO_EVENT_ID,
        status: 'yes',
        plus_ones_count: 1,
        message: 'Un honor ser sus padrinos. Que Dios bendiga su matrimonio.',
        created_at: daysAgo(5),
      }],
    },
    {
      id: 'demo-g-6',
      event_id: DEMO_EVENT_ID,
      name: 'Alejandro & Valeria Cruz',
      group_name: 'Trabajo',
      phone: '+52 81 1022 6543',
      email: 'acruz@ejemplo.mx',
      status: 'confirmed',
      max_plus_ones: 1,
      plus_ones_confirmed: 1,
      guest_token: 'DEMO-QR-CRUZ-06',
      table_id: 'demo-tbl-4',
      invitation_sent: true,
      checked_in_at: null,
      created_at: daysAgo(9),
      rsvps: [{
        id: 'demo-r-6',
        guest_id: 'demo-g-6',
        event_id: DEMO_EVENT_ID,
        status: 'yes',
        plus_ones_count: 1,
        message: '¡Felicidades pareja! Nos vemos en la hacienda.',
        created_at: daysAgo(4),
      }],
    },
    {
      id: 'demo-g-7',
      event_id: DEMO_EVENT_ID,
      name: 'Tía Patricia Morales',
      group_name: 'Familia Novia',
      phone: '+52 477 201 9980',
      email: null,
      status: 'confirmed',
      max_plus_ones: 1,
      plus_ones_confirmed: 1,
      guest_token: 'DEMO-QR-PATY-07',
      table_id: 'demo-tbl-1',
      invitation_sent: true,
      checked_in_at: null,
      created_at: daysAgo(9),
      rsvps: [{
        id: 'demo-r-7',
        guest_id: 'demo-g-7',
        event_id: DEMO_EVENT_ID,
        status: 'yes',
        plus_ones_count: 1,
        message: '¡Qué hermosa invitación! Ahí estaremos puntuales.',
        created_at: daysAgo(3),
      }],
    },
    {
      id: 'demo-g-8',
      event_id: DEMO_EVENT_ID,
      name: 'Diego Herrera & Andrea',
      group_name: 'Amigos Universidad',
      phone: '+52 55 7781 0043',
      email: 'dherrera@ejemplo.mx',
      status: 'confirmed',
      max_plus_ones: 1,
      plus_ones_confirmed: 1,
      guest_token: 'DEMO-QR-HERRERA-08',
      table_id: 'demo-tbl-3',
      invitation_sent: true,
      checked_in_at: null,
      created_at: daysAgo(8),
      rsvps: [{
        id: 'demo-r-8',
        guest_id: 'demo-g-8',
        event_id: DEMO_EVENT_ID,
        status: 'yes',
        plus_ones_count: 1,
        message: 'Confirmados al 100%, ¡vivan los novios!',
        created_at: daysAgo(2),
      }],
    },
    {
      id: 'demo-g-9',
      event_id: DEMO_EVENT_ID,
      name: 'Familia Navarro Díaz',
      group_name: 'Familia Novio',
      phone: '+52 55 6214 5590',
      email: 'navarro@ejemplo.mx',
      status: 'pending',
      max_plus_ones: 2,
      plus_ones_confirmed: 0,
      guest_token: 'DEMO-QR-NAVARRO-09',
      table_id: 'demo-tbl-2',
      invitation_sent: true,
      checked_in_at: null,
      created_at: daysAgo(8),
      rsvps: [],
    },
    {
      id: 'demo-g-10',
      event_id: DEMO_EVENT_ID,
      name: 'Andrea Lozano',
      group_name: 'Trabajo',
      phone: '+52 55 4490 1201',
      email: 'alozano@ejemplo.mx',
      status: 'pending',
      max_plus_ones: 1,
      plus_ones_confirmed: 0,
      guest_token: 'DEMO-QR-LOZANO-10',
      table_id: 'demo-tbl-4',
      invitation_sent: true,
      checked_in_at: null,
      created_at: daysAgo(7),
      rsvps: [],
    },
    {
      id: 'demo-g-11',
      event_id: DEMO_EVENT_ID,
      name: 'Jorge & Mónica Castillo',
      group_name: 'Familia Novia',
      phone: '+52 442 331 8742',
      email: null,
      status: 'pending',
      max_plus_ones: 1,
      plus_ones_confirmed: 0,
      guest_token: 'DEMO-QR-CASTILLO-11',
      table_id: null,
      invitation_sent: false,
      checked_in_at: null,
      created_at: daysAgo(6),
      rsvps: [],
    },
    {
      id: 'demo-g-12',
      event_id: DEMO_EVENT_ID,
      name: 'Paola & Emilio Reyes',
      group_name: 'Amigos Universidad',
      phone: '+52 55 9912 3104',
      email: 'preyes@ejemplo.mx',
      status: 'pending',
      max_plus_ones: 1,
      plus_ones_confirmed: 0,
      guest_token: 'DEMO-QR-REYES-12',
      table_id: null,
      invitation_sent: false,
      checked_in_at: null,
      created_at: daysAgo(5),
      rsvps: [],
    },
    {
      id: 'demo-g-13',
      event_id: DEMO_EVENT_ID,
      name: 'Luis Felipe Ortega',
      group_name: 'Trabajo',
      phone: '+52 55 1190 8822',
      email: 'lortega@ejemplo.mx',
      status: 'declined',
      max_plus_ones: 1,
      plus_ones_confirmed: 0,
      guest_token: 'DEMO-QR-ORTEGA-13',
      table_id: null,
      invitation_sent: true,
      checked_in_at: null,
      created_at: daysAgo(8),
      rsvps: [{
        id: 'demo-r-13',
        guest_id: 'demo-g-13',
        event_id: DEMO_EVENT_ID,
        status: 'no',
        plus_ones_count: 0,
        message: 'Me parte el corazón no poder ir por un viaje laboral. Les mando un abrazo enorme.',
        created_at: daysAgo(3),
      }],
    },
    {
      id: 'demo-g-14',
      event_id: DEMO_EVENT_ID,
      name: 'Prima Renata Velasco',
      group_name: 'Familia Novio',
      phone: '+52 33 8821 4450',
      email: null,
      status: 'declined',
      max_plus_ones: 1,
      plus_ones_confirmed: 0,
      guest_token: 'DEMO-QR-RENATA-14',
      table_id: null,
      invitation_sent: true,
      checked_in_at: null,
      created_at: daysAgo(7),
      rsvps: [{
        id: 'demo-r-14',
        guest_id: 'demo-g-14',
        event_id: DEMO_EVENT_ID,
        status: 'no',
        plus_ones_count: 0,
        message: 'Ese fin de semana tengo exámenes en Madrid, ¡brinden por mí!',
        created_at: daysAgo(2),
      }],
    },
  ];

  const registry: GiftRegistry = {
    id: DEMO_REGISTRY_ID,
    event_id: DEMO_EVENT_ID,
    is_visible: true,
    welcome_message:
      'Tu presencia es nuestro mejor regalo. Si deseas acompañarnos con un detalle para nuestro nuevo hogar, aquí dejamos algunas ideas que nos encantan.',
    ship_to_name: 'Camila Morales & Diego Salgado',
    ship_street: 'Calle Colima 214, Depto 4B',
    ship_colonia: 'Roma Norte',
    ship_zip: '06700',
    ship_city: 'Ciudad de México',
    ship_state: 'CDMX',
    ship_references: 'Edificio color arena con portón negro, entregar en recepción.',
    created_at: daysAgo(10),
    updated_at: daysAgo(1),
  };

  const gifts: RegistryGift[] = [
    {
      id: 'demo-gift-1',
      registry_id: DEMO_REGISTRY_ID,
      title: 'Cafetera Nespresso Vertuo Pop + Espumador Aeroccino',
      store_name: 'Liverpool',
      store_url: 'https://www.liverpool.com.mx/tienda/home',
      image_url: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=600&q=80',
      price_mxn: 4299,
      quantity: 1,
      sort_order: 0,
      is_active: true,
      created_at: daysAgo(10),
      updated_at: daysAgo(10),
    },
    {
      id: 'demo-gift-2',
      registry_id: DEMO_REGISTRY_ID,
      title: 'Juego de Vajilla de Cerámica Artesanal (16 piezas)',
      store_name: 'Crate & Barrel',
      store_url: 'https://www.crateandbarrel.com.mx/',
      image_url: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=600&q=80',
      price_mxn: 3650,
      quantity: 1,
      sort_order: 1,
      is_active: true,
      created_at: daysAgo(9),
      updated_at: daysAgo(9),
    },
    {
      id: 'demo-gift-3',
      registry_id: DEMO_REGISTRY_ID,
      title: 'Licuadora Ninja Professional Plus 1400W',
      store_name: 'Amazon MX',
      store_url: 'https://www.amazon.com.mx/',
      image_url: 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&w=600&q=80',
      price_mxn: 2490,
      quantity: 1,
      sort_order: 2,
      is_active: true,
      created_at: daysAgo(9),
      updated_at: daysAgo(9),
    },
    {
      id: 'demo-gift-4',
      registry_id: DEMO_REGISTRY_ID,
      title: 'Set de Copas de Cristal para Vino Tinto (6 pzas)',
      store_name: 'Palacio de Hierro',
      store_url: 'https://www.elpalaciodehierro.com/',
      image_url: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=600&q=80',
      price_mxn: 1890,
      quantity: 2,
      sort_order: 3,
      is_active: true,
      created_at: daysAgo(8),
      updated_at: daysAgo(8),
    },
    {
      id: 'demo-gift-5',
      registry_id: DEMO_REGISTRY_ID,
      title: 'Juego de Sábanas Algodón Egipcio 600 Hilos King',
      store_name: 'Zara Home',
      store_url: 'https://www.zarahome.com/mx/',
      image_url: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=600&q=80',
      price_mxn: 3199,
      quantity: 1,
      sort_order: 4,
      is_active: true,
      created_at: daysAgo(8),
      updated_at: daysAgo(8),
    },
    {
      id: 'demo-gift-6',
      registry_id: DEMO_REGISTRY_ID,
      title: 'Batería de Cocina Antiadherente Cerámica 12 pzas',
      store_name: 'Mercado Libre',
      store_url: 'https://www.mercadolibre.com.mx/',
      image_url: 'https://images.unsplash.com/photo-1584990347449-a2d4c2c044c9?auto=format&fit=crop&w=600&q=80',
      price_mxn: 4850,
      quantity: 1,
      sort_order: 5,
      is_active: true,
      created_at: daysAgo(7),
      updated_at: daysAgo(7),
    },
  ];

  const reservations: RegistryReservation[] = [
    {
      id: 'demo-res-1',
      gift_id: 'demo-gift-1',
      guest_id: 'demo-g-1',
      guest_name: 'Familia Mendoza Morales',
      guest_contact: '+52 55 4120 8891',
      status: 'purchased',
      reservation_token: 'demo-res-token-1',
      thanked: true,
      thanked_at: daysAgo(2),
      created_at: daysAgo(5),
    },
    {
      id: 'demo-res-2',
      gift_id: 'demo-gift-2',
      guest_id: 'demo-g-4',
      guest_name: 'Mariana Torres',
      guest_contact: '+52 55 2099 4412',
      status: 'reserved',
      reservation_token: 'demo-res-token-2',
      thanked: false,
      thanked_at: null,
      created_at: daysAgo(3),
    },
    {
      id: 'demo-res-3',
      gift_id: 'demo-gift-4',
      guest_id: 'demo-g-2',
      guest_name: 'Sofía Ramírez & Carlos Vega',
      guest_contact: '+52 55 3918 2204',
      status: 'purchased',
      reservation_token: 'demo-res-token-3',
      thanked: false,
      thanked_at: null,
      created_at: daysAgo(1),
    },
  ];

  const profile: DemoProfile = {
    full_name: 'Camila & Diego (Demo)',
    whatsapp_number: '+52 55 1234 5678',
    plan_tier: 'pro',
  };

  return {
    createdAt: now,
    event,
    tables,
    guests,
    registry,
    gifts,
    reservations,
    profile,
  };
}

function saveDemoState(state: DemoSandboxState): DemoSandboxState {
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.setItem(DEMO_SANDBOX_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }
  return state;
}

export function getDemoState(): DemoSandboxState {
  if (typeof window === 'undefined') {
    return buildInitialDemoState();
  }
  try {
    const raw = sessionStorage.getItem(DEMO_SANDBOX_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoSandboxState;
      if (parsed?.createdAt && Date.now() - parsed.createdAt < DEMO_TTL_MS && parsed.event) {
        return parsed;
      }
    }
  } catch {
    // Corrupted storage — re-seed cleanly
  }
  return saveDemoState(buildInitialDemoState());
}

export function resetDemoState(): DemoSandboxState {
  const fresh = saveDemoState(buildInitialDemoState());
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DEMO_RESET_EVENT));
  }
  return fresh;
}

export function updateDemoState(
  updater: (prev: DemoSandboxState) => DemoSandboxState
): DemoSandboxState {
  const current = getDemoState();
  const next = updater(current);
  return saveDemoState(next);
}

// ── Demo Guest & Table helpers ──────────────────────────────────────────────

export function demoAddGuest(input: {
  name: string;
  group_name?: string | null;
  max_plus_ones?: number;
  phone?: string | null;
  email?: string | null;
}): DemoGuest {
  const token = `DEMO-QR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const created: DemoGuest = {
    id: `demo-g-${Date.now()}`,
    event_id: DEMO_EVENT_ID,
    name: input.name.trim(),
    group_name: input.group_name?.trim() || null,
    phone: input.phone?.trim() || null,
    email: input.email?.trim() || null,
    status: 'pending',
    max_plus_ones: Math.max(0, Number(input.max_plus_ones) || 0),
    plus_ones_confirmed: 0,
    guest_token: token,
    table_id: null,
    invitation_sent: false,
    checked_in_at: null,
    created_at: new Date().toISOString(),
    rsvps: [],
  };

  updateDemoState((prev) => ({
    ...prev,
    guests: [created, ...prev.guests],
  }));

  return created;
}

export function demoUpdateGuest(
  guestId: string,
  patch: Partial<DemoGuest>
): DemoGuest | null {
  let updated: DemoGuest | null = null;
  updateDemoState((prev) => ({
    ...prev,
    guests: prev.guests.map((g) => {
      if (g.id !== guestId) return g;
      updated = { ...g, ...patch };
      return updated;
    }),
  }));
  return updated;
}

export function demoDeleteGuest(guestId: string): void {
  updateDemoState((prev) => ({
    ...prev,
    guests: prev.guests.filter((g) => g.id !== guestId),
  }));
}

export function demoBulkDeleteGuests(ids: string[]): void {
  const set = new Set(ids);
  updateDemoState((prev) => ({
    ...prev,
    guests: prev.guests.filter((g) => !set.has(g.id)),
  }));
}

export function demoAddTable(name: string, capacity: number): DemoTable {
  const created: DemoTable = {
    id: `demo-tbl-${Date.now()}`,
    event_id: DEMO_EVENT_ID,
    name: name.trim(),
    capacity: Math.max(1, Number(capacity) || 10),
    created_at: new Date().toISOString(),
  };
  updateDemoState((prev) => ({
    ...prev,
    tables: [...prev.tables, created],
  }));
  return created;
}

export function demoDeleteTable(tableId: string): void {
  updateDemoState((prev) => ({
    ...prev,
    tables: prev.tables.filter((t) => t.id !== tableId),
    guests: prev.guests.map((g) => (g.table_id === tableId ? { ...g, table_id: null } : g)),
  }));
}

export function demoCheckInGuestByToken(
  tokenOrId: string
): { status: 'success' | 'already_checked' | 'error'; guest: DemoGuest | null } {
  const clean = tokenOrId.trim();
  const state = getDemoState();
  const found = state.guests.find((g) => g.guest_token === clean || g.id === clean);
  if (!found) {
    return { status: 'error', guest: null };
  }
  if (found.checked_in_at) {
    return { status: 'already_checked', guest: found };
  }
  const checkedInAt = new Date().toISOString();
  const updated = demoUpdateGuest(found.id, { checked_in_at: checkedInAt });
  return { status: 'success', guest: updated || { ...found, checked_in_at: checkedInAt } };
}

// ── Demo Gift Registry helpers ──────────────────────────────────────────────

export function demoUpdateRegistryConfig(
  patch: Partial<GiftRegistry>
): GiftRegistry {
  let result = getDemoState().registry;
  updateDemoState((prev) => {
    result = {
      ...prev.registry,
      ...patch,
      updated_at: new Date().toISOString(),
    };
    return { ...prev, registry: result };
  });
  return result;
}

export function demoAddGift(input: {
  title: string;
  store_name?: string | null;
  store_url?: string | null;
  image_url?: string | null;
  price_mxn?: number | null;
  quantity?: number;
}): RegistryGift {
  const state = getDemoState();
  const now = new Date().toISOString();
  const created: RegistryGift = {
    id: `demo-gift-${Date.now()}`,
    registry_id: DEMO_REGISTRY_ID,
    title: input.title.trim(),
    store_name: input.store_name || null,
    store_url: input.store_url || null,
    image_url: input.image_url || null,
    price_mxn: input.price_mxn ?? null,
    quantity: Math.max(1, input.quantity || 1),
    sort_order: state.gifts.length,
    is_active: true,
    created_at: now,
    updated_at: now,
  };
  updateDemoState((prev) => ({
    ...prev,
    gifts: [...prev.gifts, created],
  }));
  return created;
}

export function demoUpdateGift(
  giftId: string,
  patch: Partial<RegistryGift>
): RegistryGift | null {
  let updated: RegistryGift | null = null;
  updateDemoState((prev) => ({
    ...prev,
    gifts: prev.gifts.map((g) => {
      if (g.id !== giftId) return g;
      updated = { ...g, ...patch, updated_at: new Date().toISOString() };
      return updated;
    }),
  }));
  return updated;
}

export function demoDeleteGift(giftId: string): void {
  updateDemoState((prev) => ({
    ...prev,
    gifts: prev.gifts.filter((g) => g.id !== giftId),
    reservations: prev.reservations.filter((r) => r.gift_id !== giftId),
  }));
}

export function demoToggleThanked(
  reservationId: string,
  thanked: boolean
): RegistryReservation | null {
  let updated: RegistryReservation | null = null;
  updateDemoState((prev) => ({
    ...prev,
    reservations: prev.reservations.map((r) => {
      if (r.id !== reservationId) return r;
      updated = {
        ...r,
        thanked,
        thanked_at: thanked ? new Date().toISOString() : null,
      };
      return updated;
    }),
  }));
  return updated;
}

export function demoUpdateProfile(patch: Partial<DemoProfile>): DemoProfile {
  let updated = getDemoState().profile;
  updateDemoState((prev) => {
    updated = { ...prev.profile, ...patch };
    return { ...prev, profile: updated };
  });
  return updated;
}
