export type Profile = {
    id: string;
    email: string | null;
    full_name: string | null;
    created_at: string;
};

export type Event = {
    id: string;
    user_id: string;
    title: string;
    event_type: 'wedding' | 'xv' | 'birthday' | 'bautizo' | 'graduacion' | 'comunion' | 'corporate' | 'gender_reveal' | 'baby_shower' | 'navidad' | 'fin_de_ano' | 'other';
    date_time: string;
    venue_name: string | null;
    venue_address: string | null;
    maps_link: string | null;
    dress_code: string | null;
    rsvp_deadline: string | null;
    is_published: boolean;
    theme_config: any; // JSONB
    slug: string | null;
    plan: string | null;
    created_at: string;
};

export type Guest = {
    id: string;
    event_id: string;
    name: string;
    phone: string | null;
    email: string | null;
    group_name: string | null;
    guest_token: string;
    max_plus_ones: number;
    status: 'pending' | 'sent' | 'viewed' | 'confirmed' | 'declined';
    views_count: number;
    table_id: string | null;
    last_reminder_at: string | null;
    invitation_sent_at?: string | null;
    checked_in_at: string | null;
    whatsapp_opt_in?: boolean;
    decline_reason?: string | null;
    created_at: string;
};

export type EventTable = {
    id: string;
    event_id: string;
    name: string;
    capacity: number;
    created_at: string;
};

export type RSVP = {
    id: string;
    event_id: string;
    guest_id: string;
    status: 'yes' | 'no' | 'maybe';
    plus_ones_confirmed: number;
    dietary_restrictions: string | null;
    message: string | null;
    source?: 'form' | 'whatsapp' | 'manual';
    created_at: string;
};

export type ConfirmaSettings = {
    event_id: string;
    enabled: boolean;
    business_number: string;
    quota_contacts: number;
    used_conversations: number;
    auto_reminders_enabled?: boolean;
    reminder_cadence_days?: number;
    final_reminder_hours?: number;
    last_cadence_run_at?: string | null;
    activated_at: string;
    expires_at: string | null;
};

export type ConfirmaReminderLog = {
    id: string;
    event_id: string;
    guest_id: string;
    round_number: number;
    channel: 'whatsapp' | 'email';
    recipient: string;
    status: 'queued' | 'sent' | 'failed';
    sent_at: string;
};

export type WhatsAppMessage = {
    id: string;
    event_id: string;
    guest_id: string | null;
    direction: 'in' | 'out';
    body: string;
    created_at: string;
};

export type Plan = {
    id: string;
    code: string;
    name: string;
    description: string | null;
    price_mxn: number;
    billing_type: 'one_time' | 'custom_quote';
    is_active: boolean;
};

export type Feature = {
    id: string;
    code: string;
    name: string;
    description: string | null;
    category: string | null;
    ui_group: string | null;
    is_active: boolean;
};

export type FeatureAccessResponse = {
    plan: {
        code: string;
        name: string;
    };
    features: Array<{
        code: string;
        name: string;
        ui_group: string;
        status: 'enabled' | 'locked' | 'limited';
        upgrade_plan?: string;
    }>;
};

export type ShippingAddress = {
    ship_to_name: string | null;
    ship_street: string | null;
    ship_colonia: string | null;
    ship_zip: string | null;
    ship_city: string | null;
    ship_state: string | null;
    ship_references: string | null;
};

export type GiftRegistry = ShippingAddress & {
    id: string;
    event_id: string;
    is_visible: boolean;
    welcome_message: string | null;
    created_at: string;
    updated_at: string;
};

export type RegistryGift = {
    id: string;
    registry_id: string;
    title: string;
    store_name: string | null;
    store_url: string | null;
    image_url: string | null;
    price_mxn: number | null;
    quantity: number;
    sort_order: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
};

export type RegistryReservationStatus = 'reserved' | 'purchased';

export type RegistryReservation = {
    id: string;
    gift_id: string;
    guest_id: string | null;
    guest_name: string;
    guest_contact: string | null;
    status: RegistryReservationStatus;
    reservation_token: string;
    thanked: boolean;
    thanked_at: string | null;
    created_at: string;
};

export type PublicRegistryGift = {
    id: string;
    title: string;
    store_name: string | null;
    store_url: string | null;
    image_url: string | null;
    price_mxn: number | null;
    quantity: number;
    sort_order: number;
    reserved_count: number;
    purchased_count: number;
    available_count: number;
    is_available: boolean;
};

export type PublicRegistryPayload = {
    registry: {
        id: string;
        event_id: string;
        is_visible: boolean;
        welcome_message: string | null;
        has_shipping_address: boolean;
    };
    gifts: PublicRegistryGift[];
};

export type ReserveGiftResponse = {
    success: boolean;
    reservation_id: string;
    reservation_token: string;
    gift_id: string;
    guest_name: string;
    status: RegistryReservationStatus;
    has_shipping_address: boolean;
};
