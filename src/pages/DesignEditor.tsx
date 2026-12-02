import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Loader2, Save, ArrowLeft, ArrowRight, Image as ImageIcon, Trash2, Plus, Gift, Clock, Heart, Music, PartyPopper, Wine, Utensils, Moon, Eye, Award, Shield, ChevronDown, Upload, X, MapPin, Link2, HardDrive, Palette, Crown, Check } from 'lucide-react';
import { useFeatureAccess } from '../hooks/useFeatureAccess';
import { DEFAULT_SECTION_ORDER, type SectionId } from '../lib/sectionRegistry';
import CelebrationModal from '../components/CelebrationModal';
import FeedbackRatingWidget from '../components/FeedbackRatingWidget';
import { getMetaBrowserIdentifiers, trackEvent } from '../lib/analytics';
import { THEME_PRESET_PROFILES, EVENT_CATEGORY_LABELS, normalizeEventCategory, getTemplatesForCategory, isConciergeTemplate, isProOnlyTemplate } from '../lib/themePresets';
import { STD_TEMPLATES, SAVE_THE_DATE_PRICE, DEFAULT_STD_TEMPLATE } from '../lib/saveTheDate';
import { loadGoogleFonts, ALL_TYPOGRAPHY_PRESET_FONTS } from '../lib/loadFonts';
import { syncCheckoutIntent, getPublishCta } from '../lib/draftCheckout';
import { syncHeroPhotoForNewTheme } from '../lib/heroPhotoSlots';
import { MUSIC_LIBRARY } from '../lib/musicLibrary';

type DesignConfig = {
    primaryColor: string;
    heroTextColor: string;
    accentColor: string;
    cardBgColor: string;
    heroImage: string;
    decorativeImage: string;
    musicUrl: string;
    buttonColor: string;
    welcomeMessage: string;
    welcomeSubtitle: string;
    
    // Clasico
    showDetails: boolean;
    showCountdown: boolean;
    showMap: boolean;
    showGallery: boolean;
    showWhatsAppRSVP: boolean;

    // Premium
    enableGuestList: boolean;
    enableReminders: boolean;
    enableExcel: boolean;
    enableMetrics: boolean;

    // Pro
    enableAi: boolean;
    enableQr: boolean;
    enableAccessControl: boolean;
    enableCustomDomain: boolean;
    enableTableManagement: boolean;

    // Plan tier flags (written to theme_config for InvitationPage)
    isPro: boolean;
    isPremium: boolean;

    // Premium Features
    showEnvelope: boolean;
    theme: string;
    floral_avatar_url?: string;
    collage_images?: string[];

    // Ubicación Detallada (Misa / Ceremonia)
    misa_name: string;
    misa_address: string;
    misa_maps_link: string;
    misa_time: string;

    // Asistencia
    dress_code: string;
    rsvp_deadline: string;

    // Multimedia
    galleryImages: { url: string; caption: string }[];
    registryItems: { store: string; link: string; description: string }[];

    // Itinerario
    itinerary: { id: string; time: string; title: string; icon: string; }[];
    showItinerary: boolean;

    // Layout
    sectionOrder: SectionId[];

    // Toggles
    showMessage: boolean;
    showChambelanes: boolean;
    showHotels: boolean;
    showGifts: boolean;
    showGuestWelcome: boolean;

    // Corte de Honor
    chambelanes: string[];
    damas: string[];

    // Colors
    heroBgColor: string;
    hero_bg_color?: string;

    // Typography
    typographyPreset: 'elegante' | 'moderna' | 'romantica' | 'divertida';

    // Plan
    plan: 'clasico' | 'pro' | 'premium' | 'concierge';
    hotels: { name: string; distance: string; description: string; price: string; link: string; isRecommended: boolean }[];
    customCss: string;
    // Save the Date (enlace propio /std/<slug>)
    saveTheDateTheme: string;
    saveTheDateCity: string;
    saveTheDatePhoto: string;
    saveTheDateNote: string;
    saveTheDatePaid: boolean;
    // Concierge: portada y sobre en video
    heroVideoUrl: string;
    envelopeVideoUrl: string;
};

const DEFAULT_CONFIG: DesignConfig = {
    // ... existing defaults ...
    primaryColor: '#1B2E1D',
    heroTextColor: '#ffffff',
    accentColor: '#BD7474',
    cardBgColor: '#C17B6A',
    heroImage: '',
    decorativeImage: '',
    musicUrl: '',
    buttonColor: '#1B2E1D',
    welcomeMessage: 'Te invitamos a ser parte de una tarde inolvidable de gratitud, risas y la calidez de nuestra familia.',
    welcomeSubtitle: '70 años',
    
    showDetails: true,
    showCountdown: true,
    showMap: true,
    showGallery: true,
    showWhatsAppRSVP: true,
    showHotels: true,
    showGifts: true,
    showGuestWelcome: true,

    enableGuestList: false,
    enableReminders: false,
    enableExcel: false,
    enableMetrics: false,

    enableAi: false,
    enableQr: false,
    enableAccessControl: false,
    enableCustomDomain: false,
    enableTableManagement: false,

    isPro: false,
    isPremium: false,

    showEnvelope: true,
    theme: 'classic',

    misa_name: '',
    misa_address: '',
    misa_maps_link: '',
    misa_time: '',

    dress_code: '',
    rsvp_deadline: '',
    galleryImages: [],
    registryItems: [],
    itinerary: [],
    showItinerary: true,
    sectionOrder: DEFAULT_SECTION_ORDER,
    showMessage: true,
    showChambelanes: true,
    chambelanes: [],
    damas: [],
    heroBgColor: '#1B2E1D',
    typographyPreset: 'romantica',
    plan: 'clasico',
    hotels: [],
    customCss: '',
    saveTheDateTheme: '',
    saveTheDateCity: '',
    saveTheDatePhoto: '',
    saveTheDateNote: 'Invitación formal próximamente',
    saveTheDatePaid: false,
    heroVideoUrl: '',
    envelopeVideoUrl: '',
};

const TYPOGRAPHY_PRESETS = {
    elegante: {
        serif: 'Playfair Display',
        sans: 'Manrope',
        label: 'Elegante',
        desc: 'Alta costura y sofisticación',
        preview: 'Nuestra Boda'
    },
    moderna: {
        serif: 'Outfit',
        sans: 'Inter',
        label: 'Moderna',
        desc: 'Limpia, minimalista y actual',
        preview: 'Evento Social'
    },
    romantica: {
        serif: 'Libre Baskerville',
        sans: 'Lato',
        label: 'Romántica',
        desc: 'Dulce, clásica y artística',
        preview: 'Mis XV Años'
    },
    divertida: {
        serif: 'Fredoka',
        sans: 'Quicksand',
        label: 'Divertida',
        desc: 'Alegre, infantil y juguetona',
        preview: 'Mi Fiesta'
    },
};

type EditorTab = 'estilo' | 'esenciales' | 'modulos' | 'plan';

const TABS: { id: EditorTab; label: string; icon: string; shortLabel: string }[] = [
    { id: 'estilo', label: 'Estilo Visual', icon: '🎨', shortLabel: 'Estilo' },
    { id: 'esenciales', label: 'Info Esencial', icon: '📍', shortLabel: 'Esenciales' },
    { id: 'modulos', label: 'Módulos', icon: '🧩', shortLabel: 'Módulos' },
    { id: 'plan', label: 'Plan & Código', icon: '⚙️', shortLabel: 'Plan' },
];

const CollapsibleCard = ({ 
    id, 
    title, 
    subtitle, 
    icon, 
    activeSection, 
    setActiveSection, 
    children,
    isEnabled,
    onToggleEnabled
}: any) => {
    const isOpen = activeSection === id;
    const hasToggle = typeof isEnabled === 'boolean';

    return (
        <div 
            id={id} 
            className={`bg-white rounded-2xl md:rounded-[2rem] border transition-all duration-300 overflow-hidden ${
                isOpen 
                    ? 'border-[#DF3B94]/40 shadow-xl ring-2 ring-[#DF3B94]/15' 
                    : 'border-stone-100 shadow-sm hover:shadow-md hover:border-stone-200'
            } ${hasToggle && !isEnabled ? 'bg-stone-50/40 opacity-90' : ''}`}
        >
            <div 
                onClick={() => setActiveSection(isOpen ? null : id)} 
                className="p-4 sm:p-6 md:p-7 flex items-center justify-between cursor-pointer hover:bg-stone-50/50 transition-colors select-none gap-3"
            >
                <div className="flex items-center gap-3 sm:gap-4 md:gap-5 min-w-0">
                    <div className={`h-11 w-11 sm:h-12 sm:w-12 md:h-13 md:w-13 rounded-xl md:rounded-2xl flex items-center justify-center text-lg sm:text-xl md:text-2xl transition-all flex-shrink-0 ${
                        isOpen ? 'bg-[#1B2E1D] text-white shadow-md' : 'bg-stone-50 text-stone-500'
                    }`}>
                        {icon}
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h2 className={`text-base sm:text-lg md:text-xl font-sans font-bold truncate ${isOpen ? 'text-[#1B2E1D]' : 'text-stone-800'}`}>
                                {title}
                            </h2>
                            {hasToggle && (
                                <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                    isEnabled 
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' 
                                        : 'bg-stone-100 text-stone-400 border border-stone-200/60'
                                }`}>
                                    {isEnabled ? 'Activa' : 'Inactiva'}
                                </span>
                            )}
                        </div>
                        <p className="text-[9px] sm:text-[10px] text-stone-400 uppercase tracking-widest font-bold mt-0.5 truncate">
                            {subtitle}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
                    {hasToggle && (
                        <div 
                            onClick={(e) => {
                                e.stopPropagation();
                                if (onToggleEnabled) onToggleEnabled();
                            }}
                            title={isEnabled ? 'Desactivar de la invitación' : 'Activar en la invitación'}
                            className={`h-6 w-11 sm:h-7 sm:w-12 rounded-full relative transition-colors cursor-pointer flex-shrink-0 p-0.5 ${
                                isEnabled ? 'bg-[#1B2E1D]' : 'bg-stone-200 hover:bg-stone-300'
                            }`}
                        >
                            <div className={`h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-white shadow-md transition-transform duration-200 ${
                                isEnabled ? 'translate-x-5 sm:translate-x-5' : 'translate-x-0'
                            }`} />
                        </div>
                    )}
                    <div className={`h-8 w-8 sm:h-9 sm:w-9 rounded-full flex items-center justify-center border border-stone-100 text-stone-400 transition-all ${
                        isOpen ? 'rotate-180 bg-[#1B2E1D]/5 text-[#1B2E1D]' : ''
                    }`}>
                        <ChevronDown className="h-4 w-4" />
                    </div>
                </div>
            </div>

            <div className={`transition-all duration-300 ease-in-out ${isOpen ? 'max-h-[6000px] opacity-100' : 'max-h-0 opacity-0 pointer-events-none'}`}>
                <div className="p-4 sm:p-6 md:p-8 pt-2 sm:pt-3 border-t border-stone-100/80">
                    {children}
                </div>
            </div>
        </div>
    );
};



export default function DesignEditor() {
    const { id } = useParams<{ id: string }>();
    const [searchParams, setSearchParams] = useSearchParams();
    const [event, setEvent] = useState<any>(null);
    const [hasWhatsAppAddon, setHasWhatsAppAddon] = useState<boolean>(false);
    const eventPlanFromConfig = event?.theme_config?.plan_tier || (event?.theme_config?.isPremium ? 'premium' : event?.theme_config?.isPro ? 'pro' : 'clasico');
    const { isLoading: loadingAccess, currentPlan, hasFeature, getUpgradePlan } = useFeatureAccess(id || undefined, eventPlanFromConfig);
    const [musicSource, setMusicSource] = useState<'library' | 'upload' | 'link'>('library');
    const [uploadingMusic, setUploadingMusic] = useState(false);

    const isWhatsAppAvailableInEditor = Boolean(
        hasWhatsAppAddon ||
        event?.theme_config?.confirma_whatsapp === true ||
        event?.plan === 'concierge' ||
        currentPlan?.code?.toLowerCase() === 'concierge'
    );

    const checkoutIntent = syncCheckoutIntent(event?.id || id, searchParams);
    const publishCta = (event?.id || id) ? getPublishCta(checkoutIntent, event?.id || id!) : null;

    const { user } = useAuth();
    const toast = useToast();
    const [loading, setLoading] = useState(true);
    const getInitialTab = (): EditorTab => {
        const s = searchParams.get('section');
        if (!s) return 'estilo';
        if (['template', 'palette', 'typography', 'music', 'logo'].includes(s)) return 'estilo';
        if (['hero_welcome', 'message', 'hero', 'logistics'].includes(s)) return 'esenciales';
        if (['gallery', 'itinerary', 'gifts', 'hotels', 'honor', 'modules', 'modules_overview'].includes(s)) return 'modulos';
        if (['matrix', 'expert', 'plan'].includes(s)) return 'plan';
        return 'estilo';
    };

    // The typography picker below previews every preset at once, so load all of
    // their decorative fonts here rather than in the public invitation pages.
    useEffect(() => {
        loadGoogleFonts(ALL_TYPOGRAPHY_PRESET_FONTS);
    }, []);

    const [activeTab, setActiveTab] = useState<EditorTab>(getInitialTab());
    const [activeSection, setActiveSection] = useState<string | null>(() => {
        const s = searchParams.get('section');
        if (s) {
            if (s === 'message' || s === 'hero') return 'hero_welcome';
            if (s === 'modules') return 'modules_overview';
            return s;
        }
        return 'template';
    });
    const sectionParam = searchParams.get('section');

    const handleTabChange = (tabId: EditorTab) => {
        setActiveTab(tabId);
        const tabSections: Record<EditorTab, string[]> = {
            estilo: ['template', 'palette', 'typography', 'music', 'logo'],
            esenciales: ['hero_welcome', 'logistics'],
            modulos: ['gallery', 'itinerary', 'gifts', 'hotels', 'honor', 'modules_overview'],
            plan: ['matrix', 'expert']
        };
        if (!activeSection || !tabSections[tabId].includes(activeSection)) {
            setActiveSection(tabSections[tabId][0]);
        }
    };

    // Auto expand & scroll to target section card when navigated via ?section=
    useEffect(() => {
        if (sectionParam) {
            let mapped = sectionParam;
            if (sectionParam === 'message' || sectionParam === 'hero') mapped = 'hero_welcome';
            if (sectionParam === 'modules') mapped = 'modules_overview';
            if (['template', 'palette', 'typography', 'music', 'logo'].includes(mapped)) {
                setActiveTab('estilo');
            } else if (['hero_welcome', 'logistics'].includes(mapped)) {
                setActiveTab('esenciales');
            } else if (['gallery', 'itinerary', 'gifts', 'hotels', 'honor', 'modules_overview'].includes(mapped)) {
                setActiveTab('modulos');
            } else if (['matrix', 'expert'].includes(mapped)) {
                setActiveTab('plan');
            }
            setActiveSection(mapped);
            const timer = setTimeout(() => {
                const el = document.getElementById(mapped);
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [sectionParam, loading, loadingAccess]);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [config, setConfig] = useState<DesignConfig>(DEFAULT_CONFIG);
    const [templateViewFilter, setTemplateViewFilter] = useState<'recommended' | 'all'>('recommended');
    const [showCelebration, setShowCelebration] = useState(searchParams.get('upgrade') === 'success');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const logoInputRef = useRef<HTMLInputElement>(null);
    const purchaseTrackedRef = useRef(false);

    // Fire purchase event once when user lands from successful Stripe checkout (plan upgrade or Save the Date addon)
    useEffect(() => {
        const isPaidReturn = showCelebration || searchParams.get('std') === 'success';
        if (!isPaidReturn || purchaseTrackedRef.current) return;

        const sessionId = searchParams.get('session_id');

        // Si no viene session_id (ej. cupón gratuito), se marca como procesado para no duplicar
        if (!sessionId) {
            purchaseTrackedRef.current = true;
            return;
        }

        let isCancelled = false;
        (async () => {
            try {
                const { data, error } = await supabase.functions.invoke('create-checkout-session', {
                    body: { sessionId }
                });

                if (isCancelled) return;

                if (error || !data) {
                    console.error('Error verifying checkout session status:', error);
                    return;
                }

                // Si el regreso viene de un pago con OXXO pendiente, NO dispares purchase
                // en el navegador (el servidor lo enviará vía webhook cuando se pague).
                if (data.payment_status !== 'paid') {
                    console.log('Pago con OXXO pendiente; esperando confirmación vía webhook.');
                    setShowCelebration(false);
                    toast.info('Ficha de pago OXXO generada. Tu invitación se activará en cuanto completes tu pago en tienda.');
                    return;
                }

                // Pago confirmado con tarjeta — mismo eventID ('purchase_' + sessionId) que el webhook CAPI
                purchaseTrackedRef.current = true;
                const paidValue = typeof data.amount_total === 'number' ? data.amount_total / 100 : 499;
                const itemCode = data.planId || data.addon || config.plan || 'clasico';
                const dedupEventId = `purchase_${sessionId}`;

                trackEvent('purchase', {
                    value: paidValue,
                    currency: 'MXN',
                    content_ids: [itemCode],
                    content_type: 'product',
                    num_items: 1,
                    content_name: itemCode,
                    transaction_id: sessionId,
                }, {
                    eventID: dedupEventId,
                });
            } catch (err) {
                console.error('Error checking checkout session status:', err);
            }
        })();

        return () => {
            isCancelled = true;
        };
    }, [showCelebration, searchParams, id, config.plan, toast]);

    const handleCloseCelebration = () => {
        setShowCelebration(false);
        // Clean URL so refresh doesn't replay the celebration
        searchParams.delete('upgrade');
        searchParams.delete('session_id');
        setSearchParams(searchParams, { replace: true });
    };


    useEffect(() => {
        if (!id || !user) return;
        const fetchEvent = async () => {
            setLoading(true);
            const { data, error } = await supabase
                .from('events')
                .select('*')
                .eq('id', id)
                .eq('user_id', user.id)
                .maybeSingle();

            if (data && !error) {
                setEvent(data);
                // Verificar si tiene add-on activo de WhatsApp
                supabase
                    .from('confirma_settings')
                    .select('enabled')
                    .eq('event_id', data.id)
                    .maybeSingle()
                    .then(({ data: cs }) => {
                        if (cs?.enabled) setHasWhatsAppAddon(true);
                    }, () => {});
                // Merge existing config — support both old camelCase and new snake_case keys
                const c = data.theme_config || {};
                setConfig({
                    ...DEFAULT_CONFIG,
                    primaryColor:   c.primary_color    ?? c.primaryColor    ?? DEFAULT_CONFIG.primaryColor,
                    heroTextColor:  c.hero_text_color  ?? c.heroTextColor   ?? DEFAULT_CONFIG.heroTextColor,
                    accentColor:    c.accent_color     ?? c.accentColor     ?? DEFAULT_CONFIG.accentColor,
                    cardBgColor:    c.card_bg_color    ?? c.cardBgColor     ?? DEFAULT_CONFIG.cardBgColor,
                    heroImage:      c.hero_image_url   ?? c.heroImage       ?? DEFAULT_CONFIG.heroImage,
                    decorativeImage:c.decorative_image_url ?? c.decorativeImage ?? DEFAULT_CONFIG.decorativeImage,
                    buttonColor:    c.button_color     ?? c.buttonColor     ?? DEFAULT_CONFIG.buttonColor,
                    welcomeMessage: c.welcome_message  ?? c.welcomeMessage  ?? DEFAULT_CONFIG.welcomeMessage,
                    welcomeSubtitle:c.subtitle         ?? c.welcomeSubtitle ?? DEFAULT_CONFIG.welcomeSubtitle,
                    showDetails:    c.show_details    ?? c.showDetails    ?? DEFAULT_CONFIG.showDetails,
                    showCountdown:  c.show_countdown  ?? c.showCountdown  ?? DEFAULT_CONFIG.showCountdown,
                    showMap:        c.show_map        ?? c.showMap        ?? DEFAULT_CONFIG.showMap,
                    showGallery:    c.show_gallery    ?? c.showGallery    ?? DEFAULT_CONFIG.showGallery,
                    showWhatsAppRSVP: c.show_whatsapp_rsvp ?? c.showWhatsAppRSVP ?? DEFAULT_CONFIG.showWhatsAppRSVP,
                    showMessage:      c.show_message      ?? c.showMessage      ?? DEFAULT_CONFIG.showMessage,
                    showChambelanes:  c.show_chambelanes  ?? c.showChambelanes  ?? DEFAULT_CONFIG.showChambelanes,
                    showHotels:       c.show_hotels       ?? c.showHotels       ?? DEFAULT_CONFIG.showHotels,
                    showGifts:        c.show_gifts        ?? c.showGifts        ?? DEFAULT_CONFIG.showGifts,
                    showGuestWelcome: c.show_guest_welcome ?? c.showGuestWelcome ?? DEFAULT_CONFIG.showGuestWelcome,
                    showEnvelope:     c.show_envelope     ?? c.showEnvelope     ?? DEFAULT_CONFIG.showEnvelope,
                    theme:            c.theme            ?? DEFAULT_CONFIG.theme,
                    musicUrl:         c.music_url         ?? c.musicUrl         ?? DEFAULT_CONFIG.musicUrl,
                    enableGuestList:  c.enableGuestList  ?? DEFAULT_CONFIG.enableGuestList,
                    enableReminders:  c.enableReminders  ?? DEFAULT_CONFIG.enableReminders,
                    enableExcel:      c.enableExcel      ?? DEFAULT_CONFIG.enableExcel,
                    enableMetrics:    c.enableMetrics    ?? DEFAULT_CONFIG.enableMetrics,
                    enableAi:               c.enableAi              ?? DEFAULT_CONFIG.enableAi,
                    enableQr:               c.enableQr              ?? DEFAULT_CONFIG.enableQr,
                    enableAccessControl:    c.enableAccessControl   ?? DEFAULT_CONFIG.enableAccessControl,
                    enableCustomDomain:     c.enableCustomDomain    ?? DEFAULT_CONFIG.enableCustomDomain,
                    enableTableManagement:  c.enableTableManagement ?? DEFAULT_CONFIG.enableTableManagement,
                    misa_name:      c.misa_name      ?? c.misaName          ?? '',
                    misa_address:   c.misa_address   ?? c.misaAddress       ?? '',
                    misa_maps_link: c.misa_maps_link ?? c.misaMapsLink      ?? '',
                    misa_time:      c.misa_time      ?? c.misaTime          ?? '',
                    dress_code:     data.dress_code || '',
                    rsvp_deadline:  data.rsvp_deadline ? new Date(data.rsvp_deadline).toISOString().slice(0, 10) : '',
                    galleryImages:  (c.gallery_images ?? c.galleryImages ?? c.gallery ?? []).map((img: any) => 
                        typeof img === 'string' ? { url: img, caption: '' } : img
                    ),
                    registryItems:  c.registry_items ?? [],
                    itinerary:      c.itinerary ?? [],
                    showItinerary:  c.showItinerary ?? true,
                    sectionOrder:   [
                        'hero',
                        ...((c.sectionOrder ?? DEFAULT_SECTION_ORDER) as SectionId[]).filter((id: SectionId) => id !== 'hero' && id !== 'footer'),
                        'footer'
                    ],
                    chambelanes:     c.chambelanes ?? [],
                    damas:           c.damas       ?? [],
                    heroBgColor:     c.heroBgColor ?? c.hero_bg_color ?? '#1B2E1D',
                    typographyPreset: c.typography_preset ?? c.typographyPreset ?? DEFAULT_CONFIG.typographyPreset,
                    plan:           c.plan_tier || (c.isPremium ? 'premium' : c.isPro ? 'pro' : 'clasico'),
                    hotels:         c.hotels ?? [],
                    customCss:      c.custom_css ?? '',
                    saveTheDateTheme: c.save_the_date_theme ?? '',
                    saveTheDateCity:  c.save_the_date_city ?? '',
                    saveTheDatePhoto: c.save_the_date_photo ?? '',
                    saveTheDateNote:  c.save_the_date_note ?? 'Invitación formal próximamente',
                    saveTheDatePaid:  c.save_the_date_paid === true,
                    heroVideoUrl:     c.hero_video_url ?? '',
                    envelopeVideoUrl: c.envelope_video_url ?? '',
                });
            }
            setLoading(false);
        };
        fetchEvent();
    }, [id]);

    // Clean up any invitation font theme or root variables from documentElement on mount & unmount
    useEffect(() => {
        document.documentElement.removeAttribute('data-theme-font');
        document.documentElement.style.removeProperty('--color-accent');
        return () => {
            document.documentElement.removeAttribute('data-theme-font');
            document.documentElement.style.removeProperty('--color-accent');
        };
    }, []);

    // Live Preview Effect for Custom CSS
    const [liveStyles, setLiveStyles] = useState('');

    useEffect(() => {
        if (config.customCss) {
            setLiveStyles(config.customCss);
        } else {
            setLiveStyles('');
        }
    }, [config.customCss]);

    const handleSave = async () => {
        if (!id || !event) return;
        setSaving(true);
        try {
            // Fetch current config to merge and avoid overwriting toggles from Settings page
            const { data: currentEvent } = await supabase
                .from('events')
                .select('theme_config')
                .eq('id', id)
                .single();

            const existingConfig = currentEvent?.theme_config || {};
            const syncedHeroFields = syncHeroPhotoForNewTheme(config, config.theme || existingConfig.theme || 'classic');

            const newThemeConfig = {
                ...existingConfig,
                ...syncedHeroFields,
                // Save with both snake_case and camelCase keys for 100% interoperability
                primary_color:    config.primaryColor,
                primaryColor:     config.primaryColor,
                hero_text_color:  config.heroTextColor,
                heroTextColor:    config.heroTextColor,
                accent_color:     config.accentColor,
                accentColor:      config.accentColor,
                card_bg_color:    config.cardBgColor,
                cardBgColor:      config.cardBgColor,
                hero_image_url:   config.heroImage,
                heroImage:        config.heroImage,
                decorative_image_url: config.decorativeImage,
                decorativeImage:  config.decorativeImage,
                button_color:     config.buttonColor,
                buttonColor:      config.buttonColor,
                welcome_message:  config.welcomeMessage,
                subtitle:         config.welcomeSubtitle,
                gallery_images:   config.galleryImages,
                galleryImages:    config.galleryImages,
                gallery:          config.galleryImages,
                registry_items:   config.registryItems,
                registryItems:    config.registryItems,
                registry:         config.registryItems,
                itinerary:        config.itinerary,
                
                // Explicitly keep feature flags from current state to be double safe
                // Toggles (Saving both formats for total sync)
                showDetails:      config.showDetails,
                show_details:     config.showDetails,
                showCountdown:    config.showCountdown,
                show_countdown:   config.showCountdown,
                showMap:          config.showMap,
                show_map:         config.showMap,
                showGallery:      config.showGallery,
                show_gallery:     config.showGallery,
                showWhatsAppRSVP: config.showWhatsAppRSVP,
                show_whatsapp_rsvp: config.showWhatsAppRSVP,
                showMessage:      config.showMessage,
                show_message:     config.showMessage,
                showChambelanes:  config.showChambelanes,
                show_chambelanes: config.showChambelanes,
                showHotels:       config.showHotels,
                show_hotels:      config.showHotels,
                showGifts:        config.showGifts,
                show_gifts:       config.showGifts,
                showItinerary:    config.showItinerary,
                show_itinerary:   config.showItinerary,
                music_url:        config.musicUrl,
                musicUrl:         config.musicUrl,
                showGuestWelcome: config.showGuestWelcome,
                show_guest_welcome: config.showGuestWelcome,
                showEnvelope:     config.showEnvelope,
                show_envelope:    config.showEnvelope,
                theme:            config.theme,
                
                chambelanes:      config.chambelanes,
                damas:            config.damas,
                heroBgColor:      config.heroBgColor,
                hero_bg_color:    config.heroBgColor,
                hotels:           config.hotels,
                
                enableGuestList:      config.enableGuestList,
                enableReminders:      config.enableReminders,
                enableExcel:          config.enableExcel,
                enableMetrics:        config.enableMetrics,
                enableAi:             config.enableAi,
                enableQr:             config.enableQr,
                enableAccessControl:  config.enableAccessControl,
                enableCustomDomain:   config.enableCustomDomain,
                enableTableManagement:config.enableTableManagement,
                
                // Plan tier
                isPro:     config.plan === 'pro',
                isPremium: config.plan === 'premium' || config.plan === 'concierge',
                isConcierge: config.plan === 'concierge',

                // Layout order (Hero siempre primero, Footer siempre último)
                sectionOrder: [
                    'hero',
                    ...((config.sectionOrder || DEFAULT_SECTION_ORDER) as SectionId[]).filter(id => id !== 'hero' && id !== 'footer'),
                    'footer'
                ],

                // Typography
                typography_preset:    config.typographyPreset,

                // Ubicación Misa
                misa_name:            config.misa_name,
                misa_address:         config.misa_address,
                misa_maps_link:       config.misa_maps_link,
                misa_time:            config.misa_time,

                // EXPERT CSS
                custom_css:           config.customCss,

                // SAVE THE DATE (save_the_date_paid lo pone solo el webhook de Stripe)
                save_the_date_theme:  config.saveTheDateTheme || null,
                save_the_date_city:   config.saveTheDateCity || null,
                save_the_date_photo:  config.saveTheDatePhoto || null,
                save_the_date_note:   config.saveTheDateNote,

                // CONCIERGE: portada y sobre en video
                hero_video_url:       config.heroVideoUrl || null,
                envelope_video_url:   config.envelopeVideoUrl || null,
            };

            const { error } = await supabase
                .from('events')
                .update({ 
                    theme_config: newThemeConfig,
                    dress_code: config.dress_code,
                    rsvp_deadline: config.rsvp_deadline ? new Date(config.rsvp_deadline).toISOString() : null
                })
                .eq('id', id);

            if (error) throw error;
            toast.success('¡Diseño guardado exitosamente!');
        } catch (error: any) {
            console.error('Error saving design:', error);
            toast.error('Error al guardar: ' + error.message);
        } finally {
            setSaving(false);
        }
    };

    const handleImageUpload = async (file: File) => {
        if (!id || !file) return;
        setUploading(true);
        try {
            const ext = file.name.split('.').pop();
            const path = `events/${id}/hero.${ext}`;
            const { error: uploadError } = await supabase.storage
                .from('event-images')
                .upload(path, file, { upsert: true, contentType: file.type });
            if (uploadError) throw uploadError;
            const { data: urlData } = supabase.storage.from('event-images').getPublicUrl(path);
            const publicUrl = urlData.publicUrl + '?t=' + Date.now();
            setConfig(prev => ({ ...prev, heroImage: publicUrl }));
        } catch (err: any) {
            toast.error('Error al subir imagen. Alternativa: pega la URL de la imagen en el campo de texto.');
        } finally {
            setUploading(false);
        }
    };

    const handleMusicUpload = async (file: File) => {
        if (!id || !file) return;
        if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|ogg|m4a|aac)$/i)) {
            toast.error('El archivo debe ser un audio válido (MP3, WAV, OGG, M4A)');
            return;
        }
        const maxSize = 5 * 1024 * 1024; // 5MB
        if (file.size > maxSize) {
            toast.error('El archivo excede el límite máximo de 5MB');
            return;
        }
        setUploadingMusic(true);
        try {
            const ext = file.name.split('.').pop() || 'mp3';
            const path = `events/${id}/music.${ext}`;
            const { error: uploadError } = await supabase.storage
                .from('event-images')
                .upload(path, file, { upsert: true, contentType: file.type || 'audio/mpeg' });
            if (uploadError) throw uploadError;

            const { data: urlData } = supabase.storage.from('event-images').getPublicUrl(path);
            const publicUrl = urlData.publicUrl + '?t=' + Date.now();
            setConfig(prev => ({ ...prev, musicUrl: publicUrl }));
            toast.success('¡Canción subida correctamente!');
        } catch (err: any) {
            console.error('Error al subir música:', err);
            toast.error('Error al subir audio: ' + (err.message || 'Error desconocido'));
        } finally {
            setUploadingMusic(false);
        }
    };

    // Save the Date: comprar el extra de $299 (Clásica y Pro)
    const [buyingStd, setBuyingStd] = useState(false);
    const handleBuySaveTheDate = async () => {
        if (!id) return;
        setBuyingStd(true);
        try {
            const { fbp, fbc } = getMetaBrowserIdentifiers();
            const { data, error } = await supabase.functions.invoke('create-checkout-session', {
                body: {
                    addon: 'save_the_date',
                    eventId: id,
                    origin: window.location.origin,
                    eventSourceUrl: window.location.href,
                    email: user?.email || undefined,
                    fbp: fbp || undefined,
                    fbc: fbc || undefined,
                },
            });
            if (error || !data?.url) throw new Error(data?.error || error?.message || 'Sin enlace de pago');
            window.location.href = data.url;
        } catch (err: any) {
            toast.error(err?.message?.includes('activa') || err?.message?.includes('incluye') ? err.message : 'No pudimos abrir el pago. Intenta de nuevo o escríbenos por WhatsApp.');
            setBuyingStd(false);
        }
    };
    useEffect(() => {
        const s = searchParams.get('std');
        if (s === 'success') toast.success('¡Pago recibido! Tu Save the Date se activa en unos segundos.');
        if (s === 'canceled') toast.info('No se completó el pago del Save the Date.');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Concierge: subir video de portada o de sobre (MP4 vertical, ideal ≤ 3 MB)
    const handleVideoUpload = async (file: File, kind: 'hero' | 'envelope') => {
        if (!id || !file) return;
        if (file.size > 15 * 1024 * 1024) {
            toast.error('El video pesa más de 15 MB. Comprímelo (ideal 2–3 MB) para que cargue rápido en celular.');
            return;
        }
        setUploading(true);
        try {
            const ext = (file.name.split('.').pop() || 'mp4').toLowerCase();
            const path = `events/${id}/${kind}-video.${ext}`;
            const { error: uploadError } = await supabase.storage
                .from('event-images')
                .upload(path, file, { upsert: true, contentType: file.type || 'video/mp4' });
            if (uploadError) throw uploadError;
            const { data: urlData } = supabase.storage.from('event-images').getPublicUrl(path);
            const publicUrl = urlData.publicUrl + '?t=' + Date.now();
            setConfig(prev => ({ ...prev, [kind === 'hero' ? 'heroVideoUrl' : 'envelopeVideoUrl']: publicUrl }));
            toast.success('¡Video subido! Guarda el diseño para publicarlo.');
        } catch (err: any) {
            toast.error('Error al subir el video. Alternativa: pega la URL del video en el campo de texto.');
        } finally {
            setUploading(false);
        }
    };

    const handleLogoUpload = async (file: File) => {
        if (!id || !file) return;
        setUploading(true);
        try {
            const ext = file.name.split('.').pop();
            const path = `events/${id}/logo.${ext}`;
            const { error: uploadError } = await supabase.storage
                .from('event-images')
                .upload(path, file, { upsert: true, contentType: file.type });
            if (uploadError) throw uploadError;
            const { data: urlData } = supabase.storage.from('event-images').getPublicUrl(path);
            const publicUrl = urlData.publicUrl + '?t=' + Date.now();
            setConfig(prev => ({ ...prev, decorativeImage: publicUrl }));
            toast.success('¡Logo subido exitosamente!');
        } catch (err: any) {
            toast.error('Error al subir el logo. Alternativa: pega la URL de la imagen en el campo de texto.');
        } finally {
            setUploading(false);
        }
    };

    // ── Plan Presets: auto-enable the right features when selecting a plan ──
    const PLAN_PRESETS: Record<'clasico' | 'pro' | 'premium' | 'concierge', Partial<DesignConfig>> = {
        clasico: {
            isPremium: false,
            isPro: false,
            showDetails: true,
            showCountdown: true,
            showMap: true,
            showGallery: false,
            showWhatsAppRSVP: true,
            showGifts: false,
            showItinerary: false,
            enableQr: false,
            enableAccessControl: false,
            enableTableManagement: false,
            enableAi: false,
            enableMetrics: false,
            enableCustomDomain: false,
            showHotels: false,
        },
        pro: {
            isPremium: false,
            isPro: true,
            showDetails: true,
            showCountdown: true,
            showMap: true,
            showGallery: false,
            showWhatsAppRSVP: true,
            showGifts: true,
            showItinerary: true,
            enableQr: true,
            enableAccessControl: true,
            enableTableManagement: true,
            enableAi: false,
            enableMetrics: true,
            enableCustomDomain: false,
            showHotels: false,
        },
        premium: {
            isPremium: true,
            isPro: true,
            showDetails: true,
            showCountdown: true,
            showMap: true,
            showGallery: true,
            showWhatsAppRSVP: true,
            showGifts: true,
            showItinerary: true,
            enableQr: true,
            enableAccessControl: true,
            enableTableManagement: true,
            enableAi: true,
            enableMetrics: true,
            enableCustomDomain: true,
            showHotels: true,
        },
        concierge: {
            isPremium: true,
            isPro: true,
            showDetails: true,
            showCountdown: true,
            showMap: true,
            showGallery: true,
            showWhatsAppRSVP: true,
            showGifts: true,
            showItinerary: true,
            enableQr: true,
            enableAccessControl: true,
            enableTableManagement: true,
            enableAi: true,
            enableMetrics: true,
            enableCustomDomain: true,
            showHotels: true,
        },
    };

    const applyPlan = (planId: 'clasico' | 'pro' | 'premium' | 'concierge') => {
        const ranks: Record<string, number> = { clasico: 0, pro: 1, premium: 2, concierge: 3, personalizado: 1 };
        const paidPlanCode = currentPlan?.code?.toLowerCase() || 'clasico';
        const paidRank = ranks[paidPlanCode] ?? 0;
        const targetRank = ranks[planId] ?? 0;

        if (targetRank > paidRank) {
            toast.error(`Tu evento tiene un plan ${currentPlan?.name || 'Clásico'}. Para usar ${planId.toUpperCase()} contacta a soporte para realizar el pago del upgrade.`);
            return;
        }

        setConfig(prev => ({ ...prev, ...PLAN_PRESETS[planId], plan: planId as any }));
    };

    if (loading || loadingAccess) {
        return (
             <div className="flex h-[60vh] items-center justify-center">
                 <Loader2 className="h-10 w-10 text-stone-300 animate-spin" />
             </div>
        );
    }

    if (!event) {
        return <div className="p-20 text-center">Evento no encontrado.</div>;
    }

    return (
        <div className="max-w-5xl mx-auto space-y-8 md:space-y-12 animate-in fade-in duration-500 py-6 md:py-10 px-4 md:px-6">
            <style>{liveStyles}</style>

            <CelebrationModal
                open={showCelebration}
                onClose={handleCloseCelebration}
                invitationUrl={event?.slug ? `${window.location.origin}/i/${event.slug}` : ''}
                eventTitle={event?.title}
            />

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <Link to={`/dashboard/events/${id}`} className="inline-flex items-center gap-2 text-stone-400 hover:text-stone-600 mb-4 md:mb-6 transition-colors font-bold uppercase tracking-widest text-[9px] md:text-[10px]">
                        <ArrowLeft className="h-3 w-3 md:h-4 md:w-4" /> Volver al panel
                    </Link>
                    <div className="flex items-center gap-3 flex-wrap">
                        <h1 className="text-3xl md:text-5xl font-sans font-extrabold text-[#1B2E1D] tracking-tight">Diseño y Estilo</h1>
                        <button
                            type="button"
                            onClick={() => handleTabChange('plan')}
                            className="inline-flex items-center gap-1.5 px-3 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-full text-[10px] font-bold tracking-wider uppercase transition-colors"
                        >
                            <span>Plan:</span>
                            <span className="font-extrabold text-[#1B2E1D] capitalize">{config.plan || 'Clásica'}</span>
                            <span className="text-[9px] text-[#DF3B94]">· Cambiar</span>
                        </button>
                    </div>
                    <p className="text-xs md:text-sm font-light italic text-stone-500 mt-2">Personaliza la estética y funciones de tu invitación.</p>
                </div>
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
                    {!event?.is_published && publishCta && (
                        <Link
                            to={publishCta.url}
                            className="flex items-center justify-center gap-1.5 px-4 sm:px-6 py-2.5 sm:py-3.5 bg-gradient-to-r from-[#DF3B94] to-pink-600 hover:from-[#C52A7C] hover:to-pink-700 text-white rounded-xl sm:rounded-2xl shadow-lg shadow-pink-500/25 transition-all text-[10px] sm:text-[11px] font-bold uppercase tracking-widest whitespace-nowrap active:scale-95"
                        >
                            <Crown className="h-4 w-4 text-amber-200 fill-amber-200/40" />
                            <span>{publishCta.buttonText}</span>
                        </Link>
                    )}
                    {event?.slug && (
                        <a
                            href={`/i/${event.slug}?preview=draft${checkoutIntent.plan ? `&plan=${checkoutIntent.plan}` : ''}${checkoutIntent.coupon ? `&coupon=${encodeURIComponent(checkoutIntent.coupon)}` : ''}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3.5 bg-white border-2 border-[#1B2E1D] text-[#1B2E1D] rounded-xl sm:rounded-2xl hover:bg-stone-50 transition-all text-[10px] sm:text-[11px] font-bold uppercase tracking-widest whitespace-nowrap shadow-sm"
                        >
                            <Eye className="h-4 w-4 sm:h-5 sm:w-5" />
                            <span>Vista Previa</span>
                        </a>
                    )}
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex items-center justify-center gap-2 px-5 sm:px-8 py-2.5 sm:py-3.5 bg-[#1B2E1D] text-white rounded-xl sm:rounded-2xl shadow-lg hover:bg-[#2D312E] transition-all text-[10px] sm:text-[11px] font-bold uppercase tracking-widest disabled:opacity-50 whitespace-nowrap"
                    >
                        {saving ? <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" /> : <Save className="h-4 w-4 sm:h-5 sm:w-5" />}
                        {saving ? 'Guardando...' : 'Guardar'}
                    </button>
                </div>
            </div>

            {/* Sticky Tabs Bar - Mobile First */}
            <div className="sticky top-2 z-30 bg-white/95 backdrop-blur-md p-1.5 md:p-2 rounded-2xl md:rounded-[1.8rem] border border-stone-200/80 shadow-lg shadow-stone-200/40 flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
                {TABS.map(tab => {
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => handleTabChange(tab.id)}
                            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 sm:py-3 rounded-xl md:rounded-2xl font-bold text-xs sm:text-sm whitespace-nowrap transition-all duration-200 flex-1 justify-center cursor-pointer ${
                                isActive
                                    ? 'bg-[#1B2E1D] text-white shadow-md shadow-[#1B2E1D]/20 scale-[1.02]'
                                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/80'
                            }`}
                        >
                            <span className="text-base sm:text-lg">{tab.icon}</span>
                            <span className="hidden sm:inline">{tab.label}</span>
                            <span className="sm:hidden">{tab.shortLabel}</span>
                        </button>
                    );
                })}
            </div>

                        <div className="flex flex-col gap-6">
                {/* ── BANNER DE ACCESO RÁPIDO: EDITOR VISUAL EN VIVO ── */}
                <div className="bg-gradient-to-r from-[#DF3B94]/10 via-rose-50/50 to-white border border-[#DF3B94]/25 rounded-2xl md:rounded-[2rem] p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
                    <div className="flex items-center gap-3.5 sm:gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-[#DF3B94] text-white flex items-center justify-center text-xl shrink-0 shadow-md shadow-[#DF3B94]/20">
                            <Palette className="h-6 w-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-base sm:text-lg font-bold text-stone-900">
                                    ¿Prefieres editar viendo los cambios en tiempo real?
                                </h3>
                                <span className="hidden sm:inline text-[10px] uppercase font-black bg-[#DF3B94] text-white px-2 py-0.5 rounded-full tracking-wider">
                                    Recomendado
                                </span>
                            </div>
                            <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
                                Cambia la plantilla, fotos, dedicatoria, mesas de regalos y colores directamente sobre tu invitación interactiva.
                            </p>
                        </div>
                    </div>
                    <Link
                        to={`/i/${event?.slug || event?.id || id}?edit=1`}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#DF3B94] hover:bg-[#c22e7d] text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md hover:shadow-lg transition-all shrink-0 hover:scale-[1.02] active:scale-95"
                    >
                        <Eye className="h-4 w-4" />
                        <span>Abrir Editor en Vivo</span>
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>

                {/* ── TAB 1: ESTILO VISUAL ── */}
                {activeTab === 'estilo' && (
                    <>
<CollapsibleCard
                    id="template"
                    title="Plantilla de Diseño"
                    subtitle="Selecciona el estilo visual de tu invitación"
                    icon="🎨"
                    activeSection={activeSection}
                    setActiveSection={setActiveSection}
                >
                    {(() => {
                        const effectiveCategory = normalizeEventCategory(event?.event_type, config.theme);
                        const categoryTemplates = getTemplatesForCategory(effectiveCategory, config.theme);
                        const categoryLabel = EVENT_CATEGORY_LABELS[effectiveCategory] || 'Evento';

                        const allTemplateItems = [
                            { id: 'cinematic-motion', label: '🔒 Cinemática Motion (HTML Parallax)', desc: 'Portada fluida responsive, efectos parallax, partículas en Canvas y tipografía de oro', icon: '🎬' },
                            { id: 'classic', label: 'Clásica Atemporal', desc: 'Fondo marfil, ornamentos dorados y tipografía con serifa atemporal', icon: '🏛️' },
                            { id: 'classic-elegance-pro', label: 'Clásica Atemporal Pro', desc: 'Editorial oscuro — negro profundo, oro intenso y portada inmersiva', icon: '👑' },
                            { id: 'modern-minimalist', label: 'Moderna Minimalista', desc: 'Líneas limpias, tipografía contemporánea y sobriedad monocromática', icon: '🖤' },
                            { id: 'split-screen', label: 'Vanguardia Dividida', desc: 'Contraste moderno a pantalla dividida y tonos azules', icon: '🌓' },
                            { id: 'magazine', label: 'Estilo Editorial', desc: 'Estilo portada de revista de moda, tipografía audaz y alto impacto', icon: '📖' },
                            { id: 'romantic-botanical', label: 'Elegancia Floral', desc: 'Ilustraciones botánicas, verde bosque y rosas empolvados', icon: '🌿' },
                            { id: 'floral-symmetry', label: 'Simetría Floral', desc: 'Marcos simétricos con ornamentos botánicos y eucalipto', icon: '🌸' },
                            { id: 'neon-glow', label: 'Fiesta Neón', desc: 'Luces de neón vibrantes sobre fondo nocturno ultramoderno', icon: '🪩' },
                            { id: 'luxury-gold', label: 'Lujo Metálico', desc: 'Destellos metálicos dorados sobre fondo oscuro para galas', icon: '💎' },
                            { id: 'passport', label: 'Pase de Abordaje', desc: 'Temática de pasaporte y viaje para bodas destino y escapadas', icon: '✈️' },
                            { id: 'polaroid-vintage', label: 'Retro Fotográfico', desc: 'Fotografías de estilo instantáneo y nostálgico con marcos sepia', icon: '📸' },
                            { id: 'whimsical-kids', label: 'Fantasía Infantil', desc: 'Colores alegres, pasteles brillantes e ilustraciones para peques', icon: '🎈' },
                            { id: 'kids-farm', label: 'Zoológico Aventura', desc: 'Expedición salvaje con león, jirafa, monito travieso, hojas de la selva y estilo safari para peques', icon: '🦁' },
                            { id: 'gamer-party', label: 'Gamer Party', desc: 'Nivel arcade retro con control neón, luces RGB, fuentes 8-bit y atmósfera de videojuego', icon: '🎮' },
                            { id: 'pixel-craft', label: 'Mundo Píxel (Minecraft)', desc: 'Aventura de bloques cúbicos con Creeper, pastel con velas, banderines y estética voxel', icon: '🟩' },
                            { id: 'rainbow-pop', label: 'Rainbow Pop', desc: 'Letras burbuja multicolor, confetti pastel, tarjetas festivas con bordes celestes', icon: '🌈' },
                            { id: 'astronauta', label: 'Astronauta', desc: 'Cumpleaños espacial en acuarela: cielo nocturno, cohete, luna y arcos con línea punteada', icon: '🚀' },
                            { id: 'nube-de-miel', label: 'Nube de Miel', desc: 'Editorial tierno en azul marino, cielo y miel, con capítulos e ilustraciones propias', icon: '🐑' },
                            { id: 'sirenita', label: 'Sirenita', desc: 'Cumpleaños de niña bajo el mar: acuarela pastel, cola de sirena, listón lila y concha', icon: '🧜‍♀️' },
                            { id: 'gotico-suave', label: 'Gótico Suave', desc: 'Collage gótico: damasco, sobre negro con flores oscuras, marcos barrocos y carmesí', icon: '🖤' },
                            { id: 'lacre-rojo', label: 'Lacre Rojo', desc: 'Editorial en blanco y negro con un solo acento: el sello de lacre rojo', icon: '❤️' },
                            { id: 'bodegon-nocturno', label: 'Bodegón Nocturno', desc: 'Lujo clásico: papel de algodón sobre pintura floral oscura, caligrafía y sello dorado', icon: '🥀' },
                            { id: 'unicornio', label: 'Unicornio', desc: 'Cumpleaños de niña en acuarela pastel: unicornio, pastel arcoíris y estrellas, con parallax', icon: '🦄' },
                            { id: 'castillo', label: 'Castillo de Princesa', desc: 'Cumpleaños de princesa: castillo rosa, marco dorado, corona y carroza, con parallax', icon: '🏰' },
                            { id: 'arcoiris', label: 'Arcoíris Kawaii', desc: 'Cumpleaños kawaii: arcoíris acolchado, nubes con carita, globos y flores, con parallax', icon: '🌈' },
                            { id: 'convivio', label: 'Convivio Pastel', desc: 'Cumpleaños pastel: banderines, pastel con velitas, cupcake y regalos, con parallax', icon: '🎂' },
                            { id: 'juguetes', label: 'Mis Primeros Juguetes', desc: 'Cumpleaños de colores primarios: jirafa, cubos ABC, crayolas, globos y pelotas, con parallax', icon: '🧸' },
                            { id: 'capibaras', label: 'Capibaras', desc: 'Cumpleaños kawaii con capibaras, arcoíris, banderines dorados y diamantina, con parallax', icon: '🐹' },
                            { id: 'perritos', label: 'Perritos Salchicha', desc: 'Cumpleaños con perritos salchicha en acuarela, cuadros amarillos, huesitos y huellitas, con parallax', icon: '🐶' },
                            { id: 'mariposas', label: 'Mariposas y Flores', desc: 'Cumpleaños de niña con marco de flores, mariposas brillantes y pastel de dulces, con parallax', icon: '🦋' },
                            { id: 'globos3d', label: 'Globos 3D', desc: 'Globos y nubes 3D en azul y rosa, pastel y pedestal; ideal para cumpleaños o revelación de sexo, con parallax', icon: '🎈' },
                            { id: 'piloto', label: 'Pequeño Piloto', desc: 'Cumpleaños de aviador vintage: avión, globos aerostáticos y cielo nocturno dorado, con parallax', icon: '✈️' },
                            { id: 'babyshower', label: 'Baby Shower Nubes', desc: 'Baby shower 3D tierno: osito, elefantito, luna dormida y nubes en azul y crema, con parallax', icon: '🧸' },
                            { id: 'bomberos', label: 'Bomberos', desc: 'Cumpleaños de bomberos: camión rojo, escudo con la edad, escalera y pared de ladrillo, con parallax', icon: '🚒' },
                            { id: 'policias', label: 'Policías', desc: 'Cumpleaños de policías en acuarela: patrulla, helicóptero, estación y perrito, con parallax', icon: '🚓' },
                            { id: 'hadas', label: 'Jardín de Hadas', desc: 'Cumpleaños de hadas en acuarela: casita de pétalos, hadas, hongos y mariposas, con parallax', icon: '🧚' },
                            { id: 'hadita', label: 'Hadita Mágica 3D', desc: 'Primer añito de niña en 3D con diamantina: bebé hada, corona con la edad y mariposas de cristal, con parallax', icon: '🦋' },
                            { id: 'pase-abordar', label: 'Pase de Abordar', desc: 'Boda destino: boleto de avión en navy y marfil, globo terráqueo, matasellos y avión que vuela con el parallax', icon: '✈️' },
                            { id: 'sobre-marino', label: 'Sobre Azul Marino', desc: 'Sobre azul marino con sello de cera dorado, flores de papel navy y blancas y aro dorado, con parallax', icon: '💌' },
                            { id: 'terciopelo-vino', label: 'Terciopelo Vino', desc: 'Boda en vino: cortinas de terciopelo, rosas vino y blancas, papel rasgado y foto a sangre, con parallax', icon: '🥀' },
                            { id: 'azul-acuarela', label: 'Azul Acuarela', desc: 'Boda en acuarela azul polvo: flores pintadas, sello de cera azul y accesos rápidos con íconos, con parallax', icon: '💙' },
                            { id: 'editorial-bn', label: 'Editorial B&N', desc: 'Boda editorial en blanco y negro: foto a sangre, tipografía de revista y secciones negras y blancas, con parallax', icon: '🖤' },
                            { id: 'rosas-noche', label: 'Rosas Blancas de Noche', desc: 'Boda de noche en jardín: rosas blancas, marco ornamentado marfil con calendario y guirnalda, con parallax', icon: '🤍' },
                            { id: 'salvia-eucalipto', label: 'Verde Salvia', desc: 'Boda en acuarela verde salvia: eucalipto, monograma con iniciales, foto con borde rasgado y nombres en caligrafía, con parallax', icon: '🌿' },
                            { id: 'olivo', label: 'Olivo Editorial', desc: 'Olivo editorial: portada con foto, cinta con datos, historia en marco de etiqueta, collage, frase en franja olivo y preguntas frecuentes', icon: '🫒' },
                            { id: 'rosas', label: 'Rosas de Terciopelo', desc: 'Rosas de terciopelo: sobre vino con sello de rosa, libro antiguo que se abre, rosas pintadas a mano, damasco y jaula dorada para confirmar', icon: '🌹' },
                            { id: 'hacienda', label: 'Hacienda Bugambilia', desc: 'Hacienda mexicana: sobre y portón que se abren, arcos de cantera, bugambilias, talavera, íconos ilustrados y buzón para confirmar', icon: '🌺' },
                            { id: 'malva-empolvado', label: 'Rosa Empolvado', desc: 'Boda en rosa empolvado: flores en acuarela malva, foto con ola dorada y cuenta regresiva en cajitas, con parallax', icon: '🌸' },
                            { id: 'dulcelandia', label: 'Dulcelandia 3D', desc: 'Mundo de dulces en 3D: castillo de betún, osito de gomita, paletas y galleta con moño, con parallax', icon: '🍭' },
                            { id: 'tienda-dulces', label: 'Tienda de Dulces', desc: 'Tienda de dulces 3D en lila: paletas, máquina de chicles, cupcake y frasco alrededor de la tarjeta', icon: '🍬' },
                            { id: 'pueblo-papel', label: 'Pueblo de Papel', desc: 'Navidad en papel recortado: pueblito, pinos y colinas nevadas en capas con estrella dorada, con parallax', icon: '🏘️' },
                            { id: 'bordado-lujo', label: 'Bordado de Lujo', desc: 'Navidad de lujo bordada: esferas que se mecen, guirnalda y nochebuenas sobre lino, con parallax', icon: '🎄' },
                            { id: 'epoca-bonita', label: 'La Época Más Bonita', desc: 'Navidad en acuarela: moños, esfera de vidrio, galleta, vela, regalo kraft y chocolate caliente, con parallax', icon: '🎁' },
                            { id: 'noche-velas', label: 'Noche de Velas', desc: 'Navidad elegante de noche: árbol con luces, farol con vela y esferas rojas y doradas, con parallax', icon: '🕯️' },
                            { id: 'posada-mexicana', label: 'Posada Mexicana', desc: 'Posada mexicana: piñata de picos, nochebuenas, jarrito de ponche, regalos y esferas sobre rojo con estrellas, con parallax', icon: '🪅' },
                            { id: 'posada-linea', label: 'Posada de Línea', desc: 'Posada clásica: tarjeta marfil sobre verde, nochebuenas e íconos de línea roja (piñata, ponche, suéter)', icon: '⭐' },
                            { id: 'cuadros-escoceses', label: 'Cuadros Escoceses', desc: 'Fiesta navideña retro: tartán rojo y verde, tarjeta con costura y Santa en línea roja dentro de una taza de chocolate', icon: '🎅' },
                            { id: 'rayas-rojas', label: 'Rayas Rojas', desc: 'Navidad elegante: marco de rayas rojas y pino en acuarela con moños', icon: '🎀' },
                            { id: 'holly-jolly', label: 'Holly Jolly Vintage', desc: 'Fiesta navideña estilo cartel antiguo: rayas rojas, filigranas victorianas y acebo', icon: '🎄' },
                            { id: 'casita-nevada', label: 'Casita Nevada', desc: 'Navidad en acuarela: casita nevada con pinos decorados y franja de acebo con moras', icon: '🏡' },
                            { id: 'brindis-oro', label: 'Brindis de Oro', desc: 'Fin de año de lujo: copas brindando, serpentinas, mármol negro y el año en neón dorado, con parallax', icon: '🥂' },
                            { id: 'globos-champana', label: 'Globos de Champaña', desc: 'Fiesta de año nuevo: globos con diamantina que flotan y botella de champaña explotando, con parallax', icon: '🍾' },
                            { id: 'noche-disco', label: 'Noche Disco', desc: 'Fin de año disco: bola de espejos, moño negro de satín, estrellas plateadas y tacón con copa, con parallax', icon: '🪩' },
                            { id: 'cena-gala', label: 'Cena de Gala', desc: 'Cena de fin de año de empresa: mesa con velas, plumas de diamantina dorada y una línea de luz, con parallax', icon: '✨' },
                            { id: 'cierre-brillante', label: 'Cierre Brillante', desc: 'Cierre de año de empresa: brindis con vasos de cristal, hojuelas de oro y lentejuelas, con parallax', icon: '🥃' },
                            { id: 'perlas-champana', label: 'Perlas y Champaña', desc: 'Año nuevo elegante y luminoso: globos perla y champaña, florero de nube y torre de copas, con parallax', icon: '🎈' },
                            { id: 'soiree-deco', label: 'Soirée Art Déco', desc: 'Soirée de año nuevo Art Déco: hexágono dorado y rayas sobre azul marino', icon: '🔷' },
                            { id: 'esmoquin', label: 'Esmoquin', desc: 'Gala de fin de año de etiqueta: esmoquin con moño, botones y pañuelo en blanco y negro', icon: '🎩' },
                            { id: 'fuegos-plata', label: 'Fuegos de Plata', desc: 'Cena de fin de año en negro y plata: fuegos artificiales, estrellas y botella en línea', icon: '🎆' },
                            { id: 'arco-dorado', label: 'Arco Dorado', desc: 'Fin de año clásico: arco con flores de línea dorada sobre negro', icon: '🌙' },
                            { id: 'brillo-oro', label: 'Brillo y Oro', desc: 'Año nuevo minimalista: diamantina champaña arriba y papel rasgado con filo dorado', icon: '💫' },
                            { id: 'monos-rojos', label: 'Moños Rojos', desc: 'Cena de año nuevo sencilla y elegante: listones rojos en las esquinas', icon: '🎀' },
                            { id: 'mesa-nochevieja', label: 'Mesa de Nochevieja', desc: 'Nochevieja en casa: mantel de cuadros, tarjeta ondulada con moño y copa de ¡Salud!', icon: '🍷' },
                            { id: 'anturio-vino', label: 'Anturio Vino', desc: 'Collage flat lay en vino, papel rasgado y oro, con sello de cera y anturios', icon: '🍷' },
                            { id: 'dinosaurios', label: 'Dinosaurios', desc: 'Cumpleaños con dinos en ilustración plana pastel: T-rex, volcán, huevo y hojas tropicales', icon: '🦖' },
                            { id: 'lirio-vainilla', label: 'Lirio Vainilla', desc: 'Estilo flat lay: sobre con lirios, tarjetas de papel y sello de cera en tonos salvia', icon: '🤍' },
                            { id: 'collage', label: 'Collage Elegante', desc: 'Composición dinámica de fotos inolvidables y tonos tierra cálidos', icon: '🖼️' }
                        ];

                        const privateUnlock = new URLSearchParams(window.location.search).get('tema');
                        if (privateUnlock === 'dulce-espera' || privateUnlock === 'dulce-espera-matias' || config.theme === 'dulce-espera') {
                            allTemplateItems.unshift({ id: 'dulce-espera', label: 'Dulce Espera · Matías (privada)', desc: 'Baby Posada de Matías: sobre que se abre, polvo de estrellas, nacimiento animado y música', icon: '⭐' });
                        }
                        const displayedTemplates = templateViewFilter === 'all'
                            ? allTemplateItems
                            : allTemplateItems.filter(item => categoryTemplates.some(ct => ct.id === item.id) || item.id === config.theme || item.id === 'dulce-espera');

                        return (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-stone-100">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-bold text-stone-700">Filtro de estilo:</span>
                                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#DF3B94]/10 text-[#DF3B94] font-bold">
                                            {categoryLabel}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-xl text-xs font-semibold">
                                        <button
                                            type="button"
                                            onClick={() => setTemplateViewFilter('recommended')}
                                            className={`px-3 py-1 rounded-lg transition-all ${
                                                templateViewFilter === 'recommended'
                                                    ? 'bg-white text-[#1B2E1D] shadow-sm font-bold'
                                                    : 'text-stone-500 hover:text-stone-800'
                                            }`}
                                        >
                                            Recomendadas ({categoryTemplates.length})
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setTemplateViewFilter('all')}
                                            className={`px-3 py-1 rounded-lg transition-all ${
                                                templateViewFilter === 'all'
                                                    ? 'bg-white text-[#1B2E1D] shadow-sm font-bold'
                                                    : 'text-stone-500 hover:text-stone-800'
                                            }`}
                                        >
                                            🌐 Todas ({allTemplateItems.length})
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                                    {displayedTemplates.map((item) => (
                                        <button
                                            key={item.id}
                                            onClick={() => {
                                                // Plantillas Concierge: solo con plan Concierge
                                                if (isProOnlyTemplate(item.id) && (config.plan || 'clasico').toLowerCase() === 'clasico') {
                                                    toast.error('Esta plantilla tiene efectos animados y requiere plan Premium o superior.');
                                                    return;
                                                }
                                                if (isConciergeTemplate(item.id) && (config.plan || '').toLowerCase() !== 'concierge') {
                                                    toast.error('Esta plantilla es exclusiva del plan Concierge. Escríbenos para activarlo.');
                                                    return;
                                                }
                                                const profile = THEME_PRESET_PROFILES[item.id] || THEME_PRESET_PROFILES.classic;
                                                const syncedPhotos = syncHeroPhotoForNewTheme(config, item.id);
                                                setConfig({
                                                    ...config,
                                                    ...syncedPhotos,
                                                    theme: item.id,
                                                    primaryColor: profile.primaryColor,
                                                    accentColor: profile.accentColor,
                                                    cardBgColor: profile.cardBgColor,
                                                    heroTextColor: profile.heroTextColor,
                                                    heroBgColor: profile.heroBgColor,
                                                    buttonColor: profile.primaryColor,
                                                    typographyPreset: profile.typographyPreset
                                                });
                                            }}
                                            className={`group relative p-5 md:p-6 rounded-2xl md:rounded-[2rem] border-2 transition-all text-left overflow-hidden flex flex-col justify-between ${
                                                (config.theme || 'classic') === item.id
                                                    ? 'border-[#DF3B94] bg-[#DF3B94]/5 shadow-lg ring-2 ring-[#DF3B94]/20'
                                                    : 'border-stone-100 hover:border-stone-300 bg-white hover:shadow-md'
                                            }`}
                                        >
                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-2xl">{item.icon}</span>
                                                    <div className={`h-5 w-5 rounded-full border-2 flex items-center justify-center transition-all ${
                                                        (config.theme || 'classic') === item.id ? 'border-[#DF3B94] bg-[#DF3B94]' : 'border-stone-200'
                                                    }`}>
                                                        {(config.theme || 'classic') === item.id && <div className="h-2 w-2 rounded-full bg-white" />}
                                                    </div>
                                                </div>
                                                <div>
                                                    <h4 className="text-sm font-bold text-[#1B2E1D]">{item.label}</h4>
                                                    <p className="text-[11px] text-stone-500 font-light mt-1 leading-relaxed">{item.desc}</p>
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        );
                    })()}
                </CollapsibleCard>

<CollapsibleCard
                    id="palette"
                    title="Identidad Visual"
                    subtitle="Colores maestros y atmósfera"
                    icon="🎨"
                    activeSection={activeSection}
                    setActiveSection={setActiveSection}
                >
                    <div className="space-y-10 md:space-y-12">
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                            {/* Hero text color */}
                            <div className="space-y-3">
                                <label className="text-[9px] md:text-[10px] uppercase font-black tracking-widest text-stone-400">Texto Portada</label>
                                <div className="flex items-center gap-2 md:gap-3 bg-stone-50/50 p-2 md:p-3 rounded-xl md:rounded-2xl shadow-inner border border-stone-100/50">
                                    <input
                                        type="color"
                                        value={config.heroTextColor}
                                        onChange={(e) => setConfig({ ...config, heroTextColor: e.target.value })}
                                        className="h-10 w-12 md:h-12 md:w-16 rounded-lg md:rounded-xl cursor-pointer bg-transparent border-0 p-0 flex-shrink-0"
                                    />
                                    <span className="font-mono text-[10px] text-stone-500 uppercase">{config.heroTextColor}</span>
                                </div>
                            </div>

                            {/* Accent color */}
                            <div className="space-y-3">
                                <label className="text-[9px] md:text-[10px] uppercase font-black tracking-widest text-stone-400">Acentos</label>
                                <div className="flex items-center gap-2 md:gap-3 bg-stone-50/50 p-2 md:p-3 rounded-xl md:rounded-2xl shadow-inner border border-stone-100/50">
                                    <input
                                        type="color"
                                        value={config.accentColor}
                                        onChange={(e) => setConfig({ ...config, accentColor: e.target.value })}
                                        className="h-10 w-12 md:h-12 md:w-16 rounded-lg md:rounded-xl cursor-pointer bg-transparent border-0 p-0 flex-shrink-0"
                                    />
                                    <span className="font-mono text-[10px] text-stone-500 uppercase">{config.accentColor}</span>
                                </div>
                            </div>

                            {/* Card background color */}
                            <div className="space-y-3">
                                <label className="text-[9px] md:text-[10px] uppercase font-black tracking-widest text-stone-400">Tarjetas</label>
                                <div className="flex items-center gap-2 md:gap-3 bg-stone-50/50 p-2 md:p-3 rounded-xl md:rounded-2xl shadow-inner border border-stone-100/50">
                                    <input
                                        type="color"
                                        value={config.cardBgColor}
                                        onChange={(e) => setConfig({ ...config, cardBgColor: e.target.value })}
                                        className="h-10 w-12 md:h-12 md:w-16 rounded-lg md:rounded-xl cursor-pointer bg-transparent border-0 p-0 flex-shrink-0"
                                    />
                                    <span className="font-mono text-[10px] text-stone-500 uppercase">{config.cardBgColor}</span>
                                </div>
                            </div>

                            {/* Button color */}
                            <div className="space-y-3">
                                <label className="text-[9px] md:text-[10px] uppercase font-black tracking-widest text-stone-400">Botones</label>
                                <div className="flex items-center gap-2 md:gap-3 bg-stone-50/50 p-2 md:p-3 rounded-xl md:rounded-2xl shadow-inner border border-stone-100/50">
                                    <input
                                        type="color"
                                        value={config.buttonColor}
                                        onChange={(e) => setConfig({ ...config, buttonColor: e.target.value, primaryColor: e.target.value })}
                                        className="h-10 w-12 md:h-12 md:w-16 rounded-lg md:rounded-xl cursor-pointer bg-transparent border-0 p-0 flex-shrink-0"
                                    />
                                    <span className="font-mono text-[10px] text-stone-500 uppercase">{config.buttonColor}</span>
                                </div>
                            </div>
                        </div>

                        {/* Hero Background Color */}
                        <div className="space-y-5 pt-8 md:pt-10 border-t border-stone-50">
                            <label className="text-[10px] md:text-[11px] uppercase font-black tracking-[0.2em] text-stone-800 pl-1">Fondo de Portada (Layer Back)</label>
                            <div className="flex flex-col md:flex-row items-center gap-6 p-6 bg-stone-50/30 rounded-[2rem] border border-stone-100/50">
                                <div className="h-20 w-full md:w-24 rounded-[1.5rem] border-4 border-white shadow-xl overflow-hidden relative" style={{ backgroundColor: config.heroBgColor || '#1B2E1D' }}>
                                    <input
                                        type="color"
                                        value={config.heroBgColor || '#1B2E1D'}
                                        onChange={(e) => {
                                            const newColor = e.target.value;
                                            setConfig({ ...config, heroBgColor: newColor, hero_bg_color: newColor });
                                        }}
                                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                    />
                                </div>
                                <div className="text-center md:text-left">
                                    <p className="text-[10px] md:text-xs text-stone-400 leading-relaxed font-medium">Este tono define la elegancia visual cuando la imagen de portada aún no ha cargado o en transiciones premium.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </CollapsibleCard>

<CollapsibleCard
                    id="typography"
                    title="Tipografía"
                    subtitle="El carácter de tu evento"
                    icon="🖋️"
                    activeSection={activeSection}
                    setActiveSection={setActiveSection}
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                        {(Object.entries(TYPOGRAPHY_PRESETS) as [keyof typeof TYPOGRAPHY_PRESETS, any][]).map(([key, preset]) => (
                            <button
                                key={key}
                                onClick={() => setConfig({ ...config, typographyPreset: key })}
                                className={`group relative p-5 md:p-8 rounded-2xl md:rounded-[2rem] border-2 transition-all text-left overflow-hidden ${
                                    config.typographyPreset === key
                                        ? 'border-[#1B2E1D] bg-[#1B2E1D]/5'
                                        : 'border-stone-50 hover:border-stone-200 bg-stone-50/20'
                                }`}
                            >
                                <div className="relative z-10">
                                    <p className={`text-[8px] md:text-[9px] uppercase font-black tracking-[0.2em] mb-4 md:mb-6 ${config.typographyPreset === key ? 'text-[#1B2E1D]' : 'text-stone-300'}`}>{preset.label}</p>
                                    <div className="space-y-1 md:space-y-2 mb-6 md:mb-8">
                                        <p style={{ fontFamily: preset.serif }} className="text-2xl md:text-4xl leading-none text-[#1B2E1D]">{preset.preview}</p>
                                        <p style={{ fontFamily: preset.sans }} className="text-[10px] md:text-xs text-stone-400 font-light leading-relaxed">{preset.desc}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className={`h-4 w-4 md:h-5 md:w-5 rounded-full border-2 flex items-center justify-center transition-all ${
                                            config.typographyPreset === key ? 'border-[#1B2E1D] bg-[#1B2E1D] scale-110' : 'border-stone-200'
                                        }`}>
                                            {config.typographyPreset === key && <div className="h-1.5 w-1.5 md:h-2 md:w-2 rounded-full bg-white" />}
                                        </div>
                                        <span className={`text-[8px] md:text-[9px] font-black uppercase tracking-widest ${config.typographyPreset === key ? 'text-[#1B2E1D]' : 'text-stone-300'}`}>Seleccionar</span>
                                    </div>
                                </div>
                                <span className="absolute -right-4 -bottom-4 text-6xl md:text-8xl font-serif opacity-[0.03] select-none group-hover:scale-110 group-hover:rotate-6 transition-all duration-700" style={{ fontFamily: preset.serif }}>Aa</span>
                            </button>
                        ))}
                    </div>
                </CollapsibleCard>

                {/* Card Música de Fondo */}
                {(() => {
                    const hasMusicAccess = hasFeature('background_music');
                    const upgradePlan = getUpgradePlan('background_music') || 'Premium';

                    return (
                        <CollapsibleCard
                            id="music"
                            title="Música de Fondo"
                            subtitle={!hasMusicAccess ? `Disponible en ${upgradePlan}` : (config.musicUrl ? "Pista de audio configurada" : "Sin música de fondo")}
                            icon="🎵"
                            activeSection={activeSection}
                            setActiveSection={setActiveSection}
                        >
                            {!hasMusicAccess ? (
                                <div className="p-6 text-center space-y-4 bg-stone-50/60 rounded-2xl border border-dashed border-stone-200">
                                    <div className="h-12 w-12 rounded-full bg-amber-50 border border-amber-200/60 flex items-center justify-center mx-auto text-amber-600">
                                        <Crown className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-bold text-stone-800">Música de fondo en tu invitación</h4>
                                        <p className="text-xs text-stone-500 max-w-sm mx-auto mt-1">
                                            Sorprende a tus invitados con una experiencia inmersiva que reproduce su canción favorita o de nuestra biblioteca al abrir la invitación.
                                        </p>
                                    </div>
                                    <div className="pt-2">
                                        <Link
                                            to={event?.id ? `/dashboard/checkout?eventId=${event.id}&plan=pro` : '/planes'}
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B2E1D] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#2A432D] shadow-sm transition-all"
                                        >
                                            <Crown className="h-3.5 w-3.5 text-amber-300" />
                                            <span>Disponible desde Plan {upgradePlan}</span>
                                        </Link>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-5">
                                    {/* Selector de fuente: Pestañas */}
                                    <div className="flex p-1 bg-stone-100 rounded-2xl gap-1">
                                        <button
                                            type="button"
                                            onClick={() => setMusicSource('library')}
                                            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                                musicSource === 'library'
                                                    ? 'bg-white text-[#1B2E1D] shadow-sm'
                                                    : 'text-stone-500 hover:text-stone-800'
                                            }`}
                                        >
                                            <Music className="h-3.5 w-3.5" />
                                            <span>Biblioteca</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setMusicSource('upload')}
                                            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                                musicSource === 'upload'
                                                    ? 'bg-white text-[#1B2E1D] shadow-sm'
                                                    : 'text-stone-500 hover:text-stone-800'
                                            }`}
                                        >
                                            <Upload className="h-3.5 w-3.5" />
                                            <span>Subir MP3</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setMusicSource('link')}
                                            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                                musicSource === 'link'
                                                    ? 'bg-white text-[#1B2E1D] shadow-sm'
                                                    : 'text-stone-500 hover:text-stone-800'
                                            }`}
                                        >
                                            <Link2 className="h-3.5 w-3.5" />
                                            <span>Enlace</span>
                                        </button>
                                    </div>

                                    {/* Fuente A: Biblioteca de pistas */}
                                    {musicSource === 'library' && (
                                        <div className="space-y-3">
                                            <p className="text-[11px] text-stone-500">
                                                Selecciona una canción libre de regalías para tu celebración:
                                            </p>
                                            <div className="grid gap-2 max-h-72 overflow-y-auto pr-1">
                                                {MUSIC_LIBRARY.map((track) => {
                                                    const isSelected = config.musicUrl === track.url;
                                                    return (
                                                        <div
                                                            key={track.id}
                                                            className={`p-3 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                                                                isSelected
                                                                    ? 'bg-[#1B2E1D]/5 border-[#1B2E1D] shadow-sm'
                                                                    : 'bg-stone-50/50 border-stone-100 hover:border-stone-200 hover:bg-stone-50'
                                                            }`}
                                                        >
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center gap-2">
                                                                    <p className="text-xs font-bold text-stone-800 truncate">{track.name}</p>
                                                                    {isSelected && (
                                                                        <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                                                                            <Check className="h-2.5 w-2.5" /> Activa
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <p className="text-[10px] text-stone-400">{track.category}</p>
                                                            </div>

                                                            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                                                                <audio controls src={track.url} className="h-7 w-36 sm:w-44" preload="none" />
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setConfig(prev => ({ ...prev, musicUrl: track.url }))}
                                                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                                                                        isSelected
                                                                            ? 'bg-[#1B2E1D] text-white shadow-sm'
                                                                            : 'bg-white border border-stone-200 text-stone-700 hover:border-stone-300'
                                                                    }`}
                                                                >
                                                                    {isSelected ? 'Elegida' : 'Elegir'}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {/* Fuente B: Subir archivo MP3 */}
                                    {musicSource === 'upload' && (
                                        <div className="space-y-3">
                                            <p className="text-[11px] text-stone-500">
                                                Sube tu archivo de audio personalizado en formato MP3, WAV, OGG o M4A (máximo 5MB):
                                            </p>
                                            <label className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-2xl cursor-pointer transition-all ${
                                                uploadingMusic
                                                    ? 'bg-stone-50 border-stone-300 opacity-60 pointer-events-none'
                                                    : 'border-stone-200 bg-stone-50/40 hover:bg-stone-50 hover:border-[#DF3B94]/40'
                                            }`}>
                                                <input
                                                    type="file"
                                                    accept="audio/mp3,audio/mpeg,audio/wav,audio/ogg,audio/aac,audio/m4a"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0];
                                                        if (file) handleMusicUpload(file);
                                                    }}
                                                    disabled={uploadingMusic}
                                                    className="hidden"
                                                />
                                                <div className="h-10 w-10 rounded-full bg-white shadow-sm flex items-center justify-center text-stone-600 mb-2">
                                                    {uploadingMusic ? <Loader2 className="h-5 w-5 animate-spin text-[#DF3B94]" /> : <Upload className="h-5 w-5" />}
                                                </div>
                                                <span className="text-xs font-bold text-stone-700">
                                                    {uploadingMusic ? 'Subiendo canción a tu evento...' : 'Toca para seleccionar un archivo de audio (≤ 5MB)'}
                                                </span>
                                                <span className="text-[10px] text-stone-400 mt-1">Formatos soportados: MP3, M4A, WAV, OGG</span>
                                            </label>
                                        </div>
                                    )}

                                    {/* Fuente C: Enlace directo */}
                                    {musicSource === 'link' && (
                                        <div className="space-y-3">
                                            <label className="text-[10px] md:text-xs uppercase font-bold tracking-wider text-stone-500">
                                                Enlace directo a archivo MP3 o audio en la web
                                            </label>
                                            <input
                                                type="url"
                                                placeholder="https://... enlace directo a archivo MP3 o audio"
                                                value={config.musicUrl || ''}
                                                onChange={(e) => setConfig(prev => ({ ...prev, musicUrl: e.target.value }))}
                                                className="w-full p-4 bg-stone-50 border border-stone-200 rounded-2xl text-xs font-mono outline-none focus:ring-2 focus:ring-[#DF3B94]/20 focus:border-[#DF3B94]"
                                            />
                                        </div>
                                    )}

                                    {/* Preview activo común a las 3 opciones */}
                                    {config.musicUrl && (
                                        <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200/60 space-y-3 mt-4">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] uppercase font-black tracking-widest text-emerald-800 flex items-center gap-1.5">
                                                    <Music className="h-3.5 w-3.5 text-emerald-600" />
                                                    Pista de audio configurada
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setConfig(prev => ({ ...prev, musicUrl: '' }))}
                                                    className="text-[10px] text-stone-400 hover:text-red-500 font-bold uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer"
                                                    title="Quitar música"
                                                >
                                                    <Trash2 className="h-3 w-3" /> Quitar
                                                </button>
                                            </div>
                                            <audio controls src={config.musicUrl} className="w-full h-8" preload="none" />
                                            <p className="text-[10px] text-stone-500">
                                                La música comenzará a reproducirse automáticamente al abrir la invitación o al primer toque de pantalla.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </CollapsibleCard>
                    );
                })()}

                <CollapsibleCard
                    id="logo"
                    title="Logo, Monograma o Recinto"
                    subtitle="Identificador visual o fotografía del lugar"
                    icon="🏛️"
                    activeSection={activeSection}
                    setActiveSection={setActiveSection}
                >
                    <div className="space-y-4">
                        <p className="text-xs text-stone-500 font-light">Sube el monograma, iniciales o foto representativa de tu evento.</p>
                        <input
                            ref={logoInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={e => {
                                const f = e.target.files?.[0];
                                if (f) handleLogoUpload(f);
                            }}
                        />
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={() => logoInputRef.current?.click()}
                                disabled={uploading}
                                className="px-5 py-2.5 bg-[#DF3B94] text-white rounded-xl text-xs uppercase font-bold tracking-wider hover:bg-[#C52A7C] transition-all disabled:opacity-50 flex items-center gap-2 shadow-sm cursor-pointer"
                            >
                                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                                {uploading ? 'Subiendo...' : 'Subir Logo / Monograma'}
                            </button>
                            {config.decorativeImage && (
                                <button
                                    type="button"
                                    onClick={() => setConfig(prev => ({ ...prev, decorativeImage: '' }))}
                                    className="px-4 py-2.5 bg-stone-100 hover:bg-rose-50 hover:text-rose-600 text-stone-500 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                >
                                    Quitar
                                </button>
                            )}
                        </div>
                        <div className={"w-full h-44 rounded-2xl border border-stone-100 flex items-center justify-center overflow-hidden relative shadow-inner " + (config.decorativeImage ? 'bg-white' : 'bg-stone-50/20')}>
                            {config.decorativeImage ? (
                                <img src={config.decorativeImage} className="w-full h-full object-contain p-4" alt="Monograma o Recinto" />
                            ) : (
                                <div className="flex flex-col items-center gap-2 opacity-30 text-stone-400">
                                    <MapPin className="h-6 w-6" />
                                    <p className="text-[10px] font-mono">Sin imagen de recinto o logo</p>
                                </div>
                            )}
                        </div>
                    </div>
                </CollapsibleCard>
                    </>
                )}

                {/* ── TAB 2: INFORMACIÓN ESENCIAL ── */}
                {activeTab === 'esenciales' && (
                    <>
                <CollapsibleCard
                    id="hero_welcome"
                    title="Portada y Bienvenida"
                    subtitle="Foto principal y dedicatoria"
                    icon="🖼️"
                    activeSection={activeSection}
                    setActiveSection={setActiveSection}
                >
                    <div className="space-y-8">
                        <div className="space-y-4">
                            <label className="text-[10px] uppercase font-black tracking-[0.2em] text-stone-800 pl-1">Foto Principal de Portada</label>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={e => {
                                    const f = e.target.files?.[0];
                                    if (f) handleImageUpload(f);
                                }}
                            />

                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={uploading}
                                    className="px-6 py-3 bg-[#DF3B94] text-white rounded-2xl text-xs font-bold uppercase tracking-wider hover:bg-[#C52A7C] transition-all disabled:opacity-50 flex items-center gap-2 shadow-md cursor-pointer"
                                >
                                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                                    {uploading ? 'Subiendo...' : 'Cambiar Foto de Portada'}
                                </button>
                            </div>

                            <div className={"w-full h-52 md:h-64 rounded-2xl border border-stone-100 flex items-center justify-center overflow-hidden relative shadow-inner " + (config.heroImage ? 'bg-stone-900' : 'bg-stone-50/50')}>
                                {config.heroImage ? (
                                    <>
                                        <img src={config.heroImage} className="w-full h-full object-cover opacity-90" alt="Portada" />
                                        <button
                                            type="button"
                                            onClick={() => setConfig(prev => ({ ...prev, heroImage: '' }))}
                                            className="absolute top-3 right-3 bg-black/60 hover:bg-rose-600 text-white rounded-full p-2 transition-all shadow-md cursor-pointer"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    </>
                                ) : (
                                    <div className="flex flex-col items-center gap-2 text-stone-300">
                                        <ImageIcon className="h-8 w-8 text-stone-300" />
                                        <p className="text-xs text-stone-400">Sin foto de portada cargada</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-4 pt-6 border-t border-stone-100">
                            <label className="text-[10px] uppercase font-black tracking-[0.2em] text-stone-800 pl-1">Subtítulo (Ej. 70 Años / Nuestra Boda)</label>
                            <input
                                type="text"
                                placeholder="Escribe algo elegante..."
                                value={config.welcomeSubtitle}
                                onChange={(e) => setConfig({ ...config, welcomeSubtitle: e.target.value })}
                                className="w-full bg-stone-50/50 px-6 md:px-8 py-4 md:py-5 rounded-xl md:rounded-2xl border-none shadow-inner text-stone-800 text-base md:text-lg font-sans focus:ring-2 focus:ring-[#DF3B94]/20 outline-none transition-all"
                            />
                        </div>
                        
                        <div className="space-y-4">
                            <label className="text-[10px] uppercase font-black tracking-[0.2em] text-stone-800 pl-1">Cuerpo del Mensaje / Dedicatoria</label>
                            <textarea
                                placeholder="Te invitamos a ser parte de este momento..."
                                value={config.welcomeMessage}
                                onChange={(e) => setConfig({ ...config, welcomeMessage: e.target.value })}
                                rows={5}
                                className="w-full bg-stone-50/50 px-6 md:px-8 py-5 md:py-6 rounded-[1.5rem] border-none shadow-inner resize-none text-stone-700 font-sans text-sm md:text-base leading-relaxed focus:ring-2 focus:ring-[#DF3B94]/20 outline-none transition-all"
                            />
                        </div>
                    </div>
                </CollapsibleCard>

<CollapsibleCard
                    id="logistics"
                    title="Ceremonia y Logística"
                    subtitle="Ubicación y detalles clave"
                    icon="⛪"
                    activeSection={activeSection}
                    setActiveSection={setActiveSection}
                >
                    <div className="space-y-8 md:space-y-10">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div className="space-y-3">
                                <label className="text-[10px] uppercase font-black tracking-widest text-stone-400 pl-1">Nombre del Lugar</label>
                                <input
                                    type="text"
                                    value={config.misa_name}
                                    onChange={(e) => setConfig({ ...config, misa_name: e.target.value })}
                                    className="w-full bg-stone-50/50 px-6 py-4 rounded-xl md:rounded-2xl border-none shadow-inner text-stone-800 text-sm focus:ring-2 focus:ring-[#1B2E1D]/5 outline-none transition-all"
                                    placeholder="Ej. Parroquia de San Juan"
                                />
                            </div>
                            <div className="space-y-3">
                                <label className="text-[10px] uppercase font-black tracking-widest text-stone-400 pl-1">Código de Vestimenta</label>
                                <select
                                    value={config.dress_code || ''}
                                    onChange={(e) => setConfig({ ...config, dress_code: e.target.value })}
                                    className="w-full bg-stone-50/50 px-6 py-4 rounded-xl md:rounded-2xl border-none shadow-inner text-stone-800 text-sm focus:ring-2 focus:ring-[#1B2E1D]/5 outline-none transition-all cursor-pointer font-medium"
                                >
                                    <option value="">-- Selecciona de la Lista --</option>
                                    <option value="Formal">👔 Formal / Traje Oscuro & Vestido Largo</option>
                                    <option value="Semi-Formal">🍸 Semi-Formal / Cóctel</option>
                                    <option value="Etiqueta Rigurosa">🎩 Etiqueta Rigurosa / Esmoquin & Vestido de Gala</option>
                                    <option value="Guayabera">🏝️ Guayabera / Playa / Clima Cálido</option>
                                    <option value="Casual Elegante">👔 Casual Elegante</option>
                                    <option value="Riguroso Negro (Black Tie)">💃 Riguroso Negro (Black Tie)</option>
                                    <option value="Blanco y Tonos Pastel">🌸 Blanco & Tonos Pastel</option>
                                    <option value="Libre">🎨 Libre / Según la Ocasión</option>
                                    {config.dress_code && !['Formal', 'Semi-Formal', 'Guayabera', 'Casual Elegante', 'Etiqueta Rigurosa', 'Riguroso Negro (Black Tie)', 'Blanco y Tonos Pastel', 'Libre'].includes(config.dress_code) && (
                                        <option value={config.dress_code}>{config.dress_code}</option>
                                    )}
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div className="space-y-3">
                                <label className="text-[10px] uppercase font-black tracking-widest text-stone-400 pl-1">Enlace Google Maps</label>
                                <input
                                    type="url"
                                    value={config.misa_maps_link}
                                    onChange={(e) => setConfig({ ...config, misa_maps_link: e.target.value })}
                                    className="w-full bg-stone-50/50 px-6 py-4 rounded-xl md:rounded-2xl border-none shadow-inner text-[10px] font-mono text-stone-500 focus:ring-2 focus:ring-[#1B2E1D]/5 outline-none transition-all"
                                    placeholder="https://goo.gl/maps/..."
                                />
                            </div>
                            <div className="space-y-3">
                                <label className="text-[10px] uppercase font-black tracking-widest text-stone-400 pl-1">Límite de Confirmación</label>
                                <input
                                    type="date"
                                    value={config.rsvp_deadline}
                                    onChange={(e) => setConfig({ ...config, rsvp_deadline: e.target.value })}
                                    className="w-full bg-stone-50/50 px-6 py-4 rounded-xl md:rounded-2xl border-none shadow-inner text-stone-800 text-sm focus:ring-2 focus:ring-[#1B2E1D]/5 outline-none transition-all"
                                />
                            </div>
                        </div>
                    </div>
                </CollapsibleCard>
                    </>
                )}

                {/* ── TAB 3: MÓDULOS DEL EVENTO ── */}
                {activeTab === 'modulos' && (
                    <>
<CollapsibleCard
                    id="gallery"
                        title="Galería de Fotos"
                        subtitle="Álbum multimedia"
                        icon="📸"
                        activeSection={activeSection}
                        setActiveSection={setActiveSection}
                    isEnabled={config.showGallery}
                    onToggleEnabled={() => setConfig({ ...config, showGallery: !config.showGallery })}
                >
                        <div className="space-y-6">
                            {/* Header de la galería y contadores de límites */}
                            {(() => {
                                const isServerStorageUrl = (url: string) => {
                                    if (!url) return false;
                                    return url.includes('supabase.drapersystems.online') || 
                                           url.includes('supabase.co') || 
                                           url.includes('/storage/v1/object/public/');
                                };
                                const serverCount = config.galleryImages.filter(img => img.url && isServerStorageUrl(img.url)).length;
                                const totalCount = config.galleryImages.length;
                                const canAddServer = serverCount < 10;
                                const canAddTotal = totalCount < 20;

                                return (
                                    <>
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
                                            <div>
                                                <h3 className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.2em] text-[#1B2E1D]">Álbum Visual</h3>
                                                <p className="text-[10px] text-stone-500 mt-0.5">
                                                    Hasta 10 fotos en nuestro servidor y hasta 20 fotos mediante enlace externo.
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (!canAddTotal) {
                                                            toast.error('Límite total alcanzado: máximo 20 fotos por galería.');
                                                            return;
                                                        }
                                                        const url = prompt('Ingresa el enlace externo de la foto (Google Drive, Unsplash, Imgur, etc.):');
                                                        if (!url || !url.trim()) return;
                                                        const cleanUrl = url.trim();
                                                        const newImages = [...(config.galleryImages || []), { url: cleanUrl, caption: '' }];
                                                        setConfig({ ...config, galleryImages: newImages });
                                                        toast.success('Foto añadida por enlace externo.');
                                                    }}
                                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all"
                                                >
                                                    <Link2 className="h-3 w-3 text-stone-500" /> + Enlace Externo
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (!canAddTotal) {
                                                            toast.error('Límite total alcanzado: máximo 20 fotos.');
                                                            return;
                                                        }
                                                        if (!canAddServer) {
                                                            toast.error('Límite en servidor alcanzado (máx. 10 fotos). Agrega fotos mediante "Enlace Externo" (hasta 20).');
                                                            return;
                                                        }
                                                        setConfig({ ...config, galleryImages: [...(config.galleryImages || []), { url: '', caption: '' }] });
                                                    }}
                                                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/10"
                                                >
                                                    <Plus className="h-3 w-3" /> Añadir Foto
                                                </button>
                                            </div>
                                        </div>

                                        {/* Badges indicadores de uso de storage */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                            <div className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-100 text-stone-600">
                                                <div className="flex items-center gap-2">
                                                    <HardDrive className={`h-4 w-4 ${serverCount >= 10 ? 'text-amber-500' : 'text-indigo-600'}`} />
                                                    <span className="text-[10px] font-bold uppercase tracking-wider">Subidas a Servidor</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <span className={`text-[11px] font-black font-mono ${serverCount >= 10 ? 'text-amber-600' : 'text-stone-800'}`}>
                                                        {serverCount} / 10
                                                    </span>
                                                    {serverCount >= 10 && (
                                                        <span className="text-[8px] bg-amber-100 text-amber-700 font-bold px-1.5 py-0.5 rounded-md">Lleno</span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-100 text-stone-600">
                                                <div className="flex items-center gap-2">
                                                    <Link2 className="h-4 w-4 text-emerald-600" />
                                                    <span className="text-[10px] font-bold uppercase tracking-wider">Total en Galería</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <span className={`text-[11px] font-black font-mono ${totalCount >= 20 ? 'text-rose-600' : 'text-stone-800'}`}>
                                                        {totalCount} / 20
                                                    </span>
                                                    {totalCount >= 20 && (
                                                        <span className="text-[8px] bg-rose-100 text-rose-700 font-bold px-1.5 py-0.5 rounded-md">Máximo</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {config.galleryImages.length === 0 ? (
                                            <div className="p-8 text-center border-2 border-dashed border-stone-200 rounded-2xl bg-stone-50/50">
                                                <ImageIcon className="h-8 w-8 text-stone-300 mx-auto mb-2" />
                                                <p className="text-stone-500 text-xs font-bold">No hay fotos en la galería aún</p>
                                                <p className="text-stone-400 text-[10px] mt-1">Haz clic en &quot;Añadir Foto&quot; para subir directo o &quot;+ Enlace Externo&quot; para fotos de Drive u otros servidores.</p>
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {config.galleryImages.map((img, idx) => {
                                                    const isServer = isServerStorageUrl(img.url);
                                                    return (
                                                        <div key={idx} className="group p-4 sm:p-5 bg-stone-50/50 rounded-[1.5rem] md:rounded-[2rem] border border-stone-100 hover:bg-white hover:shadow-xl transition-all">
                                                            <div className="flex flex-col gap-4">
                                                                <div className="w-full aspect-video bg-white rounded-xl md:rounded-2xl shadow-inner border border-stone-100 overflow-hidden relative group-hover:scale-[1.01] transition-transform flex items-center justify-center">
                                                                    {img.url ? (
                                                                        <>
                                                                            <img src={img.url} alt={`Preview ${idx}`} className="w-full h-full object-cover" />
                                                                            {/* Badge indicando si es del servidor o externa */}
                                                                            <div className="absolute top-2 left-2">
                                                                                {isServer ? (
                                                                                    <span className="inline-flex items-center gap-1 bg-black/60 backdrop-blur-md text-white text-[8px] font-bold px-2 py-0.5 rounded-full">
                                                                                        <HardDrive className="h-2.5 w-2.5 text-indigo-400" /> Servidor
                                                                                    </span>
                                                                                ) : (
                                                                                    <span className="inline-flex items-center gap-1 bg-black/60 backdrop-blur-md text-white text-[8px] font-bold px-2 py-0.5 rounded-full">
                                                                                        <Link2 className="h-2.5 w-2.5 text-emerald-400" /> Enlace externo
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    const newImages = [...config.galleryImages];
                                                                                    newImages[idx].url = '';
                                                                                    setConfig({ ...config, galleryImages: newImages });
                                                                                }}
                                                                                className="absolute top-2 right-2 bg-stone-950/60 hover:bg-rose-600 text-white rounded-full p-1.5 transition-all shadow-md"
                                                                                title="Eliminar imagen"
                                                                            >
                                                                                <X className="h-3.5 w-3.5" />
                                                                            </button>
                                                                        </>
                                                                    ) : (
                                                                        <div className="flex flex-col items-center gap-2 text-stone-300 w-full p-4">
                                                                            <input
                                                                                type="file"
                                                                                accept="image/*"
                                                                                id={`gallery-upload-${idx}`}
                                                                                className="hidden"
                                                                                onChange={async (e) => {
                                                                                    const f = e.target.files?.[0];
                                                                                    if (!f) return;

                                                                                    if (serverCount >= 10) {
                                                                                        toast.error('Límite alcanzado: Máximo 10 fotos directas en nuestro servidor. Puedes agregar hasta 20 fotos mediante enlaces externos (Google Drive, etc.).');
                                                                                        return;
                                                                                    }

                                                                                    setUploading(true);
                                                                                    try {
                                                                                        const ext = f.name.split('.').pop();
                                                                                        const path = `events/${id}/gallery_${idx}_${Date.now()}.${ext}`;
                                                                                        const { error: uploadError } = await supabase.storage
                                                                                            .from('event-images')
                                                                                            .upload(path, f, { upsert: true, contentType: f.type });
                                                                                        if (uploadError) throw uploadError;
                                                                                        const { data: urlData } = supabase.storage.from('event-images').getPublicUrl(path);
                                                                                        const newImages = [...config.galleryImages];
                                                                                        newImages[idx].url = urlData.publicUrl;
                                                                                        setConfig({ ...config, galleryImages: newImages });

                                                                                        // Auto-guardar en base de datos para que la vista previa y el layout en vivo reflejen la imagen inmediatamente
                                                                                        if (id) {
                                                                                            try {
                                                                                                const { data: cur } = await supabase.from('events').select('theme_config').eq('id', id).single();
                                                                                                const curCfg = cur?.theme_config || {};
                                                                                                await supabase.from('events').update({
                                                                                                    theme_config: {
                                                                                                        ...curCfg,
                                                                                                        gallery_images: newImages,
                                                                                                        galleryImages: newImages,
                                                                                                        gallery: newImages,
                                                                                                    }
                                                                                                }).eq('id', id);
                                                                                            } catch (persistErr) {
                                                                                                console.warn('[AUTO_SAVE_GALLERY_FAILED]', persistErr);
                                                                                            }
                                                                                        }

                                                                                        toast.success('¡Imagen de galería subida exitosamente!');
                                                                                    } catch (err: any) {
                                                                                        toast.error('Error al subir imagen de galería.');
                                                                                    } finally {
                                                                                        setUploading(false);
                                                                                    }
                                                                                }}
                                                                            />
                                                                            <label
                                                                                htmlFor={`gallery-upload-${idx}`}
                                                                                className="flex flex-col items-center gap-1.5 cursor-pointer hover:text-stone-600 transition-colors text-center"
                                                                            >
                                                                                <div className="h-9 w-9 bg-stone-50 rounded-xl flex items-center justify-center text-stone-400 group-hover:scale-105 transition-transform shadow-sm">
                                                                                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                                                                                </div>
                                                                                <span className="text-[8px] uppercase font-black tracking-widest">{uploading ? 'Subiendo...' : 'Subir Foto al Servidor'}</span>
                                                                                <span className="text-[7px] text-stone-400 font-medium">PNG, JPG hasta 5MB (máx. 10 fotos)</span>
                                                                            </label>
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                <div className="space-y-3">
                                                                    {/* Si es enlace externo o está vacía y se quiere colocar enlace, se permite editar el link */}
                                                                    {(!img.url || !isServer) && (
                                                                        <div className="space-y-1">
                                                                            <div className="flex items-center justify-between pl-1">
                                                                                <label className="text-[8px] uppercase font-black tracking-widest text-stone-400">Enlace Externo</label>
                                                                                <span className="text-[8px] text-stone-400">Drive, Unsplash, etc.</span>
                                                                            </div>
                                                                            <div className="relative">
                                                                                <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-3 w-3 text-stone-400" />
                                                                                <input
                                                                                    type="url"
                                                                                    placeholder="https://drive.google.com/... o https://..."
                                                                                    value={img.url}
                                                                                    onChange={(e) => {
                                                                                        const newImages = [...config.galleryImages];
                                                                                        newImages[idx].url = e.target.value;
                                                                                        setConfig({ ...config, galleryImages: newImages });
                                                                                    }}
                                                                                    className="w-full bg-white pl-8 pr-4 py-2 rounded-xl border border-stone-200 text-[10px] font-mono text-stone-600 placeholder:text-stone-300 focus:border-[#DF3B94] outline-none"
                                                                                />
                                                                            </div>
                                                                        </div>
                                                                    )}

                                                                    <div className="flex items-center gap-3">
                                                                        <div className="flex-1 space-y-1">
                                                                            <label className="text-[8px] uppercase font-black tracking-widest text-stone-400 pl-1">Título / Pie de Foto</label>
                                                                            <input
                                                                                type="text"
                                                                                placeholder="Ej. Sesión de fotos..."
                                                                                value={img.caption || ''}
                                                                                onChange={(e) => {
                                                                                    const newImages = [...config.galleryImages];
                                                                                    newImages[idx].caption = e.target.value;
                                                                                    setConfig({ ...config, galleryImages: newImages });
                                                                                }}
                                                                                className="w-full bg-white px-3.5 py-2 rounded-xl border border-stone-200 text-[11px] font-medium text-stone-700 placeholder:text-stone-300 focus:border-[#DF3B94] outline-none"
                                                                            />
                                                                        </div>
                                                                        <button 
                                                                            type="button"
                                                                            onClick={() => {
                                                                                const newImages = config.galleryImages.filter((_, i) => i !== idx);
                                                                                setConfig({ ...config, galleryImages: newImages });
                                                                            }}
                                                                            className="mt-4 p-2.5 text-stone-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                                                                            title="Eliminar de la galería"
                                                                        >
                                                                            <Trash2 className="h-4 w-4" />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </>
                                );
                            })()}
                        </div>
                    </CollapsibleCard>

<CollapsibleCard
                    id="itinerary"
                    title="Itinerario"
                    subtitle="Programa detallado del día"
                    icon="🗓️"
                    activeSection={activeSection}
                    setActiveSection={setActiveSection}
                    isEnabled={config.showItinerary}
                    onToggleEnabled={() => setConfig({ ...config, showItinerary: !config.showItinerary })}
                >
                    <div className="space-y-8">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-stone-50 rounded-2xl border border-stone-100">
                            <div className="space-y-1">
                                <label className="text-[10px] uppercase font-black tracking-widest text-[#1B2E1D]">Seleccionar Evento Predefinido</label>
                                <p className="text-[10px] text-stone-400">Elige un tipo de evento de la lista desplegable para agregarlo rápidamente</p>
                            </div>
                            <select
                                defaultValue=""
                                onChange={(e) => {
                                    if (!e.target.value) return;
                                    const presets: Record<string, { title: string; time: string; icon: string }> = {
                                        ceremonia: { title: 'Ceremonia Religiosa / Civil', time: '16:00', icon: 'heart' },
                                        recepcion: { title: 'Recepción & Cóctel de Bienvenida', time: '17:30', icon: 'wine' },
                                        banquete:  { title: 'Cena / Banquete Principal', time: '19:00', icon: 'utensils' },
                                        baile:     { title: 'Vals / Baile Inaugural', time: '20:30', icon: 'music' },
                                        pastel:    { title: 'Corte de Pastel & Brindis', time: '21:30', icon: 'party' },
                                        mariachi:  { title: 'Mariachi / Banda Sorpresa', time: '22:30', icon: 'party' },
                                        torneado:  { title: 'Torneado / Trasnocho', time: '23:30', icon: 'utensils' },
                                        fin:       { title: 'Fin de Fiesta', time: '02:00', icon: 'moon' }
                                    };
                                    const preset = presets[e.target.value];
                                    if (preset) {
                                        const newItem = { id: Date.now().toString(), ...preset };
                                        setConfig({ ...config, itinerary: [...(config.itinerary || []), newItem] });
                                    }
                                    e.target.value = '';
                                }}
                                className="w-full sm:w-auto px-4 py-2.5 bg-white border border-stone-200 rounded-xl text-xs font-bold text-[#1B2E1D] outline-none cursor-pointer hover:border-[#DF3B94]"
                            >
                                <option value="" disabled>-- Selecciona de la lista --</option>
                                <option value="ceremonia">💍 Ceremonia Religiosa / Civil (16:00)</option>
                                <option value="recepcion">🍸 Recepción & Cóctel (17:30)</option>
                                <option value="banquete">🍽️ Banquete / Cena (19:00)</option>
                                <option value="baile">💃 Vals / Baile Inaugural (20:30)</option>
                                <option value="pastel">🎂 Corte de Pastel & Brindis (21:30)</option>
                                <option value="mariachi">🎺 Mariachi / Banda (22:30)</option>
                                <option value="torneado">🌮 Torneado / Trasnocho (23:30)</option>
                                <option value="fin">🎆 Fin de Fiesta (02:00)</option>
                            </select>
                        </div>

                        <div className="flex items-center justify-between px-1">
                            <label className="text-[10px] uppercase font-black tracking-widest text-stone-400">Eventos en la Línea de Tiempo</label>
                            <button
                                onClick={() => {
                                    const newItem = { id: Date.now().toString(), time: '16:00', title: 'Nuevo Evento', icon: 'heart' };
                                    setConfig({ ...config, itinerary: [...(config.itinerary || []), newItem] });
                                }}
                                className="flex items-center gap-2 px-4 py-2 bg-[#1B2E1D] text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#2D312E] transition-all shadow-lg shadow-emerald-900/10"
                            >
                                <Plus className="h-3 w-3" /> Personalizado
                            </button>
                        </div>
                            
                            <div className="space-y-4">
                                {config.itinerary.map((item, idx) => (
                                    <div key={item.id || idx} className="flex flex-col sm:flex-row gap-4 p-5 bg-stone-50/50 rounded-2xl md:rounded-[2rem] items-start sm:items-center relative border border-stone-100/50 group hover:bg-white hover:shadow-xl transition-all">
                                        <div className="w-14 h-14 md:w-16 md:h-16 bg-white rounded-xl md:rounded-2xl shadow-sm flex items-center justify-center text-[#1B2E1D] flex-shrink-0 relative border border-stone-100 group-hover:scale-105 transition-transform">
                                            <select 
                                                value={item.icon}
                                                onChange={(e) => {
                                                    const newItin = [...config.itinerary];
                                                    newItin[idx].icon = e.target.value;
                                                    setConfig({ ...config, itinerary: newItin });
                                                }}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                            >
                                                <option value="heart">Ceremonia</option>
                                                <option value="wine">Brindis</option>
                                                <option value="utensils">Cena</option>
                                                <option value="music">Baile</option>
                                                <option value="party">Fiesta</option>
                                                <option value="moon">Final</option>
                                                <option value="clock">Reloj</option>
                                            </select>
                                            {item.icon === 'heart' && <Heart className="h-6 w-6" />}
                                            {item.icon === 'wine' && <Wine className="h-6 w-6" />}
                                            {item.icon === 'utensils' && <Utensils className="h-6 w-6" />}
                                            {item.icon === 'music' && <Music className="h-6 w-6" />}
                                            {item.icon === 'party' && <PartyPopper className="h-6 w-6" />}
                                            {item.icon === 'moon' && <Moon className="h-6 w-6" />}
                                            {item.icon === 'clock' && <Clock className="h-6 w-6" />}
                                        </div>
                                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-4 gap-3 w-full">
                                            <input
                                                type="time"
                                                value={item.time}
                                                onChange={(e) => {
                                                    const newItin = [...config.itinerary];
                                                    newItin[idx].time = e.target.value;
                                                    setConfig({ ...config, itinerary: newItin });
                                                }}
                                                className="w-full sm:col-span-1 bg-white px-4 py-3 rounded-xl border border-stone-100 text-xs font-mono font-bold text-[#1B2E1D] focus:ring-2 focus:ring-[#1B2E1D]/5 outline-none"
                                            />
                                            <input
                                                type="text"
                                                placeholder="Ej. Recepción de Invitados"
                                                value={item.title}
                                                onChange={(e) => {
                                                    const newItin = [...config.itinerary];
                                                    newItin[idx].title = e.target.value;
                                                    setConfig({ ...config, itinerary: newItin });
                                                }}
                                                className="w-full sm:col-span-3 bg-white px-5 py-3 rounded-xl border border-stone-100 text-xs font-medium text-stone-700 focus:ring-2 focus:ring-[#1B2E1D]/5 outline-none"
                                            />
                                        </div>
                                        <button 
                                            onClick={() => {
                                                const newItin = config.itinerary.filter((_, i) => i !== idx);
                                                setConfig({ ...config, itinerary: newItin });
                                            }}
                                            className="absolute top-4 right-4 sm:relative sm:top-0 sm:right-0 p-3 text-stone-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </CollapsibleCard>

<CollapsibleCard
                    id="gifts"
                        title="Mesa de Regalos"
                        subtitle="Links y datos bancarios"
                        icon="🎁"
                        activeSection={activeSection}
                        setActiveSection={setActiveSection}
                    isEnabled={config.showGifts}
                    onToggleEnabled={() => setConfig({ ...config, showGifts: !config.showGifts })}
                >
                        <div className="space-y-8">
                            <div className="flex items-center justify-between px-1">
                                <h3 className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.2em] text-[#1B2E1D]">Opciones de Regalo</h3>
                                <button
                                    onClick={() => setConfig({ ...config, registryItems: [...(config.registryItems || []), { store: '', link: '', description: '' }] })}
                                    className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-amber-600 transition-all shadow-lg shadow-amber-500/10"
                                >
                                    <Plus className="h-3 w-3" /> Nueva Opción
                                </button>
                            </div>
                            
                            <div className="grid grid-cols-1 gap-4 md:gap-5">
                                {config.registryItems.map((item, idx) => (
                                    <div key={idx} className="group flex flex-col md:flex-row gap-4 md:gap-6 p-6 bg-stone-50/50 rounded-[1.5rem] md:rounded-[2rem] items-start md:items-center relative border border-stone-100 hover:bg-white hover:shadow-xl transition-all">
                                        <div className="w-14 h-14 md:w-16 md:h-16 bg-white rounded-xl md:rounded-2xl shadow-sm flex items-center justify-center text-amber-500 flex-shrink-0 border border-stone-100 group-hover:scale-110 transition-transform">
                                            <Gift className="h-6 w-6" />
                                        </div>
                                        <div className="flex-1 space-y-3 w-full">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div className="space-y-1">
                                                    <label className="text-[8px] md:text-[9px] uppercase font-black tracking-widest text-stone-400 pl-1">Tienda o Banco</label>
                                                    <input
                                                        type="text"
                                                        placeholder="Ej. Liverpool, BBVA..."
                                                        value={item.store}
                                                        onChange={(e) => {
                                                            const newItems = [...config.registryItems];
                                                            newItems[idx].store = e.target.value;
                                                            setConfig({ ...config, registryItems: newItems });
                                                        }}
                                                        className="w-full bg-white px-4 py-3 rounded-xl border border-stone-100 text-xs font-bold text-stone-700"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[8px] md:text-[9px] uppercase font-black tracking-widest text-stone-400 pl-1">Link o CLABE</label>
                                                    <input
                                                        type="text"
                                                        placeholder="Enlace o número"
                                                        value={item.link}
                                                        onChange={(e) => {
                                                            const newItems = [...config.registryItems];
                                                            newItems[idx].link = e.target.value;
                                                            setConfig({ ...config, registryItems: newItems });
                                                        }}
                                                        className="w-full bg-white px-4 py-3 rounded-xl border border-stone-100 text-[10px] font-mono text-stone-500"
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-[8px] md:text-[9px] uppercase font-black tracking-widest text-stone-400 pl-1">Indicaciones (Opcional)</label>
                                                <input
                                                    type="text"
                                                    placeholder="Ej. 'Lluvia de sobres', 'Número de cuenta para transferencia'..."
                                                    value={item.description || ''}
                                                    onChange={(e) => {
                                                        const newItems = [...config.registryItems];
                                                        newItems[idx].description = e.target.value;
                                                        setConfig({ ...config, registryItems: newItems });
                                                    }}
                                                    className="w-full bg-white px-4 py-3 rounded-xl border border-stone-100 text-xs font-medium text-stone-400 italic"
                                                />
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => {
                                                const newItems = config.registryItems.filter((_, i) => i !== idx);
                                                setConfig({ ...config, registryItems: newItems });
                                            }}
                                            className="absolute top-4 right-4 md:relative md:top-0 md:right-0 p-3 text-stone-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                ))}
                                {config.registryItems.length === 0 && (
                                    <div className="py-12 text-center border-2 border-dashed border-stone-50 rounded-[2.5rem] opacity-30">
                                        <p className="text-[10px] uppercase font-black tracking-widest text-stone-400">Sin mesas configuradas</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </CollapsibleCard>

<CollapsibleCard
                    id="hotels"
                        title="Hoteles y Hospedaje"
                        subtitle="Alojamiento recomendado"
                        icon="🏨"
                        activeSection={activeSection}
                        setActiveSection={setActiveSection}
                    isEnabled={config.showHotels}
                    onToggleEnabled={() => setConfig({ ...config, showHotels: !config.showHotels })}
                >
                        <div className="space-y-8">
                            <div className="flex items-center justify-between px-1">
                                <h3 className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.2em] text-[#1B2E1D]">Hospedaje Recomendado</h3>
                                <button
                                    onClick={() => setConfig({ ...config, hotels: [...(config.hotels || []), { name: '', distance: '', description: '', price: '', link: '', isRecommended: false }] })}
                                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/10"
                                >
                                    <Plus className="h-3 w-3" /> Nuevo Hotel
                                </button>
                            </div>
                            
                            <div className="grid grid-cols-1 gap-6">
                                {config.hotels.map((hotel, idx) => (
                                    <div key={idx} className="group p-6 md:p-8 bg-stone-50/50 rounded-[2rem] border border-stone-100 hover:bg-white hover:border-blue-100 hover:shadow-2xl transition-all relative">
                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12">
                                            <div className="space-y-5">
                                                <div className="space-y-1.5">
                                                    <label className="text-[10px] uppercase font-bold tracking-wider text-stone-700 pl-1">Nombre Comercial</label>
                                                    <input
                                                        type="text"
                                                        value={hotel.name}
                                                        onChange={(e) => {
                                                            const newHotels = [...config.hotels];
                                                            newHotels[idx].name = e.target.value;
                                                            setConfig({ ...config, hotels: newHotels });
                                                        }}
                                                        className="w-full bg-white px-5 py-4 rounded-xl md:rounded-2xl border border-stone-200 text-base font-sans font-bold text-stone-900 focus:ring-2 focus:ring-[#DF3B94]/20 focus:border-[#DF3B94] outline-none"
                                                        placeholder="Ej. Hyatt Regency"
                                                    />
                                                </div>
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="space-y-1.5">
                                                        <label className="text-[10px] uppercase font-bold tracking-wider text-stone-700 pl-1">Cercanía</label>
                                                        <input
                                                            type="text"
                                                            value={hotel.distance}
                                                            onChange={(e) => {
                                                                const newHotels = [...config.hotels];
                                                                newHotels[idx].distance = e.target.value;
                                                                setConfig({ ...config, hotels: newHotels });
                                                            }}
                                                            className="w-full bg-white px-4 py-3 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 focus:ring-2 focus:ring-[#DF3B94]/20 focus:border-[#DF3B94] outline-none"
                                                            placeholder="Ej. A 5 mins"
                                                        />
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <label className="text-[10px] uppercase font-bold tracking-wider text-stone-700 pl-1">Tarifa Aprox</label>
                                                        <input
                                                            type="text"
                                                            value={hotel.price}
                                                            onChange={(e) => {
                                                                const newHotels = [...config.hotels];
                                                                newHotels[idx].price = e.target.value;
                                                                setConfig({ ...config, hotels: newHotels });
                                                            }}
                                                            className="w-full bg-white px-4 py-3 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 focus:ring-2 focus:ring-[#DF3B94]/20 focus:border-[#DF3B94] outline-none"
                                                            placeholder="Ej. $2,400 MXN"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="space-y-5">
                                                <div className="space-y-1.5">
                                                    <label className="text-[10px] uppercase font-bold tracking-wider text-stone-700 pl-1">Comentarios / Código</label>
                                                    <textarea
                                                        value={hotel.description}
                                                        onChange={(e) => {
                                                            const newHotels = [...config.hotels];
                                                            newHotels[idx].description = e.target.value;
                                                            setConfig({ ...config, hotels: newHotels });
                                                        }}
                                                        rows={2}
                                                        className="w-full bg-white px-5 py-4 rounded-xl md:rounded-2xl border border-stone-200 text-xs text-stone-700 font-medium resize-none leading-relaxed focus:ring-2 focus:ring-[#DF3B94]/20 focus:border-[#DF3B94] outline-none"
                                                        placeholder="Ej. 'Mencionar código BODA70 para tarifa especial'"
                                                    />
                                                </div>
                                                <div className="flex flex-col sm:flex-row items-center gap-4">
                                                    <div className="flex-1 space-y-1.5 w-full">
                                                        <label className="text-[10px] uppercase font-bold tracking-wider text-stone-700 pl-1">Enlace Directo</label>
                                                        <input
                                                            type="url"
                                                            value={hotel.link}
                                                            onChange={(e) => {
                                                                const newHotels = [...config.hotels];
                                                                newHotels[idx].link = e.target.value;
                                                                setConfig({ ...config, hotels: newHotels });
                                                            }}
                                                            className="w-full bg-white px-5 py-3 rounded-xl border border-stone-50 text-[10px] font-mono text-blue-500"
                                                            placeholder="https://..."
                                                        />
                                                    </div>
                                                    <div className="flex items-center gap-3 self-end md:self-auto">
                                                        <button
                                                            onClick={() => {
                                                                const newHotels = [...config.hotels];
                                                                newHotels[idx].isRecommended = !newHotels[idx].isRecommended;
                                                                setConfig({ ...config, hotels: newHotels });
                                                            }}
                                                            className={`p-4 rounded-2xl border transition-all ${hotel.isRecommended ? 'bg-amber-400 border-amber-400 text-white shadow-lg shadow-amber-400/20' : 'bg-white border-stone-100 text-stone-200'}`}
                                                            title="Destacar como recomendado"
                                                        >
                                                            <Award className="h-5 w-5" />
                                                        </button>
                                                        <button 
                                                            onClick={() => {
                                                                const newHotels = config.hotels.filter((_, i) => i !== idx);
                                                                setConfig({ ...config, hotels: newHotels });
                                                            }}
                                                            className="p-4 text-stone-200 hover:text-rose-500 hover:bg-rose-50 rounded-2xl border border-transparent transition-all"
                                                        >
                                                            <Trash2 className="h-5 w-5" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </CollapsibleCard>

<CollapsibleCard
                    id="honor"
                        title="Corte de Honor"
                        subtitle="Pajes, Damas y Chambelanes"
                        icon="👑"
                        activeSection={activeSection}
                        setActiveSection={setActiveSection}
                    isEnabled={config.showChambelanes}
                    onToggleEnabled={() => setConfig({ ...config, showChambelanes: !config.showChambelanes })}
                >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
                            {/* Chambelanes */}
                            <div className="space-y-6">
                                <div className="flex items-center justify-between px-1">
                                    <h3 className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.2em] text-[#1B2E1D]">Chambelanes / Pajes</h3>
                                    <button
                                        onClick={() => setConfig({ ...config, chambelanes: [...(config.chambelanes || []), ''] })}
                                        className="h-8 w-8 flex items-center justify-center bg-stone-50 text-stone-400 rounded-full hover:bg-[#1B2E1D] hover:text-white transition-all shadow-sm"
                                    >
                                        <Plus className="h-4 w-4" />
                                    </button>
                                </div>
                                <div className="space-y-3">
                                    {config.chambelanes.map((name, idx) => (
                                        <div key={idx} className="flex gap-2 animate-in slide-in-from-left duration-300" style={{ animationDelay: `${idx * 50}ms` }}>
                                            <input
                                                type="text"
                                                value={name}
                                                onChange={(e) => {
                                                    const newArr = [...config.chambelanes];
                                                    newArr[idx] = e.target.value;
                                                    setConfig({ ...config, chambelanes: newArr });
                                                }}
                                                placeholder="Nombre del Chambelán"
                                                className="w-full bg-stone-50/50 px-5 py-3 rounded-xl border border-stone-100 text-xs font-medium focus:ring-2 focus:ring-[#1B2E1D]/5 transition-all outline-none"
                                            />
                                            <button 
                                                onClick={() => setConfig({ ...config, chambelanes: config.chambelanes.filter((_, i) => i !== idx) })}
                                                className="p-3 text-stone-300 hover:text-rose-500 transition-colors"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    ))}
                                    {config.chambelanes.length === 0 && (
                                        <div className="py-10 text-center border-2 border-dashed border-stone-50 rounded-[2rem] opacity-30">
                                            <p className="text-[10px] uppercase font-black tracking-widest text-stone-400">Sin registros</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Damas */}
                            <div className="space-y-6">
                                <div className="flex items-center justify-between px-1">
                                    <h3 className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.2em] text-[#1B2E1D]">Damas de Honor</h3>
                                    <button
                                        onClick={() => setConfig({ ...config, damas: [...(config.damas || []), ''] })}
                                        className="h-8 w-8 flex items-center justify-center bg-stone-50 text-stone-400 rounded-full hover:bg-[#1B2E1D] hover:text-white transition-all shadow-sm"
                                    >
                                        <Plus className="h-4 w-4" />
                                    </button>
                                </div>
                                <div className="space-y-3">
                                    {config.damas.map((name, idx) => (
                                        <div key={idx} className="flex gap-2 animate-in slide-in-from-right duration-300" style={{ animationDelay: `${idx * 50}ms` }}>
                                            <input
                                                type="text"
                                                value={name}
                                                onChange={(e) => {
                                                    const newArr = [...config.damas];
                                                    newArr[idx] = e.target.value;
                                                    setConfig({ ...config, damas: newArr });
                                                }}
                                                placeholder="Nombre de la Dama"
                                                className="w-full bg-stone-50/50 px-5 py-3 rounded-xl border border-stone-100 text-xs font-medium focus:ring-2 focus:ring-[#1B2E1D]/5 transition-all outline-none"
                                            />
                                            <button 
                                                onClick={() => setConfig({ ...config, damas: config.damas.filter((_, i) => i !== idx) })}
                                                className="p-3 text-stone-300 hover:text-rose-500 transition-colors"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    ))}
                                    {config.damas.length === 0 && (
                                        <div className="py-10 text-center border-2 border-dashed border-stone-50 rounded-[2rem] opacity-30">
                                            <p className="text-[10px] uppercase font-black tracking-widest text-stone-400">Sin registros</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </CollapsibleCard>

<CollapsibleCard
                    id="modules_overview"
                    title="Funciones de la Plataforma"
                    subtitle="Control general de módulos interactivos"
                    icon="🧩"
                    activeSection={activeSection}
                    setActiveSection={setActiveSection}
                >
                    <div className="space-y-10 md:space-y-12">
                        {([
                            {
                                group: 'INVITACIÓN',
                                icon: '🖼️',
                                color: 'text-indigo-600 bg-indigo-50',
                                features: [
                                    { id: 'showGallery',      label: 'Galería de Fotos', desc: 'Carrusel de imágenes',     icon: '📸', plans: ['clasico', 'pro', 'premium'] },
                                    { id: 'showGuestWelcome', label: 'Mensaje de Bienvenida', desc: 'Saludo personalizado', icon: '💌', plans: ['clasico', 'pro', 'premium'] },
                                    { id: 'showEnvelope',     label: 'Sobre Digital',    desc: 'Animación de entrada',     icon: '💌', plans: ['pro', 'premium'] },
                                    { id: 'showMessage',      label: 'Dedicatoria y Mensaje', desc: 'Texto de anfitriones', icon: '✍️', plans: ['clasico', 'pro', 'premium'] },
                                ],
                            },
                            {
                                group: 'EVENTO',
                                icon: '📅',
                                color: 'text-rose-500 bg-rose-50',
                                features: [
                                    { id: 'showMap',         label: 'Ubicación / Maps', desc: 'Mapa interactivo',          icon: '📍', plans: ['clasico', 'pro', 'premium'] },
                                    { id: 'showItinerary',   label: 'Itinerario',       desc: 'Cronograma del día',        icon: '🗓️', plans: ['pro', 'premium'] },
                                    { id: 'showHotels',      label: 'Hospedaje',        desc: 'Hoteles recomendados',      icon: '🏨', plans: ['clasico', 'pro', 'premium'] },
                                    { id: 'showDetails',     label: 'Vestimenta',       desc: 'Dress Code visual',         icon: '👔', plans: ['pro', 'premium'] },
                                    { id: 'showChambelanes', label: 'Corte Honor',      desc: 'Acompañantes',              icon: '👑', plans: ['pro', 'premium'] },
                                ],
                            },
                            {
                                group: 'INVITADOS',
                                icon: '👥',
                                color: 'text-emerald-600 bg-emerald-50',
                                features: [
                                    { id: 'showWhatsAppRSVP',      label: 'Casilla WhatsApp RSVP', desc: 'Pase y avisos en confirmación', icon: '💬', plans: ['clasico', 'pro', 'premium'] },
                                    { id: 'enableGuestList',       label: 'Listado', desc: 'Gestión administrativa',     icon: '📋', plans: ['pro', 'premium'] },
                                    { id: 'enableQr',              label: 'Pases QR',           desc: 'Escaneo inteligente',       icon: '📱', plans: ['pro', 'premium'] },
                                    { id: 'enableAccessControl',   label: 'Check-in',  desc: 'Control de entrada',     icon: '🛡️', plans: ['pro', 'premium'] },
                                    { id: 'enableTableManagement', label: 'Mesas',   desc: 'Asignación de lugares',  icon: '🍽️', plans: ['pro', 'premium'] },
                                ],
                            },
                            {
                                group: 'EXTRAS',
                                icon: '⭐',
                                color: 'text-amber-600 bg-amber-50',
                                features: [
                                    { id: 'showGifts',         label: 'Mesa Regalos', desc: 'Datos bancarios/links',    icon: '🎁', plans: ['pro', 'premium'] },
                                    { id: 'showCountdown',     label: 'Countdown',desc: 'Contador de tiempo',      icon: '⏳', plans: ['clasico', 'pro', 'premium'] },
                                    { id: 'enableMetrics',     label: 'Métricas',        desc: 'Vistas y clics', icon: '📊', plans: ['pro', 'premium'] },
                                    { id: 'enableCustomDomain',label: 'Dominio',  desc: 'URL propia',             icon: '🌐', plans: ['pro', 'premium'] },
                                    { id: 'enableAi',          label: 'Asistente IA',    desc: 'Textos inteligentes',   icon: '🤖', plans: ['pro', 'premium'] },
                                ],
                            },
                        ] as const).map((module) => (
                            <div key={module.group} className="space-y-4 md:space-y-5">
                                <div className="flex items-center gap-3">
                                    <div className={`h-8 w-8 rounded-xl flex items-center justify-center text-sm ${module.color} shadow-sm`}>
                                        {module.icon}
                                    </div>
                                    <span className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.2em] text-stone-500">{module.group}</span>
                                    <div className="flex-1 h-px bg-stone-100" />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                                    {(module.features as readonly { id: string; label: string; desc: string; icon: string; plans: readonly string[] }[])
                                        .filter((feat) => {
                                            // Solo mostrar el toggle de WhatsApp si el evento cuenta con WhatsApp (add-on o concierge)
                                            if (feat.id === 'showWhatsAppRSVP' && !isWhatsAppAvailableInEditor) return false;
                                            return true;
                                        })
                                        .map((feat) => {
                                        // Concierge tiene acceso a todo lo de Premium
                                        const rawPlanCode = currentPlan?.code?.toLowerCase() || 'clasico';
                                        const planCode = rawPlanCode === 'concierge' ? 'premium' : rawPlanCode;
                                        const isLocked = !feat.plans.includes(planCode);
                                        const isEnabled = !isLocked && !!config[feat.id as keyof DesignConfig];
                                        const minPlan = feat.plans[0];
                                        const planLabel: Record<string, string> = { pro: 'Pro', premium: 'Premium' };

                                        return (
                                            <button
                                                key={feat.id}
                                                onClick={() => {
                                                    if (isLocked) {
                                                        toast.error(`Esta función requiere plan ${planLabel[minPlan] || minPlan}`);
                                                        return;
                                                    }
                                                    setConfig({ ...config, [feat.id]: !isEnabled });
                                                }}
                                                className={`relative p-4 md:p-5 rounded-xl md:rounded-2xl border-2 transition-all flex items-center gap-4 ${
                                                    isLocked
                                                        ? 'border-stone-50 bg-stone-50/30 opacity-50 cursor-not-allowed'
                                                        : isEnabled
                                                            ? 'border-[#1B2E1D] bg-[#1B2E1D]/5 cursor-pointer shadow-md shadow-emerald-900/5'
                                                            : 'border-stone-100 bg-white cursor-pointer hover:border-stone-200 shadow-sm'
                                                }`}
                                            >
                                                <div className={`h-10 w-10 rounded-xl flex items-center justify-center text-xl transition-colors ${isEnabled ? 'bg-[#1B2E1D] text-white' : 'bg-stone-50 text-stone-400'}`}>
                                                    {feat.icon}
                                                </div>
                                                <div className="flex-1 min-w-0 text-left">
                                                    <p className={`text-[10px] md:text-[11px] font-black uppercase tracking-wide truncate ${
                                                        isLocked ? 'text-stone-300' : 'text-stone-800'
                                                    }`}>{feat.label}</p>
                                                    <p className="text-[9px] text-stone-400 truncate font-medium">{feat.desc}</p>
                                                </div>
                                                {isLocked ? (
                                                    <Shield className="h-3 w-3 text-stone-300" />
                                                ) : (
                                                    <div className={`h-5 w-9 rounded-full relative transition-colors flex-shrink-0 ${
                                                        isEnabled ? 'bg-[#1B2E1D]' : 'bg-stone-200'
                                                    }`}>
                                                        <div className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${
                                                            isEnabled ? 'left-[18px]' : 'left-0.5'
                                                        }`} />
                                                    </div>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </CollapsibleCard>
                    </>
                )}

                {/* ── TAB 4: PLAN & CÓDIGO ── */}
                {activeTab === 'plan' && (
                    <>
<CollapsibleCard
                    id="matrix"
                    title="Plan de la Invitación"
                    subtitle="Selecciona el nivel de tu evento"
                    icon="⭐"
                    activeSection={activeSection}
                    setActiveSection={setActiveSection}
                >
                    <div className="space-y-8 md:space-y-12">
                        {/* Plan Buttons */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                            {([
                                { id: 'clasico' as const, label: 'Clásica', icon: '💌', color: 'border-stone-300 bg-stone-50 hover:border-stone-400', active: 'border-[#1B2E1D] bg-[#1B2E1D]' },
                                { id: 'pro' as const, label: 'Pro', icon: '✦', color: 'border-blue-200 bg-blue-50 hover:border-blue-400', active: 'border-blue-600 bg-blue-600' },
                                { id: 'premium' as const, label: 'Premium', icon: '♛', color: 'border-amber-200 bg-amber-50 hover:border-amber-400', active: 'border-amber-500 bg-amber-500' },
                                { id: 'concierge' as const, label: 'Concierge', icon: '💎', color: 'border-stone-800 bg-stone-900 hover:border-black', active: 'border-black bg-black' },
                            ]).map(tier => {
                                const isActive = config.plan === tier.id;
                                const ranks: Record<string, number> = { clasico: 0, pro: 1, premium: 2, concierge: 3, personalizado: 1 };
                                const paidPlanCode = currentPlan?.code?.toLowerCase() || 'clasico';
                                const isLocked = (ranks[tier.id] ?? 0) > (ranks[paidPlanCode] ?? 0);

                                return (
                                    <button
                                        key={tier.id}
                                        onClick={() => applyPlan(tier.id)}
                                        className={`relative flex flex-col items-center text-center gap-2 py-4 md:py-6 px-3 md:px-4 rounded-2xl border-2 transition-all duration-300 ${
                                            isActive ? `${tier.active} text-white shadow-lg scale-[1.02]` : 
                                            isLocked ? 'border-dashed border-stone-100 bg-stone-50/30 opacity-40 grayscale' :
                                            `${tier.color} text-stone-700`
                                        }`}
                                    >
                                        <span className="text-xl md:text-3xl">{tier.icon}</span>
                                        <span className="font-black text-[11px] md:text-sm uppercase tracking-widest">{tier.label}</span>
                                        {isActive && (
                                            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-white text-[#1B2E1D] px-2.5 py-0.5 rounded-full border border-stone-200 shadow-sm flex items-center gap-1.5">
                                                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                <span className="text-[8px] md:text-[9px] font-black uppercase tracking-widest">Activo</span>
                                            </div>
                                        )}
                                        {isLocked && !isActive && (
                                            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[8px] md:text-[9px] font-bold uppercase tracking-widest bg-stone-100 text-stone-400 px-2 py-0.5 rounded-full border border-stone-200 whitespace-nowrap">
                                                Upgrade
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Feature Matrix - Responsive Scrollable Container */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between px-1">
                                <h3 className="text-xs md:text-sm font-black uppercase tracking-[0.2em] text-stone-500">Comparativa de Funciones</h3>
                                <div className="flex md:hidden items-center gap-1.5 text-stone-400">
                                    <span className="text-[9px] uppercase font-bold">Desliza</span>
                                    <ArrowRight className="h-3.5 w-3.5 animate-bounce-x" />
                                </div>
                            </div>
                            <div className="rounded-[1.5rem] md:rounded-[2rem] border border-stone-100 overflow-hidden bg-white shadow-sm overflow-x-auto no-scrollbar">
                                <div className="min-w-[640px]">
                                    <div className="grid grid-cols-5 text-[9px] md:text-[11px] font-black uppercase tracking-widest bg-stone-50/70 items-center">
                                        <div className="p-3 md:p-4 text-stone-500 border-r border-stone-100/50">Funciones</div>
                                        <div className="p-3 md:p-4 text-stone-700 text-center border-r border-stone-100/50 text-base md:text-lg">💌</div>
                                        <div className="p-3 md:p-4 text-blue-700 text-center border-r border-stone-100/50 text-base md:text-lg">✦</div>
                                        <div className="p-3 md:p-4 text-amber-700 text-center border-r border-stone-100/50 text-base md:text-lg">♛</div>
                                        <div className="p-3 md:p-4 bg-[#1B2E1D] text-white text-center text-base md:text-lg">💎</div>
                                    </div>
                                    {([
                                        { label: 'Información del evento', clasico: true, pro: true, premium: true, concierge: true },
                                        { label: 'Cuenta regresiva', clasico: true, pro: true, premium: true, concierge: true },
                                        { label: 'Mapa / Ubicación', clasico: true, pro: true, premium: true, concierge: true },
                                        { label: 'RSVP por WhatsApp', clasico: true, pro: true, premium: true, concierge: true },
                                        { label: 'Código de vestimenta', clasico: false, pro: true, premium: true, concierge: true },
                                        { label: 'QR de acceso digital', clasico: false, pro: true, premium: true, concierge: true },
                                        { label: 'Itinerario del evento', clasico: false, pro: true, premium: true, concierge: true },
                                        { label: 'Mesa de regalos', clasico: false, pro: true, premium: true, concierge: true },
                                        { label: 'Galería de fotos', clasico: false, pro: false, premium: true, concierge: true },
                                        { label: 'Diseño Personalizado', clasico: false, pro: false, premium: true, concierge: true },
                                        { label: 'Envío Profesional WA', clasico: false, pro: false, premium: false, concierge: true },
                                        { label: 'Seguimiento Humano', clasico: false, pro: false, premium: false, concierge: true },
                                    ]).map((row, i) => {
                                        const activePlan = config.plan;
                                        const rowEnabled = (row as any)[activePlan as string];
                                        return (
                                            <div key={i} className={`grid grid-cols-5 text-xs md:text-sm border-t border-stone-100/50 transition-colors items-center ${
                                                rowEnabled ? 'bg-white' : 'bg-stone-50/30'
                                            }`}>
                                                <div className={`p-3 md:p-4 border-r border-stone-100/50 font-semibold ${
                                                    rowEnabled ? 'text-stone-800' : 'text-stone-400'
                                                }`}>{row.label}</div>
                                                <div className={`p-3 md:p-4 text-center border-r border-stone-100/50 font-bold text-sm md:text-base ${row.clasico ? 'text-emerald-600' : 'text-stone-300'}`}>{row.clasico ? '✓' : '—'}</div>
                                                <div className={`p-3 md:p-4 text-center border-r border-stone-100/50 font-bold text-sm md:text-base ${row.pro ? 'text-emerald-600' : 'text-stone-300'}`}>{row.pro ? '✓' : '—'}</div>
                                                <div className={`p-3 md:p-4 text-center border-r border-stone-100/50 font-bold text-sm md:text-base ${row.premium ? 'text-emerald-600' : 'text-stone-300'}`}>{row.premium ? '✓' : '—'}</div>
                                                <div className={`p-3 md:p-4 text-center bg-stone-900/5 font-bold text-sm md:text-base ${row.concierge ? 'text-emerald-600' : 'text-stone-300'}`}>{row.concierge ? '✓' : '—'}</div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                </CollapsibleCard>

                {(() => {
                    const stdIncluded = config.plan === 'premium' || config.plan === 'concierge';
                    const stdActive = stdIncluded || config.saveTheDatePaid;
                    const stdTheme = config.saveTheDateTheme || DEFAULT_STD_TEMPLATE;
                    const stdUrl = event?.slug ? `${window.location.origin}/std/${event.slug}` : '';
                    return (
                        <CollapsibleCard
                            id="save-the-date"
                            title="Save the Date"
                            subtitle={stdIncluded ? 'Incluido en tu plan' : stdActive ? 'Activo' : `Extra · $${SAVE_THE_DATE_PRICE}`}
                            icon="📅"
                            activeSection={activeSection}
                            setActiveSection={setActiveSection}
                        >
                            <div className="space-y-5">
                                <p className="text-xs text-stone-500 leading-relaxed">
                                    Una sola pantalla con nombres, fecha, ciudad, cuenta regresiva y botón para agregar al calendario. Tiene su propio enlace para mandarlo antes de la invitación formal.
                                </p>

                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                    {STD_TEMPLATES.map(t => (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => setConfig({ ...config, saveTheDateTheme: t.id })}
                                            className={`p-2.5 rounded-xl border text-left transition-all ${stdTheme === t.id ? 'border-[#DF3B94] bg-[#DF3B94]/5 ring-2 ring-[#DF3B94]/20' : 'border-stone-200 hover:border-stone-300 bg-white'}`}
                                        >
                                            <p className="text-[11px] font-bold text-stone-900 leading-tight">{t.name}</p>
                                            <p className="text-[9px] text-stone-400 mt-0.5 leading-tight">{t.bestFor}</p>
                                        </button>
                                    ))}
                                </div>
                                <a href={event?.slug ? `/std/${event.slug}?t=${stdTheme}` : `/std/demo-${stdTheme}`} target="_blank" rel="noopener noreferrer" className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-[#DF3B94]">Ver vista previa →</a>

                                <div className="grid sm:grid-cols-2 gap-3">
                                    <label className="space-y-1 block">
                                        <span className="text-[11px] font-bold text-stone-600">Ciudad</span>
                                        <input type="text" value={config.saveTheDateCity} onChange={(e) => setConfig({ ...config, saveTheDateCity: e.target.value })} placeholder="Se toma de la dirección del evento" className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200" />
                                    </label>
                                    <label className="space-y-1 block">
                                        <span className="text-[11px] font-bold text-stone-600">Nota al pie</span>
                                        <input type="text" value={config.saveTheDateNote} onChange={(e) => setConfig({ ...config, saveTheDateNote: e.target.value })} className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200" />
                                    </label>
                                    <label className="space-y-1 block sm:col-span-2">
                                        <span className="text-[11px] font-bold text-stone-600">Foto (URL; si la dejas vacía se usa la foto de portada)</span>
                                        <input type="text" value={config.saveTheDatePhoto} onChange={(e) => setConfig({ ...config, saveTheDatePhoto: e.target.value })} placeholder="https://…" className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200" />
                                    </label>
                                </div>

                                {stdActive ? (
                                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 space-y-2">
                                        <p className="text-xs font-bold text-emerald-800">Tu enlace del Save the Date</p>
                                        <div className="flex gap-2">
                                            <input readOnly value={stdUrl} className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl border border-emerald-200 bg-white" />
                                            <button type="button" onClick={() => { navigator.clipboard?.writeText(stdUrl); toast.success('Enlace copiado'); }} className="px-3 py-2 text-xs font-bold rounded-xl bg-emerald-700 text-white">Copiar</button>
                                            <a href={stdUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-2 text-xs font-bold rounded-xl bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 flex items-center justify-center">Abrir</a>
                                        </div>
                                        <p className="text-[11px] text-emerald-700">Guarda el diseño para que los cambios se vean en el enlace.</p>
                                    </div>
                                ) : (
                                    <div className="p-4 rounded-2xl bg-stone-900 text-white space-y-3">
                                        <p className="text-sm font-bold">Agrega tu Save the Date por ${SAVE_THE_DATE_PRICE}</p>
                                        <p className="text-xs text-stone-300">Pago único. Viene incluido en Premium y Concierge.</p>
                                        <div className="flex flex-wrap gap-2 pt-1">
                                            <button type="button" disabled={buyingStd} onClick={handleBuySaveTheDate} className="px-4 py-2.5 text-xs font-bold rounded-xl bg-[#DF3B94] hover:bg-[#c52a7c] text-white disabled:opacity-60 transition-colors">
                                                {buyingStd ? 'Abriendo pago…' : `Comprar por $${SAVE_THE_DATE_PRICE}`}
                                            </button>
                                            <a
                                                href={`/std/${event?.slug || 'demo-editorial'}?t=${stdTheme}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="px-4 py-2.5 text-xs font-bold rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 inline-flex items-center justify-center transition-colors"
                                            >
                                                Ver vista previa
                                            </a>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </CollapsibleCard>
                    );
                })()}

                {config.plan === 'concierge' && (
                    <CollapsibleCard
                        id="concierge-video"
                        title="Portada y sobre en video"
                        subtitle="Exclusivo Concierge"
                        icon="🎬"
                        activeSection={activeSection}
                        setActiveSection={setActiveSection}
                    >
                        <div className="space-y-5">
                            <p className="text-xs text-stone-500 leading-relaxed">
                                Videos verticales (9:16) en MP4, ideal de 2 a 3 MB. La portada se repite en bucle sin sonido; el sobre se reproduce una vez cuando el invitado lo toca. En computadora se ven en una columna centrada con el fondo desenfocado.
                            </p>
                            {([
                                { kind: 'hero' as const, key: 'heroVideoUrl' as const, label: 'Video de portada (bucle de 6–10 s)' },
                                { kind: 'envelope' as const, key: 'envelopeVideoUrl' as const, label: 'Video del sobre (se abre, 4–6 s)' },
                            ]).map(v => (
                                <div key={v.kind} className="space-y-2">
                                    <label className="text-[11px] font-black uppercase tracking-[0.15em] text-stone-600">{v.label}</label>
                                    {config[v.key] && (
                                        <video src={config[v.key]} muted playsInline loop autoPlay className="w-24 aspect-[9/16] object-cover rounded-xl border border-stone-200" />
                                    )}
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={config[v.key]}
                                            onChange={(e) => setConfig({ ...config, [v.key]: e.target.value })}
                                            placeholder="https://… .mp4"
                                            className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl border border-stone-200"
                                        />
                                        <label className="px-3 py-2 text-xs font-bold rounded-xl bg-stone-900 text-white cursor-pointer whitespace-nowrap">
                                            {uploading ? 'Subiendo…' : 'Subir'}
                                            <input type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleVideoUpload(f, v.kind); e.target.value = ''; }} />
                                        </label>
                                        {config[v.key] && (
                                            <button type="button" onClick={() => setConfig({ ...config, [v.key]: '' })} className="px-3 py-2 text-xs rounded-xl border border-stone-200 text-stone-500">Quitar</button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CollapsibleCard>
                )}

                {config.plan === 'concierge' && (
<CollapsibleCard
                        id="expert"
                        title="Estilos Expertos"
                        subtitle="Inyección de código avanzado"
                        icon="⚡"
                        activeSection={activeSection}
                        setActiveSection={setActiveSection}
                    >
                        <div className="space-y-6 md:space-y-8">
                            <div className="p-5 md:p-6 bg-amber-50 border border-amber-100/50 rounded-2xl md:rounded-[2rem] flex items-start gap-4">
                                <div className="h-10 w-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600 flex-shrink-0">
                                    <Shield className="h-5 w-5" />
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.2em] text-amber-800">Zona de Desarrolladores</p>
                                    <p className="text-xs text-amber-700/80 font-medium leading-relaxed">
                                        Personaliza cada píxel de tu invitación. Los cambios aquí inyectados tienen prioridad máxima sobre los estilos base.
                                    </p>
                                </div>
                            </div>

                            <div className="relative group">
                                <div className="absolute -inset-1 bg-gradient-to-r from-rose-500/10 via-emerald-500/10 to-amber-500/10 rounded-[2.5rem] blur opacity-25 group-hover:opacity-50 transition-all duration-1000" />
                                <div className="relative bg-[#1B2E1D] p-1 rounded-[2.5rem] shadow-2xl">
                                    <div className="absolute top-4 right-8 flex gap-1.5 opacity-30">
                                        <div className="h-2 w-2 rounded-full bg-rose-500" />
                                        <div className="h-2 w-2 rounded-full bg-amber-500" />
                                        <div className="h-2 w-2 rounded-full bg-emerald-500" />
                                    </div>
                                    <textarea
                                        value={config.customCss}
                                        onChange={(e) => setConfig({ ...config, customCss: e.target.value })}
                                        placeholder="/* Inserta aquí tu CSS personalizado... */"
                                        className="w-full h-80 bg-transparent text-emerald-400 p-8 md:p-10 rounded-[2.5rem] font-mono text-[11px] md:text-xs leading-relaxed focus:ring-0 border-none resize-none selection:bg-emerald-500/20"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-center gap-3 opacity-30">
                                <div className="h-px w-8 bg-stone-200" />
                                <p className="text-[8px] md:text-[9px] text-stone-400 uppercase tracking-[0.3em] font-black">Design Pro Environment</p>
                                <div className="h-px w-8 bg-stone-200" />
                            </div>
                        </div>
                    </CollapsibleCard>
                )}
                    </>
                )}
            </div>

            {/* Live Preview Button */}
            <div className="flex justify-center pt-8 border-t border-stone-200">
                <Link to={`/preview/${event?.slug || id}?edit=1`} target="_blank" className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#DF3B94] hover:text-[#222B38] transition-colors border-b border-[#DF3B94]/30 pb-1">
                    Ver Plantilla de Ejemplo Completa →
                </Link>
            </div>

            {/* Widget de retroalimentación: solo visible en el editor de invitaciones cuando ya se tiene plan seleccionado */}
            {Boolean(config.plan || (currentPlan?.code && currentPlan.code !== 'free')) && (
                <FeedbackRatingWidget />
            )}
        </div>
    );
}
