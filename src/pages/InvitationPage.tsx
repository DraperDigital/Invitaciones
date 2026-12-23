import { useEffect, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useRetirarSeoEstatico } from '../lib/seoEstatico';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Gift, CheckCircle2, Clock, Heart, Music, Camera, ArrowRight, ArrowLeft, Shirt, Users as UsersIcon, Mail, Home, Calendar, Hotel, Download, Settings, Eye, EyeOff, Shield, Activity, X, Wine, Utensils, PartyPopper, Moon, GraduationCap, Crown, Cake, Baby, Church, ChevronUp, ChevronDown, Edit2, Smartphone, Monitor, Palette, ChevronLeft, ChevronRight, LayoutGrid, Check, Lock, MapPin, TreePine } from 'lucide-react';
import type { Event, Guest, PublicRegistryPayload } from '../types/database.types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import PhotoGallery from '../components/invitation/PhotoGallery';
import InvitationMusicPlayer from '../components/invitation/InvitationMusicPlayer';
import PublicGiftRegistrySection from '../components/invitation/PublicGiftRegistrySection';
import { MOCK_EVENTS, MOCK_GUESTS } from '../lib/mockData';
import { QRCodeCanvas } from 'qrcode.react';
import { toPng } from 'html-to-image';
import { buildSectionQueue, buildFullPlanQueue, normalizePlan, getLayoutForEventType, SECTION_REGISTRY, getDefaultClosingMessage, isConciergePlan } from '../lib/sectionRegistry';
import VideoCoverHero from '../components/concierge/VideoCoverHero';
import ParallaxLayers from '../components/ParallaxLayers';
import VideoEnvelopeIntro from '../components/concierge/VideoEnvelopeIntro';
import type { SectionId } from '../lib/sectionRegistry';
import { trackEvent } from '../lib/analytics';
import { syncCheckoutIntent, getPublishCta } from '../lib/draftCheckout';
import { applyCategoryDemoOverlay } from '../lib/categoryDemoData';
import ModernMinimalistHero from '../components/themes/ModernMinimalistHero';
import InlineSectionEditor from '../components/InlineSectionEditor';
import ClassicEleganceHero from '../components/themes/ClassicEleganceHero';
import ClassicEleganceProHero from '../components/themes/ClassicEleganceProHero';
import RomanticBotanicalHero from '../components/themes/RomanticBotanicalHero';
import SplitScreenHero from '../components/themes/SplitScreenHero';
import MagazineHero from '../components/themes/MagazineHero';
import NewspaperHero from '../components/themes/NewspaperHero';
import NeonGlowHero from '../components/themes/NeonGlowHero';
import LuxuryGoldHero from '../components/themes/LuxuryGoldHero';
import PassportHero from '../components/themes/PassportHero';
import PolaroidVintageHero from '../components/themes/PolaroidVintageHero';
import WhimsicalKidsHero from '../components/themes/WhimsicalKidsHero';
import KidsFarmHero from '../components/themes/KidsFarmHero';
import GamerPartyHero from '../components/themes/GamerPartyHero';
import CollageHero from '../components/themes/CollageHero';
import LirioVainillaHero from '../components/themes/LirioVainillaHero';
import DinosauriosHero from '../components/themes/DinosauriosHero';
import DulceEsperaHero from '../components/themes/DulceEsperaHero';
import HaciendaHero, { STORY_THEMES, storyAsset } from '../components/themes/HaciendaHero';
import OlivoHero from '../components/themes/OlivoHero';
import MemoriasHero from '../components/themes/MemoriasHero';
import LienzoHero from '../components/themes/LienzoHero';
import RelicarioHero from '../components/themes/RelicarioHero';
import MedianocheHero from '../components/themes/MedianocheHero';
import { TemplateTextsProvider, T, useT } from '../lib/templateTexts';
import MonogramaHero from '../components/themes/MonogramaHero';
import NavidadLayeredHero from '../components/themes/NavidadLayeredHero';
import WeddingLayeredHero from '../components/themes/WeddingLayeredHero';
import AnturioVinoHero from '../components/themes/AnturioVinoHero';
import KidsLayeredHero from '../components/themes/KidsLayeredHero';
import ArcoirisHero from '../components/themes/ArcoirisHero';
import CastilloHero from '../components/themes/CastilloHero';
import UnicornioHero from '../components/themes/UnicornioHero';
import BodegonNocturnoHero from '../components/themes/BodegonNocturnoHero';
import LacreRojoHero from '../components/themes/LacreRojoHero';
import GoticoSuaveHero from '../components/themes/GoticoSuaveHero';
import SirenitaHero from '../components/themes/SirenitaHero';
import NubeDeMielHero from '../components/themes/NubeDeMielHero';
import AstronautaHero from '../components/themes/AstronautaHero';
import FloralSymmetryHero from '../components/themes/FloralSymmetryHero';
import PixelCraftHero from '../components/themes/PixelCraftHero';
import { syncHeroPhotoForNewTheme } from '../lib/heroPhotoSlots';
import RainbowPopHero from '../components/themes/RainbowPopHero';
import RevealBwHero from '../components/themes/RevealBwHero';
import RevealDuoHero from '../components/themes/RevealDuoHero';
import CinematicMotionHero from '../components/themes/CinematicMotionHero';
import CinematicParallaxBackdrop from '../components/themes/CinematicParallaxBackdrop';
import EnvelopeIntro from '../components/EnvelopeIntro';
import ColorPalettePicker from '../components/ColorPalettePicker';
import {
    getColorPaletteThemeConfig,
    COLOR_OVERRIDE_KEYS,
    type ColorPalette
} from '../lib/colorPalettes';
import { THEME_PRESET_PROFILES, CANONICAL_TEMPLATES, EVENT_CATEGORY_LABELS, normalizeEventCategory, getTemplatesForCategory, isConciergeTemplate, CONCIERGE_PLAN_URL, planCatalogBadge, resolveShowHeroPhoto } from '../lib/themePresets';
import { loadGoogleFonts, TYPOGRAPHY_PRESET_FONTS, THEME_DECORATIVE_FONTS } from '../lib/loadFonts';
import { getHeroImageStyle } from '../lib/heroImagePosition';
import { AnimatePresence, motion } from 'framer-motion';
import ScrollReveal from '../components/invitation/ScrollReveal';

export const DEMO_CATEGORIES = [
    { id: 'todas', name: 'Todas', emoji: '📂' },
    { id: 'navidad', name: 'Posadas / Navidad', emoji: '🎄' },
    { id: 'fin_de_ano', name: 'Fin de Año', emoji: '🥂' },
    { id: 'boda', name: 'Bodas', emoji: '💍' },
    { id: 'xv', name: 'XV Años', emoji: '👑' },
    { id: 'baby_shower', name: 'Baby Shower', emoji: '🍼' },
    { id: 'gender_reveal', name: 'Revelación', emoji: '❓' },
    { id: 'infantil', name: 'Infantiles', emoji: '👶' },
    { id: 'cumpleanos', name: 'Cumpleaños', emoji: '🎂' },
    { id: 'bautizo', name: 'Bautizos', emoji: '💧' },
    { id: 'graduacion', name: 'Graduaciones', emoji: '🎓' },
];

export const DEMO_BASE_SLUGS = [
    'xv-sofia-2026', 'xv-julia-2026', 'xv-regina-2026',
    'boda-ana-y-carlos', 'boda-gabriela-arturo', 'boda-isabel-rodrigo',
    'boda-collage', 'boda-simetria-floral',
    'cumple-emilia', 'cumpleanos-granja-zair', 'cumpleanos-zoologico-zair', 'cumple-samuel-gamer', 'cumple-mateo-pixel-craft', 'cumple-lucas-rainbow-pop', 'bautizo-victoria', 'bautizo-camila',
    'graduacion-ana-psicologia', 'graduacion-roberto-ingenieria', 'comunion-gael',
    'boda-sofia-mateo', 'gala-aniversario', 'boda-destino', 'xv-valeria'
];

function getContrastColor(hexColor: string) {
    if (!hexColor) return '#ffffff';
    let hex = hexColor.replace('#', '');
    if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
    const r = parseInt(hex.substring(0,2), 16) || 0;
    const g = parseInt(hex.substring(2,4), 16) || 0;
    const b = parseInt(hex.substring(4,6), 16) || 0;
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? '#111111' : '#ffffff';
}

function isDarkColor(hexColor?: string): boolean {
    if (!hexColor || typeof hexColor !== 'string') return false;
    let hex = hexColor.replace('#', '').trim();
    if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
    if (hex.length < 6) return false;
    const r = parseInt(hex.substring(0,2), 16) || 0;
    const g = parseInt(hex.substring(2,4), 16) || 0;
    const b = parseInt(hex.substring(4,6), 16) || 0;
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return yiq < 135;
}

/** Va junto al <Helmet>: retira el título genérico solo cuando ya hay uno propio. */
function RetirarSeoEstatico(): null {
    useRetirarSeoEstatico();
    return null;
}

export default function InvitationPage() {
    const t = useT();
    const { slug } = useParams<{ slug: string }>();
    const [searchParams] = useSearchParams();

    // El token se lee primero del query param (?t=), luego de sessionStorage (para refreshes).
    // Una vez cargado el guest, se limpia la URL para evitar que el token quede en
    // el historial del browser y en headers Referer al navegar a sitios externos.
    const sessionKey = slug ? `inv_token_${slug}` : null;
    const rawToken = searchParams.get('t');
    const guestToken: string | null =
        rawToken ?? (sessionKey ? sessionStorage.getItem(sessionKey) : null);

    const toast = useToast();
    const { user } = useAuth();
    const [event, setEvent] = useState<Event | null>(null);
    const eventRef = useRef<Event | null>(event);
    eventRef.current = event;
    useEffect(() => {
        eventRef.current = event;
    }, [event]);
    const [guest, setGuest] = useState<Guest | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const navigate = useNavigate();
    const [isAdminMode, setIsAdminMode] = useState(false);
    const [editingSection, setEditingSection] = useState<SectionId | null>(null);
    const [showTemplateMenu, setShowTemplateMenu] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<string>(searchParams.get('category') || 'auto');
    const [showCategoryMenu, setShowCategoryMenu] = useState(false);
    const [showAllThemes, setShowAllThemes] = useState(false);

    // RSVP Status tracking
    const [rsvpSuccess, setRsvpSuccess] = useState(false);
    const [rsvpIsPreview, setRsvpIsPreview] = useState(false);
    const [confirmedGuestToken, setConfirmedGuestToken] = useState<string | null>(null);
    const [buzonAnim, setBuzonAnim] = useState(false);
    const [rsvpChoice, setRsvpChoice] = useState<'yes' | 'no' | null>(null);
    const [confirmaSettings, setConfirmaSettings] = useState<{ enabled: boolean; business_number: string } | null>(null);
    const [publicRegistry, setPublicRegistry] = useState<PublicRegistryPayload | null>(null);
    const [showDeclineModal, setShowDeclineModal] = useState(false);
    const [declineReason, setDeclineReason] = useState('');
    const [whatsappOptIn, setWhatsappOptIn] = useState(true);
    const [envelopeOpened, setEnvelopeOpened] = useState(false);
    const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

    const isMockEventId = (id?: string | null) =>
        Boolean(id && (id.startsWith('mock-') || id.startsWith('demo-') || id.startsWith('evt-')));

    const baseSlug = slug?.replace(/-pro$|-premium$/, '');
    const currentVersion = slug?.endsWith('-premium') ? 'premium' : slug?.endsWith('-pro') ? 'pro' : 'classic';

    const demoIndex = CANONICAL_TEMPLATES.findIndex(
        t => t.slug === slug || (baseSlug && t.slug.replace(/-pro$|-premium$/, '') === baseSlug)
    );

    const isCanonicalDemoSlug = Boolean(
        (demoIndex !== -1) ||
        (baseSlug && DEMO_BASE_SLUGS.includes(baseSlug)) ||
        slug === 'boda-cinematica-motion-premium'
    );

    // ÚNICAMENTE es demo si corresponde a un slug oficial del catálogo de ejemplos
    // (o token-preview explícito) y NUNCA si se cargó un evento real desde la base de datos
    const isDemo = !isAdminMode && rawToken !== 'admin' && (
        rawToken === 'token-preview' ||
        (isCanonicalDemoSlug && (!event || isMockEventId(event.id)))
    );

    // Disponibilidad de WhatsApp: Add-on Confirma por WhatsApp o plan Concierge
    const isWhatsAppAvailable = Boolean(
        confirmaSettings?.enabled ||
        event?.theme_config?.confirma_whatsapp === true ||
        (event?.plan === 'concierge' && confirmaSettings?.enabled !== false)
    );

    // Visibilidad de la casilla en RSVP: requiere WhatsApp disponible Y toggle activo (true por defecto)
    const isWhatsAppRsvpVisible = Boolean(
        isWhatsAppAvailable &&
        event?.theme_config?.show_whatsapp_rsvp !== false &&
        event?.theme_config?.showWhatsAppRSVP !== false
    );

    // ── Theme name — derived from event config ──
    const themeName = event?.theme_config?.theme || 'classic';
    const isOwner = Boolean(user && event && user.id === event.user_id);

    useEffect(() => {
        if (!event || !user) return;
        const ownerMatch = user.id === event.user_id;
        const isGuestPreview = searchParams.get('preview') === 'guest';
        const wantsAdmin = rawToken === 'admin' || searchParams.get('edit') === '1' || (ownerMatch && !guestToken);
        if (wantsAdmin && ownerMatch && !isGuestPreview) {
            setIsAdminMode(true);
        }
    }, [user, event, rawToken, guestToken, searchParams]);

    const checkoutIntent = syncCheckoutIntent(event?.id, searchParams);
    const publishCta = event ? getPublishCta(checkoutIntent, event.id, themeName) : null;

    const buildCreateUrl = (themeId: string, eventType?: string) => {
        // Las plantillas Concierge no se crean solas: llevan a la página del plan Concierge
        if (isConciergeTemplate(themeId)) return CONCIERGE_PLAN_URL;
        const params = new URLSearchParams();
        for (const [k, v] of searchParams.entries()) {
            if (k.startsWith('utm_') || k === 'fbclid') {
                params.set(k, v);
            }
        }
        params.set('theme', themeId);
        if (eventType) params.set('tipo', eventType);
        return `/dashboard/new?${params.toString()}`;
    };

    // ── CSS Variable Theme Profiles ──────────────────────────────────
    // Each theme defines the full set of CSS variables consumed by
    // ALL existing components. Components never change — only variables do.
    const THEME_VARS: Record<string, {
        sectionBg: string; sectionBgAlt: string; cardBg: string;
        textPrimary: string; textSecondary: string;
        borderColor: string; cardBorder: string;
        accentOverride?: string; fontPreset: string;
        heroBg?: string; heroRadius?: string; cardRadius?: string;
    }> = {
        'cinematic-motion': {
            sectionBg: '#0F172A', sectionBgAlt: '#090D16', cardBg: '#182235',
            textPrimary: '#F8FAFC', textSecondary: '#94A3B8',
            borderColor: '#EAB30833', cardBorder: '#EAB30844',
            accentOverride: '#EAB308', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '16px',
        },
        'classic': {
            sectionBg: '#FAF8F5', sectionBgAlt: '#F5F2EC', cardBg: '#FFFFFF',
            textPrimary: '#2B2625', textSecondary: '#7A6E65',
            borderColor: '#E8E0D5', cardBorder: '#D4AF3744',
            accentOverride: '#C5A059', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '4px',
        },
        'classic-elegance': {
            sectionBg: '#FAF8F5', sectionBgAlt: '#F5F2EC', cardBg: '#FFFFFF',
            textPrimary: '#2B2625', textSecondary: '#7A6E65',
            borderColor: '#E8E0D5', cardBorder: '#C5A05944',
            accentOverride: '#C5A059', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '4px',
        },
        'classic-elegance-pro': {
            sectionBg: '#111111', sectionBgAlt: '#0A0A0A', cardBg: '#1A1A1A',
            textPrimary: '#F5E9C9', textSecondary: '#A39060',
            borderColor: '#D4AF3722', cardBorder: '#D4AF3740',
            accentOverride: '#D4AF37', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '4px',
        },
        'modern-minimalist': {
            sectionBg: '#FFFFFF', sectionBgAlt: '#F5F5F7', cardBg: '#F5F5F7',
            textPrimary: '#111111', textSecondary: '#555555',
            borderColor: '#E5E5E5', cardBorder: '#DDDDDD',
            accentOverride: '#475569',
            fontPreset: 'moderna', heroRadius: '0px', cardRadius: '0px',
        },
        'romantic-botanical': {
            sectionBg: '#FDFBF7', sectionBgAlt: '#F4F7F1', cardBg: '#FFFFFF',
            textPrimary: '#2C2C2C', textSecondary: '#6B7280',
            borderColor: '#E5E7EB', cardBorder: '#9E6B6B33',
            accentOverride: '#9E6B6B', fontPreset: 'romantica-playfair',
            heroRadius: '0px', cardRadius: '4px',
        },
        'floral-symmetry': {
            sectionBg: '#FAF7F5', sectionBgAlt: '#F3EFEA', cardBg: '#FFFFFF',
            textPrimary: '#262223', textSecondary: '#6B6062',
            borderColor: '#E8DFD8', cardBorder: '#B8556826',
            accentOverride: '#B85568', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '8px',
        },
        'magazine': {
            sectionBg: '#FFFFFF', sectionBgAlt: '#F8F9FA', cardBg: '#FFFFFF',
            textPrimary: '#111111', textSecondary: '#4A4A4A',
            borderColor: '#222222', cardBorder: '#111111',
            accentOverride: '#E63946', fontPreset: 'moderna',
            heroRadius: '0px', cardRadius: '0px',
        },
        'newspaper': {
            sectionBg: '#FFFFFF', sectionBgAlt: '#F7F6F3', cardBg: '#FFFFFF',
            textPrimary: '#1A1A1A', textSecondary: '#5C5C5C',
            borderColor: '#1A1A1A26', cardBorder: '#1A1A1A',
            accentOverride: '#1A1A1A', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '0px',
        },
        'luxury-gold': {
            sectionBg: '#0B0B0B', sectionBgAlt: '#141414', cardBg: '#1F1F1F',
            textPrimary: '#F5D76E', textSecondary: '#A39060',
            borderColor: '#D4AF3733', cardBorder: '#D4AF3744',
            accentOverride: '#D4AF37', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '4px',
        },
        'split-screen': {
            sectionBg: '#F8FAFC', sectionBgAlt: '#EFF6FF', cardBg: '#FFFFFF',
            textPrimary: '#0F172A', textSecondary: '#64748B',
            borderColor: '#CBD5E1', cardBorder: '#38BDF833',
            accentOverride: '#38BDF8', fontPreset: 'moderna',
            heroRadius: '0px', cardRadius: '12px',
        },
        'astronauta': {
            sectionBg: '#F3F0EA', sectionBgAlt: '#DCE6F2', cardBg: '#FFFFFF',
            textPrimary: '#22324A', textSecondary: '#55627A',
            borderColor: '#D3DEEB', cardBorder: '#D3DEEB',
            accentOverride: '#F2A65A', fontPreset: 'moderna',
            heroRadius: '30px', cardRadius: '30px',
        },
        'nube-de-miel': {
            sectionBg: '#FAF7F1', sectionBgAlt: '#DBE8F5', cardBg: '#FFFFFF',
            textPrimary: '#13243A', textSecondary: '#5A6B80',
            borderColor: '#D9E4F0', cardBorder: '#E3ECF6',
            accentOverride: '#0F2A4A', fontPreset: 'elegante',
            heroRadius: '26px', cardRadius: '26px',
        },
        'sirenita': {
            sectionBg: '#FBF8F4', sectionBgAlt: '#F2EBF8', cardBg: '#FFFFFF',
            textPrimary: '#4A3D66', textSecondary: '#7A6B8F',
            borderColor: '#EBE1F5', cardBorder: '#EBE1F5',
            accentOverride: '#6B4E9B', fontPreset: 'romantica',
            heroRadius: '32px', cardRadius: '32px',
        },
        'gotico-suave': {
            sectionBg: '#E9E6E6', sectionBgAlt: '#E9E6E6', cardBg: '#F7F3EA',
            textPrimary: '#141414', textSecondary: '#3A3A3A',
            borderColor: '#14141433', cardBorder: '#141414',
            accentOverride: '#141414', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '0px',
        },
        'lacre-rojo': {
            sectionBg: '#FFFFFF', sectionBgAlt: '#FFFFFF', cardBg: '#FFFFFF',
            textPrimary: '#111111', textSecondary: '#3A3A3A',
            borderColor: '#11111133', cardBorder: '#11111122',
            accentOverride: '#111111', fontPreset: 'moderna',
            heroRadius: '0px', cardRadius: '0px',
        },
        'bodegon-nocturno': {
            sectionBg: '#F3F0EA', sectionBgAlt: '#F3F0EA', cardBg: '#F3F0EA',
            textPrimary: '#141210', textSecondary: '#3D3833',
            borderColor: '#14121033', cardBorder: '#14121022',
            accentOverride: '#141210', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '0px',
        },
        'unicornio': {
            sectionBg: '#FDFBFB', sectionBgAlt: '#FBF0F6', cardBg: '#FFFFFF',
            textPrimary: '#5E4A72', textSecondary: '#8A7A9C',
            borderColor: '#EFE3F5', cardBorder: '#EFE3F5',
            accentOverride: '#B58BD1', fontPreset: 'divertida',
            heroRadius: '32px', cardRadius: '32px',
        },
        'castillo': {
            sectionBg: '#FFF8FB', sectionBgAlt: '#F6EEFB', cardBg: '#FFFFFF',
            textPrimary: '#5B3D82', textSecondary: '#806A9C',
            borderColor: '#ECDCAE', cardBorder: '#ECDCAE',
            accentOverride: '#8A5BC4', fontPreset: 'romantica',
            heroRadius: '32px', cardRadius: '32px',
        },
        'arcoiris': {
            sectionBg: '#FBF6FF', sectionBgAlt: '#F3ECFF', cardBg: '#FFFFFF',
            textPrimary: '#5A4880', textSecondary: '#84759F',
            borderColor: '#EADFF9', cardBorder: '#EADFF9',
            accentOverride: '#8F62D6', fontPreset: 'divertida',
            heroRadius: '32px', cardRadius: '32px',
        },
        'convivio': {
            sectionBg: '#FFFAF3', sectionBgAlt: '#FDF0F4', cardBg: '#FFFFFF',
            textPrimary: '#5C4A52', textSecondary: '#8B7880',
            borderColor: '#F6DCE6', cardBorder: '#F6DCE6',
            accentOverride: '#EF7FA6', fontPreset: 'divertida',
            heroRadius: '30px', cardRadius: '30px',
        },
        'juguetes': {
            sectionBg: '#FBF6EC', sectionBgAlt: '#EAF3FC', cardBg: '#FFFFFF',
            textPrimary: '#2B3A52', textSecondary: '#5C6B80',
            borderColor: '#D7E6F6', cardBorder: '#D7E6F6',
            accentOverride: '#E5483E', fontPreset: 'divertida',
            heroRadius: '30px', cardRadius: '30px',
        },
        'capibaras': {
            sectionBg: '#FDF6F4', sectionBgAlt: '#FBEEEE', cardBg: '#FFFFFF',
            textPrimary: '#5B4537', textSecondary: '#8A7263',
            borderColor: '#F2DFD6', cardBorder: '#F2DFD6',
            accentOverride: '#C9895E', fontPreset: 'divertida',
            heroRadius: '30px', cardRadius: '30px',
        },
        'perritos': {
            sectionBg: '#FFFBEF', sectionBgAlt: '#FFF6DC', cardBg: '#FFFFFF',
            textPrimary: '#5A4230', textSecondary: '#87715E',
            borderColor: '#F1E2B9', cardBorder: '#F1E2B9',
            accentOverride: '#D39B2A', fontPreset: 'divertida',
            heroRadius: '30px', cardRadius: '30px',
        },
        'mariposas': {
            sectionBg: '#FDF9FC', sectionBgAlt: '#F8EEF7', cardBg: '#FFFFFF',
            textPrimary: '#5C4468', textSecondary: '#87739A',
            borderColor: '#F0E0F2', cardBorder: '#F0E0F2',
            accentOverride: '#B97AD6', fontPreset: 'romantica',
            heroRadius: '30px', cardRadius: '30px',
        },
        'globos3d': {
            sectionBg: '#F7F9FD', sectionBgAlt: '#EEF4FB', cardBg: '#FFFFFF',
            textPrimary: '#44506A', textSecondary: '#73809A',
            borderColor: '#DFE8F6', cardBorder: '#DFE8F6',
            accentOverride: '#EC96B4', fontPreset: 'divertida',
            heroRadius: '30px', cardRadius: '30px',
        },
        'piloto': {
            sectionBg: '#F6EFE0', sectionBgAlt: '#EFE4CF', cardBg: '#FFFFFF',
            textPrimary: '#1F2F52', textSecondary: '#556080',
            borderColor: '#E6D6B2', cardBorder: '#E6D6B2',
            accentOverride: '#C9A14A', fontPreset: 'divertida',
            heroRadius: '30px', cardRadius: '30px',
        },
        'babyshower': {
            sectionBg: '#FBF7EF', sectionBgAlt: '#E9F1FA', cardBg: '#FFFFFF',
            textPrimary: '#5B5147', textSecondary: '#8A7F73',
            borderColor: '#DFE8F4', cardBorder: '#DFE8F4',
            accentOverride: '#8FADD8', fontPreset: 'divertida',
            heroRadius: '30px', cardRadius: '30px',
        },
        'bomberos': {
            sectionBg: '#FFF8F2', sectionBgAlt: '#FFF1E3', cardBg: '#FFFFFF',
            textPrimary: '#3A2A24', textSecondary: '#6E5A50',
            borderColor: '#F3D7C4', cardBorder: '#F3D7C4',
            accentOverride: '#D62B2B', fontPreset: 'divertida',
            heroRadius: '30px', cardRadius: '30px',
        },
        'policias': {
            sectionBg: '#F2F5F7', sectionBgAlt: '#E9EEF2', cardBg: '#FFFFFF',
            textPrimary: '#44597A', textSecondary: '#6B7A8F',
            borderColor: '#DBE3EA', cardBorder: '#DBE3EA',
            accentOverride: '#44597A', fontPreset: 'divertida',
            heroRadius: '30px', cardRadius: '30px',
        },
        'hadas': {
            sectionBg: '#FDF7F6', sectionBgAlt: '#FCEFEE', cardBg: '#FFFFFF',
            textPrimary: '#7A4A4D', textSecondary: '#946A6C',
            borderColor: '#F2DCD9', cardBorder: '#F2DCD9',
            accentOverride: '#D9767A', fontPreset: 'romantica',
            heroRadius: '30px', cardRadius: '30px',
        },
        'hadita': {
            sectionBg: '#FDF3EF', sectionBgAlt: '#F9E6DF', cardBg: '#FFFFFF',
            textPrimary: '#7A4F5E', textSecondary: '#9A7582',
            borderColor: '#F4DCDF', cardBorder: '#F4DCDF',
            accentOverride: '#E08AA8', fontPreset: 'romantica',
            heroRadius: '30px', cardRadius: '30px',
        },
        'pase-abordar': {
            sectionBg: '#F3EEE4', sectionBgAlt: '#EBE4D6', cardBg: '#FFFFFF',
            textPrimary: '#1B2742', textSecondary: '#4F5A72',
            borderColor: '#D9D0BF', cardBorder: '#D9D0BF',
            accentOverride: '#0F1E3A', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '14px',
        },
        'sobre-marino': {
            sectionBg: '#FBF8F2', sectionBgAlt: '#F2ECE0', cardBg: '#FFFFFF',
            textPrimary: '#13213F', textSecondary: '#4B5670',
            borderColor: '#D9D0BF', cardBorder: '#D9D0BF',
            accentOverride: '#B8913F', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '14px',
        },
        'terciopelo-vino': {
            sectionBg: '#F6EFE6', sectionBgAlt: '#EFE4D8', cardBg: '#FFFFFF',
            textPrimary: '#3A0D17', textSecondary: '#6E4D55',
            borderColor: '#DDD3C6', cardBorder: '#DDD3C6',
            accentOverride: '#6B1626', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '10px',
        },
        'azul-acuarela': {
            sectionBg: '#FBF9F5', sectionBgAlt: '#F7F4EE', cardBg: '#FFFFFF',
            textPrimary: '#2D3A52', textSecondary: '#56647E',
            borderColor: '#DDD3C6', cardBorder: '#DDD3C6',
            accentOverride: '#6F88AA', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '10px',
        },
        'editorial-bn': {
            sectionBg: '#0C0C0C', sectionBgAlt: '#F4F2EE', cardBg: '#151515',
            textPrimary: '#F4F2EE', textSecondary: '#BDBAB4',
            borderColor: '#333333', cardBorder: '#333333',
            accentOverride: '#F4F2EE', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '0px',
        },
        'rosas-noche': {
            sectionBg: '#F7F1E6', sectionBgAlt: '#EFE7D8', cardBg: '#FFFFFF',
            textPrimary: '#1D241F', textSecondary: '#4B514B',
            borderColor: '#DDD3C6', cardBorder: '#DDD3C6',
            accentOverride: '#1D241F', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '10px',
        },
        'salvia-eucalipto': {
            sectionBg: '#F8F5EE', sectionBgAlt: '#F5F1E8', cardBg: '#FFFFFF',
            textPrimary: '#2F3A2C', textSecondary: '#56614F',
            borderColor: '#DDD3C6', cardBorder: '#DDD3C6',
            accentOverride: '#6F7F62', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '10px',
        },
        'malva-empolvado': {
            sectionBg: '#F6EFEE', sectionBgAlt: '#F0E6E4', cardBg: '#FFFFFF',
            textPrimary: '#3D2C35', textSecondary: '#6B5560',
            borderColor: '#DDD3C6', cardBorder: '#DDD3C6',
            accentOverride: '#8E5F71', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '10px',
        },
        'dulcelandia': {
            sectionBg: '#FFF6F8', sectionBgAlt: '#FDEEF5', cardBg: '#FFFFFF',
            textPrimary: '#5B4057', textSecondary: '#8D7189',
            borderColor: '#F0DCE8', cardBorder: '#F0DCE8',
            accentOverride: '#F0679B', fontPreset: 'divertida',
            heroRadius: '30px', cardRadius: '30px',
        },
        'tienda-dulces': {
            sectionBg: '#FBF7FF', sectionBgAlt: '#EFE6FB', cardBg: '#FFFFFF',
            textPrimary: '#4F3F63', textSecondary: '#7F6F93',
            borderColor: '#F0DCE8', cardBorder: '#F0DCE8',
            accentOverride: '#EF5D93', fontPreset: 'divertida',
            heroRadius: '30px', cardRadius: '30px',
        },
        'pueblo-papel': {
            sectionBg: '#F8F4EB', sectionBgAlt: '#F4EFE4', cardBg: '#FFFFFF',
            textPrimary: '#47513F', textSecondary: '#7A816F',
            borderColor: '#DDD3C0', cardBorder: '#DDD3C0',
            accentOverride: '#6F7F62', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'bordado-lujo': {
            sectionBg: '#F8F4EB', sectionBgAlt: '#F3ECDD', cardBg: '#FFFFFF',
            textPrimary: '#3E3A30', textSecondary: '#7D7464',
            borderColor: '#DDD3C0', cardBorder: '#DDD3C0',
            accentOverride: '#8E2B2B', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'epoca-bonita': {
            sectionBg: '#FBF6EE', sectionBgAlt: '#F6EFE4', cardBg: '#FFFFFF',
            textPrimary: '#4A3A2E', textSecondary: '#8A7663',
            borderColor: '#DDD3C0', cardBorder: '#DDD3C0',
            accentOverride: '#9B2F2A', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'noche-velas': {
            sectionBg: '#1D1611', sectionBgAlt: '#241B15', cardBg: '#241B15',
            textPrimary: '#EFE6D6', textSecondary: '#C8B89C',
            borderColor: '#DDD3C0', cardBorder: '#DDD3C0',
            accentOverride: '#D9B46A', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'posada-mexicana': {
            sectionBg: '#FFFAF0', sectionBgAlt: '#F8EFE2', cardBg: '#FFFFFF',
            textPrimary: '#3D2A20', textSecondary: '#7A5A47',
            borderColor: '#E3D6C3', cardBorder: '#E3D6C3',
            accentOverride: '#B3261E', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'posada-linea': {
            sectionBg: '#FFFAF0', sectionBgAlt: '#F8EFE2', cardBg: '#FFFFFF',
            textPrimary: '#3D2A20', textSecondary: '#7A5A47',
            borderColor: '#E3D6C3', cardBorder: '#E3D6C3',
            accentOverride: '#B3261E', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'cuadros-escoceses': {
            sectionBg: '#FFFEFB', sectionBgAlt: '#F6F1E8', cardBg: '#FFFFFF',
            textPrimary: '#1F4A37', textSecondary: '#3F6650',
            borderColor: '#E3D6C3', cardBorder: '#E3D6C3',
            accentOverride: '#C8102E', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'rayas-rojas': {
            sectionBg: '#F8F3EA', sectionBgAlt: '#F4EDE2', cardBg: '#FFFFFF',
            textPrimary: '#3D4A3F', textSecondary: '#6E7A6E',
            borderColor: '#E3D6C3', cardBorder: '#E3D6C3',
            accentOverride: '#A5162A', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'holly-jolly': {
            sectionBg: '#FBF4E6', sectionBgAlt: '#F8EEDB', cardBg: '#FFFFFF',
            textPrimary: '#2F5233', textSecondary: '#4D6B4F',
            borderColor: '#E3D6C3', cardBorder: '#E3D6C3',
            accentOverride: '#B03A2E', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'casita-nevada': {
            sectionBg: '#FBF8F2', sectionBgAlt: '#F1F4F1', cardBg: '#FFFFFF',
            textPrimary: '#3F4B44', textSecondary: '#6C7A72',
            borderColor: '#DCE3DD', cardBorder: '#DCE3DD',
            accentOverride: '#B02A2A', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'brindis-oro': {
            sectionBg: '#121010', sectionBgAlt: '#1A1715', cardBg: '#1D1A17',
            textPrimary: '#EFE4CC', textSecondary: '#CBB98F',
            borderColor: '#3A332B', cardBorder: '#3A332B',
            accentOverride: '#D9B15A', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'globos-champana': {
            sectionBg: '#121010', sectionBgAlt: '#1A1715', cardBg: '#1D1A17',
            textPrimary: '#EFE4CC', textSecondary: '#CBB98F',
            borderColor: '#3A332B', cardBorder: '#3A332B',
            accentOverride: '#D8B56C', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'noche-disco': {
            sectionBg: '#F5F1EA', sectionBgAlt: '#ECE6DC', cardBg: '#FFFFFF',
            textPrimary: '#1B1B1B', textSecondary: '#555555',
            borderColor: '#E3D9CB', cardBorder: '#E3D9CB',
            accentOverride: '#111111', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'cena-gala': {
            sectionBg: '#121010', sectionBgAlt: '#1A1715', cardBg: '#1D1A17',
            textPrimary: '#EFE4CC', textSecondary: '#CBB98F',
            borderColor: '#3A332B', cardBorder: '#3A332B',
            accentOverride: '#E2BE6C', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'cierre-brillante': {
            sectionBg: '#0F1828', sectionBgAlt: '#142036', cardBg: '#1D1A17',
            textPrimary: '#F2EAD9', textSecondary: '#D0C4A5',
            borderColor: '#3A332B', cardBorder: '#3A332B',
            accentOverride: '#D8B05A', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'perlas-champana': {
            sectionBg: '#F8F3EB', sectionBgAlt: '#F3ECE1', cardBg: '#FFFFFF',
            textPrimary: '#5A4733', textSecondary: '#8C7659',
            borderColor: '#E3D9CB', cardBorder: '#E3D9CB',
            accentOverride: '#B08A4A', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'soiree-deco': {
            sectionBg: '#1F2638', sectionBgAlt: '#252D42', cardBg: '#1D1A17',
            textPrimary: '#E8E3D6', textSecondary: '#B9B3A3',
            borderColor: '#3A332B', cardBorder: '#3A332B',
            accentOverride: '#C4A46A', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'esmoquin': {
            sectionBg: '#0B0B0D', sectionBgAlt: '#131316', cardBg: '#1D1A17',
            textPrimary: '#ECECEC', textSecondary: '#B4B4B4',
            borderColor: '#3A332B', cardBorder: '#3A332B',
            accentOverride: '#F2F2F2', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'fuegos-plata': {
            sectionBg: '#0B0B0D', sectionBgAlt: '#131316', cardBg: '#1D1A17',
            textPrimary: '#ECECEC', textSecondary: '#B4B4B4',
            borderColor: '#3A332B', cardBorder: '#3A332B',
            accentOverride: '#E6E6E6', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'arco-dorado': {
            sectionBg: '#121010', sectionBgAlt: '#1A1715', cardBg: '#1D1A17',
            textPrimary: '#EFE4CC', textSecondary: '#CBB98F',
            borderColor: '#3A332B', cardBorder: '#3A332B',
            accentOverride: '#CDA15C', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'brillo-oro': {
            sectionBg: '#EFE9E0', sectionBgAlt: '#E8E2D9', cardBg: '#FFFFFF',
            textPrimary: '#2B2620', textSecondary: '#6B6255',
            borderColor: '#E3D9CB', cardBorder: '#E3D9CB',
            accentOverride: '#1D1A16', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'monos-rojos': {
            sectionBg: '#F7F4F1', sectionBgAlt: '#F1ECE7', cardBg: '#FFFFFF',
            textPrimary: '#7E1A1A', textSecondary: '#9B4A4A',
            borderColor: '#E3D9CB', cardBorder: '#E3D9CB',
            accentOverride: '#8E1B1B', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'mesa-nochevieja': {
            sectionBg: '#F3ECE2', sectionBgAlt: '#E7EADF', cardBg: '#FFFFFF',
            textPrimary: '#6E2A24', textSecondary: '#94574F',
            borderColor: '#E3D9CB', cardBorder: '#E3D9CB',
            accentOverride: '#9C2B2B', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '12px',
        },
        'monograma': {
            sectionBg: '#F6F4EF', sectionBgAlt: '#ECE4D6', cardBg: '#FBFAF6',
            textPrimary: '#1C1C1C', textSecondary: '#6A6459',
            borderColor: '#D9D2C4', cardBorder: '#D9D2C4',
            accentOverride: '#1C1C1C', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '2px',
        },
        'medianoche': {
            sectionBg: '#0B1A3D', sectionBgAlt: '#0B1A3D', cardBg: '#FFFFFF',
            textPrimary: '#E9EDF6', textSecondary: '#C9D0DE',
            borderColor: '#C6CEDA', cardBorder: '#C6CEDA',
            accentOverride: '#13295C', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '4px',
        },
        'relicario': {
            sectionBg: '#FFFFFF', sectionBgAlt: '#FFFFFF', cardBg: '#FFFFFF',
            textPrimary: '#111111', textSecondary: '#6A6A6A',
            borderColor: '#111111', cardBorder: '#111111',
            accentOverride: '#141414', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '18px',
        },
        'lienzo': {
            sectionBg: '#FFFFFF', sectionBgAlt: '#FAFAFA', cardBg: '#FAFAFA',
            textPrimary: '#161616', textSecondary: '#5F5F5F',
            borderColor: '#ECECEC', cardBorder: '#ECECEC',
            accentOverride: '#161616', fontPreset: 'moderna',
            heroRadius: '0px', cardRadius: '22px',
        },
        'memorias': {
            sectionBg: '#F6F4EF', sectionBgAlt: '#F1EEE7', cardBg: '#FBFAF6',
            textPrimary: '#141414', textSecondary: '#5B5B58',
            borderColor: '#D9D7D0', cardBorder: '#D9D7D0',
            accentOverride: '#141414', fontPreset: 'moderna',
            heroRadius: '0px', cardRadius: '6px',
        },
        'olivo': {
            sectionBg: '#F6F2E6', sectionBgAlt: '#EBE3D2', cardBg: '#F9F6EC',
            textPrimary: '#2E2A1F', textSecondary: '#5D5743',
            borderColor: '#B9AD8A', cardBorder: '#B9AD8A',
            accentOverride: '#6B7A2E', fontPreset: 'moderna',
            heroRadius: '0px', cardRadius: '18px',
        },
        'rosas': {
            sectionBg: '#F8F2EA', sectionBgAlt: '#F6EFE6', cardBg: '#FCF8F2',
            textPrimary: '#4A2028', textSecondary: '#6F4B4F',
            borderColor: '#E6D3C4', cardBorder: '#E6D3C4',
            accentOverride: '#7A2E3A', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '4px',
        },
        'hacienda': {
            sectionBg: '#F8F1E6', sectionBgAlt: '#F4EFE6', cardBg: '#FCF8F0',
            textPrimary: '#4A3328', textSecondary: '#7A5D4E',
            borderColor: '#E8CFC0', cardBorder: '#E8CFC0',
            accentOverride: '#C4704F', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '4px',
        },
        'dulce-espera': {
            sectionBg: '#F8F1E5', sectionBgAlt: '#E3EBF4', cardBg: '#FFFAF1',
            textPrimary: '#3D3129', textSecondary: '#6E5C4D',
            borderColor: '#E4D3B2', cardBorder: '#E4D3B2',
            accentOverride: '#B8863E', fontPreset: 'elegante',
            heroRadius: '0px', cardRadius: '6px',
        },
        'anturio-vino': {
            sectionBg: '#D9D7D3', sectionBgAlt: '#E3E0DA', cardBg: '#F4EFE6',
            textPrimary: '#3B1A1F', textSecondary: '#6A4A4A',
            borderColor: '#CDBFAE', cardBorder: '#5C1A2622',
            accentOverride: '#5C1A26', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '2px',
        },
        'dinosaurios': {
            sectionBg: '#FBF8F1', sectionBgAlt: '#EEF4EC', cardBg: '#FFFFFF',
            textPrimary: '#5B544B', textSecondary: '#857C70',
            borderColor: '#DFE9DC', cardBorder: '#DFE9DC',
            accentOverride: '#E2A845', fontPreset: 'divertida',
            heroRadius: '30px', cardRadius: '30px',
        },
        'lirio-vainilla': {
            sectionBg: '#DCDCD2', sectionBgAlt: '#E6E5DD', cardBg: '#FBFAF6',
            textPrimary: '#1D1D1B', textSecondary: '#55554F',
            borderColor: '#C9C8BD', cardBorder: '#1D1D1B22',
            accentOverride: '#1D1D1B', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '2px',
        },
        'collage': {
            sectionBg: '#F7F4EF', sectionBgAlt: '#EDE8E1', cardBg: '#FFFDF9',
            textPrimary: '#332C27', textSecondary: '#786C65',
            borderColor: '#D4C4B0', cardBorder: '#B07D6244',
            accentOverride: '#B07D62', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '8px',
        },
        'passport': {
            sectionBg: '#EEF4F8', sectionBgAlt: '#E1E8ED', cardBg: '#FFFFFF',
            textPrimary: '#0B2545', textSecondary: '#5C748D',
            borderColor: '#BFD1DF', cardBorder: '#13407433',
            accentOverride: '#134074', fontPreset: 'moderna',
            heroRadius: '4px', cardRadius: '8px',
        },
        'polaroid-vintage': {
            sectionBg: '#EAE3D9', sectionBgAlt: '#DDD6CC', cardBg: '#FFFDF9',
            textPrimary: '#3D312A', textSecondary: '#7A6B61',
            borderColor: '#C4B8AC', cardBorder: '#C87D5544',
            accentOverride: '#C87D55', fontPreset: 'romantica',
            heroRadius: '0px', cardRadius: '2px',
        },
        'neon-glow': {
            sectionBg: '#0A0014', sectionBgAlt: '#0F051D', cardBg: '#1A0933',
            textPrimary: '#00F0FF', textSecondary: '#B57EDC',
            borderColor: '#FF007F44', cardBorder: '#FF007F66',
            accentOverride: '#FF007F', fontPreset: 'moderna',
            heroRadius: '0px', cardRadius: '16px',
        },
        'whimsical-kids': {
            sectionBg: '#FFF9EC', sectionBgAlt: '#FFF0F3', cardBg: '#FFFFFF',
            textPrimary: '#2C3E50', textSecondary: '#7F8C8D',
            borderColor: '#FFD3DC', cardBorder: '#FF6B6B44',
            accentOverride: '#FF6B6B', fontPreset: 'divertida',
            heroRadius: '16px', cardRadius: '24px',
        },
        'kids-farm': {
            sectionBg: '#F0FDF4', sectionBgAlt: '#FEFCE8', cardBg: '#FFFFFF',
            textPrimary: '#1E293B', textSecondary: '#475569',
            borderColor: '#BBF7D0', cardBorder: '#F59E0B66',
            accentOverride: '#15803D', fontPreset: 'divertida',
            heroRadius: '24px', cardRadius: '28px',
        },
        'gamer-party': {
            sectionBg: '#0B0F19', sectionBgAlt: '#080C14', cardBg: '#111827',
            textPrimary: '#F9FAFB', textSecondary: '#9CA3AF',
            borderColor: '#1E293B', cardBorder: '#10B98144',
            accentOverride: '#10B981', fontPreset: 'moderna',
            heroRadius: '24px', cardRadius: '20px',
        },
        'pixel-craft': {
            sectionBg: '#3D2817', sectionBgAlt: '#2A1A0E', cardBg: '#523A28',
            textPrimary: '#FFFFFF', textSecondary: '#FEF3C7',
            borderColor: '#85532A', cardBorder: '#22C55E66',
            accentOverride: '#22C55E', fontPreset: 'divertida',
            heroRadius: '0px', cardRadius: '0px',
        },
        'rainbow-pop': {
            sectionBg: '#FAFAF9', sectionBgAlt: '#F0FDF4', cardBg: '#FFFFFF',
            textPrimary: '#1E293B', textSecondary: '#64748B',
            borderColor: '#BAE6FD', cardBorder: '#38BDF866',
            accentOverride: '#EC4899', fontPreset: 'divertida',
            heroRadius: '28px', cardRadius: '28px',
        },
        'reveal-bw': {
            sectionBg: '#FFFFFF', sectionBgAlt: '#F4F4F5', cardBg: '#FFFFFF',
            textPrimary: '#0A0A0A', textSecondary: '#525252',
            borderColor: '#E4E4E7', cardBorder: '#0A0A0A',
            accentOverride: '#0A0A0A', fontPreset: 'moderna',
            heroRadius: '0px', cardRadius: '24px',
        },
        'reveal-duo': {
            sectionBg: '#FAFAFA', sectionBgAlt: '#F0F9FF', cardBg: '#FFFFFF',
            textPrimary: '#1E293B', textSecondary: '#64748B',
            borderColor: '#E2E8F0', cardBorder: '#38BDF844',
            accentOverride: '#0284C7', fontPreset: 'divertida',
            heroRadius: '24px', cardRadius: '24px',
        },
    };

    const userCfg = event?.theme_config || {};
    const activeVars = THEME_VARS[themeName] || THEME_VARS['classic'];

    // Prioridad: 1. Elección explícita del usuario -> 2. Variable del perfil del tema
    const sectionBg     = userCfg.section_bg_color || userCfg.sectionBgColor || activeVars.sectionBg;
    const sectionBgAlt  = userCfg.section_bg_alt_color || userCfg.sectionBgAltColor || activeVars.sectionBgAlt;
    const cardBg        = userCfg.card_bg_color || userCfg.cardBgColor || activeVars.cardBg;

    // Regla 80/15/5 y salvaguarda de contraste estricta:
    // NUNCA usar primary_color como fallback de text_primary.
    // Si la superficie de fondo es oscura, el texto DEBE ser claro. Si es clara, el texto DEBE ser oscuro.
    const rawTextPrimary   = userCfg.text_primary || userCfg.textPrimary || activeVars.textPrimary;
    const rawTextSecondary = userCfg.text_secondary || userCfg.textSecondary || activeVars.textSecondary;
    const bgIsDark = isDarkColor(sectionBg);

    const textPrimary = bgIsDark
        ? (isDarkColor(rawTextPrimary) ? (activeVars.textPrimary && !isDarkColor(activeVars.textPrimary) ? activeVars.textPrimary : '#F8FAFC') : rawTextPrimary)
        : (!isDarkColor(rawTextPrimary) ? (activeVars.textPrimary && isDarkColor(activeVars.textPrimary) ? activeVars.textPrimary : '#1E293B') : rawTextPrimary);

    const textSecondary = bgIsDark
        ? (isDarkColor(rawTextSecondary) ? (activeVars.textSecondary && !isDarkColor(activeVars.textSecondary) ? activeVars.textSecondary : '#CBD5E1') : rawTextSecondary)
        : (!isDarkColor(rawTextSecondary) ? (activeVars.textSecondary && isDarkColor(activeVars.textSecondary) ? activeVars.textSecondary : '#64748B') : rawTextSecondary);

    const isDarkPalette = userCfg.color_palette_id === 'negro-dorado' || bgIsDark;
    const borderColor   = userCfg.border_color || userCfg.borderColor || (isDarkPalette ? '#262A30' : activeVars.borderColor);
    const cardBorder    = userCfg.card_border || userCfg.cardBorder || (isDarkPalette ? 'rgba(212, 175, 55, 0.25)' : activeVars.cardBorder);

    // ACENTOS y BOTONES: el usuario tiene prioridad sobre activeVars.accentOverride
    const _accentColor = userCfg.accent_color || userCfg.accentColor || activeVars.accentOverride || userCfg.primary_color || '#BD7474';
    const _buttonColor = userCfg.button_color || userCfg.buttonColor || userCfg.primary_color || userCfg.primaryColor || activeVars.accentOverride || '#1B2E1D';
    const accentContrast = getContrastColor(_accentColor);
    const buttonContrast = getContrastColor(_buttonColor);

    const globalStyles = {
        '--section-bg':        sectionBg,
        '--section-bg-alt':    sectionBgAlt,
        '--card-bg':           cardBg,
        '--text-primary':      textPrimary,
        '--text-secondary':    textSecondary,
        '--border-color':      borderColor,
        '--card-border':       cardBorder,
        '--accent-contrast':   accentContrast,
        '--button-contrast':   buttonContrast,
        '--color-accent-raw':  _accentColor,
        '--color-button-raw':  _buttonColor,
        '--theme-card-radius': activeVars.cardRadius || '24px',
        '--theme-hero-radius': activeVars.heroRadius || '0px',
    } as React.CSSProperties;

    // Apply font theme attribute and custom CSS - MUST be before any conditional returns
    useEffect(() => {
        const cfg = event?.theme_config || {};
        const preset = activeVars.fontPreset || cfg.typography_preset || cfg.typographyPreset || 'romantica';
        document.documentElement.setAttribute('data-theme-font', preset);

        // Skip font loading until the real event has loaded — `themeName` falls back
        // to 'classic' (fontPreset 'elegante') while `event` is still null, and we
        // don't want that transient default fetching a font this invitation may
        // never actually use.
        if (event) {
            // Playfair Display / Inter / Plus Jakarta Sans are loaded globally in index.html.
            // Everything else here is a decorative font only some presets/themes need, so
            // it's fetched on demand instead of shipping on every page of the site.
            const decorativeFonts = [
                ...(TYPOGRAPHY_PRESET_FONTS[preset] || []),
                ...(THEME_DECORATIVE_FONTS[cfg.theme as string] || []),
            ];
            if (decorativeFonts.length > 0) loadGoogleFonts(decorativeFonts);
        }

        return () => {
            document.documentElement.removeAttribute('data-theme-font');
        };
    }, [event, activeVars.fontPreset]);

    // Custom CSS Injected from theme_config (Plan Pro/Concierge)
    const customStyles = event?.theme_config?.custom_css || '';

    // Form states for General Registration
    const [guestName, setGuestName] = useState('');
    const [error, setError] = useState<string | null>(null);

    const qrCanvasRef = useRef<HTMLCanvasElement>(null);
    const qrCardRef = useRef<HTMLDivElement>(null);
    const qrCardDesktopRef = useRef<HTMLDivElement>(null);
    const qrCardModalRef = useRef<HTMLDivElement>(null);
    const [notFound, setNotFound] = useState(false);
    const [isAdminOpen, setIsAdminOpen] = useState(false);
    const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
    const [deviceView, setDeviceView] = useState<'mobile' | 'desktop'>('desktop');

    // PLUS ONES States
    const [isAccompanied, setIsAccompanied] = useState(false);
    const [showPlusOnesModal, setShowPlusOnesModal] = useState(false);
    const [showRsvpModal, setShowRsvpModal] = useState(false);
    const [adultsCount, setAdultsCount] = useState(1);
    const [kidsCount, setKidsCount] = useState(0);

    // Bloquear scroll de document.body mientras haya un modal abierto (declinación, acompañantes o popup RSVP)
    useEffect(() => {
        if (typeof document === 'undefined') return;
        if (showDeclineModal || showPlusOnesModal || showRsvpModal) {
            const originalOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            return () => {
                document.body.style.overflow = originalOverflow;
            };
        }
    }, [showDeclineModal, showPlusOnesModal, showRsvpModal]);

    const KEY_MAPPINGS: Record<string, string> = {
        showMap:          'show_map',
        showCountdown:    'show_countdown',
        showGallery:      'show_gallery',
        showDetails:      'show_details',
        showGifts:        'show_gifts',
        showWhatsAppRSVP: 'show_whatsapp_rsvp',
        showItinerary:    'show_itinerary',
        showMessage:      'show_message',
        showChambelanes:  'show_chambelanes',
        showHotels:       'show_hotels',
        showGuestWelcome: 'show_guest_welcome',
        showEnvelope:     'show_envelope',
        showHeroPhoto:    'show_hero_photo'
    };

    const handleUpdateFeature = async (keyOrUpdates: string | Record<string, any>, value?: any) => {
        const currentEvent = eventRef.current;
        if (!currentEvent) return;
        
        const updates: Record<string, any> = typeof keyOrUpdates === 'string'
            ? { [keyOrUpdates]: value }
            : keyOrUpdates;

        const baseThemeConfig = currentEvent.theme_config || {};

        // Guardamos los valores previos de las claves afectadas para revertir SOLO estas en caso de error
        const previousKeys: Record<string, any> = {};
        for (const k of Object.keys(updates)) {
            previousKeys[k] = (baseThemeConfig as any)[k];
        }

        // Feedback local instantáneo (UI reactiva)
        const updatedConfig = { 
            ...baseThemeConfig, 
            ...updates 
        };

        // Si cambiamos de tema, sincronizamos automáticamente fotos de portada, colores y tipografía del preset
        if (updates.theme) {
            const syncedPhotos = syncHeroPhotoForNewTheme(baseThemeConfig, updates.theme);
            Object.assign(updatedConfig, syncedPhotos);
            if (THEME_PRESET_PROFILES[updates.theme]) {
                const profile = THEME_PRESET_PROFILES[updates.theme];
                updatedConfig.primaryColor = profile.primaryColor;
                updatedConfig.primary_color = profile.primaryColor;
                updatedConfig.accentColor = profile.accentColor;
                updatedConfig.accent_color = profile.accentColor;
                updatedConfig.cardBgColor = profile.cardBgColor;
                updatedConfig.card_bg_color = profile.cardBgColor;
                updatedConfig.buttonColor = profile.primaryColor;
                updatedConfig.button_color = profile.primaryColor;
                updatedConfig.heroTextColor = profile.heroTextColor;
                updatedConfig.hero_text_color = profile.heroTextColor;
                updatedConfig.heroBgColor = profile.heroBgColor;
                updatedConfig.hero_bg_color = profile.heroBgColor;
                updatedConfig.typographyPreset = profile.typographyPreset;
                updatedConfig.typography_preset = profile.typographyPreset;
            }
        }
        
        // Sincronizamos con el formato legacy (snake_case)
        for (const [k, v] of Object.entries(updates)) {
            const legacyKey = KEY_MAPPINGS[k];
            if (legacyKey) {
                previousKeys[legacyKey] = (baseThemeConfig as any)[legacyKey];
                (updatedConfig as any)[legacyKey] = v;
            }
        }
        
        // Actualizamos ref síncronamente y estado de forma funcional
        eventRef.current = { ...currentEvent, theme_config: updatedConfig };
        setEvent(prev => prev ? ({ ...prev, theme_config: updatedConfig }) : prev);
        
        try {
            if (currentEvent.id && !currentEvent.id.toString().startsWith('demo-')) {
                const { data: updated, error: updateError } = await supabase
                    .from('events')
                    .update({ theme_config: updatedConfig })
                    .eq('id', currentEvent.id)
                    .select('id');

                if (updateError) throw updateError;

                if (!updated || updated.length === 0) {
                    console.warn('Supabase update affected 0 rows, check RLS or mock mode');
                }
            }

            toast.success('¡Guardado!');
        } catch (err: any) {
            console.error('[SYNC_ERROR]', err);
            if (rawToken === 'token-preview' || !user || currentEvent.id.toString().startsWith('demo-')) {
                toast.success('¡Guardado en vista previa!');
            } else {
                toast.error('Error al guardar: ' + (err.message || 'Error de red'));
                // Revertir únicamente las claves que fueron modificadas en esta llamada
                const revertedConfig = { ...(eventRef.current?.theme_config || {}) };
                for (const [k, v] of Object.entries(previousKeys)) {
                    if (v === undefined) {
                        delete (revertedConfig as any)[k];
                    } else {
                        (revertedConfig as any)[k] = v;
                    }
                }
                if (eventRef.current) {
                    eventRef.current = { ...eventRef.current, theme_config: revertedConfig };
                }
                setEvent(prev => prev ? ({ ...prev, theme_config: revertedConfig }) : prev);
            }
        }
    };

    const handleApplyPalette = async (palette: ColorPalette) => {
        const updates = getColorPaletteThemeConfig(palette);
        await handleUpdateFeature(updates);
    };

    const handleResetColorPalette = async () => {
        const currentEvent = eventRef.current;
        if (!currentEvent) return;
        const baseConfig = { ...(currentEvent.theme_config || {}) };
        COLOR_OVERRIDE_KEYS.forEach((k) => {
            delete baseConfig[k];
        });
        eventRef.current = { ...currentEvent, theme_config: baseConfig };
        setEvent(prev => prev ? ({ ...prev, theme_config: baseConfig }) : prev);
        try {
            if (currentEvent.id && !currentEvent.id.toString().startsWith('demo-')) {
                await supabase
                    .from('events')
                    .update({ theme_config: baseConfig })
                    .eq('id', currentEvent.id);
            }
            toast.success('Colores originales de la plantilla restaurados');
        } catch (e) {
            console.error('Error resetting color palette:', e);
        }
    };

    const handleUpdateEventColumn = async (columnOrUpdates: string | Record<string, any>, value?: any) => {
        const currentEvent = eventRef.current;
        if (!currentEvent) return;
        
        const updates: Record<string, any> = typeof columnOrUpdates === 'string'
            ? { [columnOrUpdates]: value }
            : columnOrUpdates;

        // Guardamos los valores previos de las columnas afectadas para revertir SOLO estas en caso de error
        const previousColumnValues: Record<string, any> = {};
        for (const k of Object.keys(updates)) {
            previousColumnValues[k] = (currentEvent as any)[k];
        }

        // Actualizamos ref síncronamente y estado de forma funcional
        eventRef.current = { ...currentEvent, ...updates };
        setEvent(prev => prev ? ({ ...prev, ...updates }) : prev);
        
        try {
            if (currentEvent.id && !currentEvent.id.toString().startsWith('demo-')) {
                const { error } = await supabase
                    .from('events')
                    .update(updates)
                    .eq('id', currentEvent.id);

                if (error) throw error;
            }
            toast.success('¡Guardado!');
        } catch (err: any) {
            console.error('[SYNC_ERROR]', err);
            if (rawToken === 'token-preview' || !user || currentEvent.id.toString().startsWith('demo-')) {
                toast.success('¡Guardado en vista previa!');
            } else {
                toast.error('Error al guardar: ' + (err.message || 'Error de red'));
                // Revertir únicamente las columnas modificadas por esta llamada
                if (eventRef.current) {
                    eventRef.current = { ...eventRef.current, ...previousColumnValues };
                }
                setEvent(prev => prev ? ({ ...prev, ...previousColumnValues }) : prev);
            }
        }
    };

    const handleCloseSectionEditor = (savedSectionId?: SectionId) => {
        setEditingSection(null);
        if (!savedSectionId) return;

        const targetId = savedSectionId === 'countdown' ? 'hero' : savedSectionId;
        setTimeout(() => {
            const el = document.getElementById(targetId);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                el.classList.add('section-save-highlight');
                setTimeout(() => {
                    el.classList.remove('section-save-highlight');
                }, 1300);
            }
        }, 100);
    };

    const downloadQR = useCallback(async (isDesktop: boolean = false, isModal: boolean = false) => {
        const targetRef = isModal ? qrCardModalRef.current : (isDesktop ? qrCardDesktopRef.current : qrCardRef.current);
        if (!targetRef || !event) return;
        
        try {
            setSubmitting(true);
            const dataUrl = await toPng(targetRef, {
                cacheBust: true,
                backgroundColor: '#F9F8F6',
                quality: 1,
                pixelRatio: 2 // Alta resolución
            });
            
            const link = document.createElement('a');
            link.download = `Pase_${guestName.replace(/\s+/g, '_') || 'Invitado'}.png`;
            link.href = dataUrl;
            link.click();
            
            toast.success('¡Pase guardado en tu dispositivo!');
        } catch (err: any) {
            console.error('Error generating QR image:', err);
            toast.error('No se pudo generar la imagen. Intenta tomar una captura de pantalla.');
        } finally {
            setSubmitting(false);
        }
    }, [event, guestName]);

    const currentCategoryParam = searchParams.get('category');
    useEffect(() => {
        if (!slug) return;
        fetchEventAndGuest();
    }, [slug, guestToken, currentCategoryParam]);

    useEffect(() => {
        if (!event) return;
        trackEvent('view_item', {
            item_id: event.slug || event.id,
            item_name: event.title,
            item_category: event.event_type || 'invitacion'
        });
    }, [event?.id, event?.slug]);

    const applyWizardPreviewOverlay = (baseEvent: Event, directWiz?: any): Event => {
        try {
            // SOLO aplicar si explícitamente se solicita vista previa del wizard (?wizard_preview=1)
            // Esto evita que las plantillas del catálogo (/ejemplos) se sobrescriban con datos del asistente
            const isWizardPreview = searchParams.get('wizard_preview') === '1';
            if (!isWizardPreview) return baseEvent;

            // 1. Prioritize direct data or parent/top window global variable (immune to iframe storage partitioning)
            let wiz: any = directWiz;
            if (!wiz) {
                try {
                    if (typeof window !== 'undefined') {
                        if (window.parent && (window.parent as any).__INVITTO_WIZARD_DATA__) {
                            wiz = (window.parent as any).__INVITTO_WIZARD_DATA__;
                        } else if (window.top && (window.top as any).__INVITTO_WIZARD_DATA__) {
                            wiz = (window.top as any).__INVITTO_WIZARD_DATA__;
                        } else if ((window as any).__INVITTO_WIZARD_DATA__) {
                            wiz = (window as any).__INVITTO_WIZARD_DATA__;
                        }
                    }
                } catch (crossOriginErr) {
                    // Cross-origin restriction fallback
                }
            }

            // 2. Fallback to storage
            if (!wiz) {
                try {
                    const raw = sessionStorage.getItem('invitto_wizard_preview_data') || localStorage.getItem('invitto_wizard_preview_data');
                    if (raw) wiz = JSON.parse(raw);
                } catch (storageErr) {
                    // storage failed
                }
            }

            if (!wiz || typeof wiz !== 'object') return baseEvent;

            const updated: Event = { ...baseEvent };
            if (wiz.title) updated.title = wiz.title;
            if (wiz.event_type) updated.event_type = wiz.event_type;
            if (wiz.date_time) updated.date_time = wiz.date_time;
            if (wiz.venue_name) updated.venue_name = wiz.venue_name;
            if (wiz.venue_address) updated.venue_address = wiz.venue_address;
            if (wiz.venue_address || wiz.venue_name) {
                updated.maps_link = `https://maps.google.com/?q=${encodeURIComponent(wiz.venue_address || wiz.venue_name)}`;
            }
            if (wiz.dress_code) updated.dress_code = wiz.dress_code;
            if (wiz.rsvp_deadline) updated.rsvp_deadline = wiz.rsvp_deadline;

            const baseThemeConfig = (baseEvent.theme_config || {}) as Record<string, any>;
            const updatedConfig = { ...baseThemeConfig };

            // Respetar el tema original de la plantilla seleccionada (e.g. newspaper, gamer-party, etc.)
            // Solo aplicar wiz.theme si la plantilla base no tenía tema definido o es la base genérica
            if (wiz.theme && (!baseThemeConfig.theme || baseEvent.slug?.includes('sofia-mateo'))) {
                updatedConfig.theme = wiz.theme;
            }
            if (wiz.venue_time) updatedConfig.venue_time = wiz.venue_time;
            if (wiz.misa_name) updatedConfig.misa_name = wiz.misa_name;
            if (wiz.misa_time) updatedConfig.misa_time = wiz.misa_time;
            if (wiz.misa_address) {
                updatedConfig.misa_address = wiz.misa_address;
                updatedConfig.misa_maps_link = `https://maps.google.com/?q=${encodeURIComponent(wiz.misa_address)}`;
            }
            if (wiz.dress_code) updatedConfig.dress_code = wiz.dress_code;

            // Limpiar notas de dress code hardcodeadas del demo (e.g. "Vestido floral / Garden party")
            delete updatedConfig.dress_code_notes;
            delete updatedConfig.dressCodeNotes;
            delete updatedConfig.dresscode;

            if (wiz.title) {
                updatedConfig.title = wiz.title;
                updatedConfig.baby_name = wiz.title;
                if (wiz.title.includes(' o ') || wiz.title.includes(' O ')) {
                    const parts = wiz.title.replace(/[¿?]/g, '').split(/\s+[oO]\s+/);
                    if (parts[0]) updatedConfig.boy_name = parts[0].trim();
                    if (parts[1]) updatedConfig.girl_name = parts[1].trim();
                }
            }

            // Actualizar recepción con los datos reales del usuario
            updatedConfig.reception = {
                name: wiz.venue_name || updatedConfig.reception?.name || 'Salón de Eventos',
                location: wiz.venue_address || updatedConfig.reception?.location || wiz.venue_name || '',
                time: wiz.venue_time || updatedConfig.reception?.time || '20:00'
            };

            // Actualizar misa / ceremonia con los datos reales del usuario
            if (wiz.misa_name) {
                updatedConfig.ceremony = {
                    name: wiz.misa_name,
                    location: wiz.misa_address || wiz.misa_name,
                    time: wiz.misa_time || '18:00'
                };
            } else {
                delete updatedConfig.ceremony;
            }

            // Generar itinerario dinámico adaptado a los datos reales del usuario (eliminando datos de viñedo o demo)
            const dynamicSchedule: any[] = [];
            if (wiz.misa_name) {
                dynamicSchedule.push({
                    time: wiz.misa_time || '18:00',
                    event: 'Ceremonia Religiosa',
                    location: wiz.misa_name
                });
            }
            if (wiz.venue_name) {
                dynamicSchedule.push({
                    time: wiz.venue_time || '20:00',
                    event: 'Recepción y Brindis',
                    location: wiz.venue_name
                });
                dynamicSchedule.push({
                    time: '21:30',
                    event: 'Cena de Gala',
                    location: wiz.venue_name
                });
                dynamicSchedule.push({
                    time: '23:00',
                    event: 'Fiesta & Pista de Baile',
                    location: wiz.venue_name
                });
            }
            if (dynamicSchedule.length > 0) {
                updatedConfig.schedule = dynamicSchedule;
            }

            // Limpiar padres y padrinos mock que no corresponden a lo ingresado por el usuario
            delete updatedConfig.parents;
            delete updatedConfig.padrinos;

            // Actualizar hashtag personalizado según el título ingresado
            if (wiz.title) {
                const cleanSlug = wiz.title.replace(/[^a-zA-Z0-9]/g, '');
                if (cleanSlug) updatedConfig.hashtag = `#${cleanSlug}`;
            }

            // Mensaje de bienvenida limpio y acorde
            if (wiz.title) {
                updatedConfig.message = `Con gran alegría e ilusión, queremos compartir con ustedes este día tan especial. ¡Esperamos contar con su valiosa presencia!`;
            }

            // Manejo de hoteles: si el usuario especificó hotel, mostrarlo; si no, limpiar hoteles mock
            if (wiz.hotel_name) {
                const hotelItem = {
                    name: wiz.hotel_name,
                    address: wiz.hotel_address || '',
                    distance: wiz.hotel_address || '',
                    code: wiz.hotel_code || '',
                    discount: wiz.hotel_code ? `Código especial: ${wiz.hotel_code}` : (wiz.hotel_address || 'Tarifa para invitados'),
                    isRecommended: true
                };
                updatedConfig.hotel_name = wiz.hotel_name;
                updatedConfig.hotel_address = wiz.hotel_address;
                updatedConfig.hotel_code = wiz.hotel_code;
                updatedConfig.hotels = [hotelItem];
                updatedConfig.accommodations = {
                    enabled: true,
                    hotels: [hotelItem]
                };
                updatedConfig.showHotels = true;
            } else {
                updatedConfig.hotels = [];
                updatedConfig.accommodations = { enabled: false, hotels: [] };
                updatedConfig.showHotels = false;
            }

            // Manejo de regalos en la vista previa del wizard
            if (wiz.showGifts === false || wiz.show_gifts === false || wiz.gift_registry_type === 'none') {
                updatedConfig.showGifts = false;
                updatedConfig.show_gifts = false;
                updatedConfig.gift_registry_type = 'none';
                updatedConfig.gift_message = wiz.gift_message || 'Su presencia es el mejor regalo';
                updatedConfig.registry_items = [];
            } else if (wiz.showGifts === true || wiz.show_gifts === true) {
                updatedConfig.showGifts = true;
                updatedConfig.show_gifts = true;
                if (wiz.gift_registry_type) updatedConfig.gift_registry_type = wiz.gift_registry_type;
                if (wiz.gift_message) updatedConfig.gift_message = wiz.gift_message;
            }

            // Manejo de foto de portada en la vista previa del wizard
            if (wiz.hero_image_url || wiz.heroImage) {
                const img = wiz.hero_image_url || wiz.heroImage;
                updatedConfig.hero_image_url = img;
                updatedConfig.heroImage = img;
            }

            updated.theme_config = updatedConfig;
            return updated;
        } catch (e) {
            console.warn('Failed to apply wizard preview overlay', e);
            return baseEvent;
        }
    };

    // Escuchar actualizaciones en tiempo real enviadas por postMessage desde el asistente
    useEffect(() => {
        const handleMessage = (e: MessageEvent) => {
            if (e.data?.type === 'INVITTO_WIZARD_DATA_UPDATE' && e.data?.data) {
                setEvent(prev => prev ? applyWizardPreviewOverlay(prev, e.data.data) : prev);
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, []);

    const refreshPublicRegistry = useCallback(async () => {
        const exactSlug = eventRef.current?.slug;
        if (!exactSlug || !import.meta.env.VITE_SUPABASE_URL) return;
        try {
            const { data, error: regErr } = await supabase.rpc('get_public_registry', { p_slug: exactSlug });
            if (!regErr && data && (data as PublicRegistryPayload)?.registry?.is_visible) {
                setPublicRegistry(data as PublicRegistryPayload);
            } else {
                setPublicRegistry(null);
            }
        } catch {
            // keep existing state on transient error
        }
    }, []);

    const fetchEventAndGuest = async () => {
        setLoading(true);
        setNotFound(false);
        setEvent(null);
        setPublicRegistry(null);
        setGuest(null);
        setRsvpSuccess(false);
        setRsvpChoice(null);
        setRsvpIsPreview(false);
        setConfirmedGuestToken(null);
        setError(null);

        const normalizedSlug = (slug || '').trim();
        let decodedSlug = normalizedSlug;
        try {
            decodedSlug = decodeURIComponent(normalizedSlug);
        } catch {
            decodedSlug = normalizedSlug;
        }

        if (!normalizedSlug) {
            setNotFound(true);
            setLoading(false);
            return;
        }

        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(normalizedSlug);
        const isWizardPreview = searchParams.get('wizard_preview') === '1';
        const categoryParam = searchParams.get('category');

        const prepareDemoEvent = (ev: Event): Event => {
            const withWiz = applyWizardPreviewOverlay(ev);
            return applyCategoryDemoOverlay(withWiz, categoryParam);
        };

        // Solo permitir mocks para slugs EXACTOS del catálogo oficial de ejemplos (cero búsqueda difusa ni prefijos)
        const isOfficialShowcaseSlug = (candidate: string): boolean => {
            if (!candidate) return false;
            if (candidate === 'boda-cinematica-motion-premium') return true;
            if (CANONICAL_TEMPLATES.some(t => t.slug === candidate)) return true;
            const candidateBase = candidate.replace(/-pro$|-premium$/, '');
            return DEMO_BASE_SLUGS.includes(candidateBase);
        };

        const exactShowcaseMock = isOfficialShowcaseSlug(decodedSlug)
            ? MOCK_EVENTS.find(e => e.slug === decodedSlug)
            : undefined;

        // Fast-path ÚNICAMENTE para vistas previas explícitas de plantillas del catálogo oficial o sin Supabase configurado
        if (exactShowcaseMock && (isWizardPreview || rawToken === 'token-preview' || !import.meta.env.VITE_SUPABASE_URL)) {
            setEvent(prepareDemoEvent(exactShowcaseMock));
            if (guestToken) {
                const mockGuest = MOCK_GUESTS.find(g => g.guest_token === guestToken);
                setGuest(mockGuest || null);
            }
            setLoading(false);
            return;
        }

        if (!import.meta.env.VITE_SUPABASE_URL) {
            setNotFound(true);
            setLoading(false);
            return;
        }

        // Fuente única de verdad: resolución exacta por id (UUID) o slug exacto en events
        const baseQuery = supabase.from('events').select('*');
        const slugCandidates = Array.from(new Set([normalizedSlug, decodedSlug].filter(Boolean)));
        const { data: eventData, error: eventError } = await (
            isUuid
                ? baseQuery.eq('id', normalizedSlug)
                : slugCandidates.length === 1
                    ? baseQuery.eq('slug', slugCandidates[0])
                    : baseQuery.in('slug', slugCandidates)
        ).maybeSingle();

        if (eventError || !eventData) {
            // Fallback a MOCK_EVENTS ÚNICAMENTE si es un slug exacto del catálogo oficial de ejemplos
            if (exactShowcaseMock) {
                setEvent(prepareDemoEvent(exactShowcaseMock));
                if (guestToken) {
                    const mockGuest = MOCK_GUESTS.find(g => g.guest_token === guestToken);
                    setGuest(mockGuest || null);
                }
                setLoading(false);
                return;
            }

            console.error('Event not found for slug:', decodedSlug, eventError || '');
            setEvent(null);
            setNotFound(true);
            setLoading(false);
            return;
        }
        setEvent(applyWizardPreviewOverlay(eventData));

        if (eventData?.id && import.meta.env.VITE_SUPABASE_URL) {
            supabase
                .from('confirma_settings')
                .select('enabled, business_number')
                .eq('event_id', eventData.id)
                .maybeSingle()
                .then(
                    ({ data }) => {
                        if (data) setConfirmaSettings(data);
                    },
                    (e: any) => {
                        console.warn('Could not fetch confirma_settings:', e);
                    }
                );

            if (eventData.slug) {
                supabase
                    .rpc('get_public_registry', { p_slug: eventData.slug })
                    .then(
                        ({ data, error: regErr }) => {
                            if (!regErr && data && (data as PublicRegistryPayload)?.registry?.is_visible) {
                                setPublicRegistry(data as PublicRegistryPayload);
                            } else {
                                setPublicRegistry(null);
                            }
                        },
                        () => {
                            setPublicRegistry(null);
                        }
                    );
            }
        }

        const isOwner = Boolean(user && user.id === eventData.user_id);
        const isGuestPreview = searchParams.get('preview') === 'guest';
        const wantsAdmin = rawToken === 'admin' || searchParams.get('edit') === '1' || (isOwner && !guestToken);

        if (wantsAdmin && isOwner && !isGuestPreview) {
            setIsAdminMode(true);
        } else if (rawToken === 'admin' && !isOwner) {
            console.warn('[SECURITY] Admin access denied: not the event owner.');
        }

        // If it's admin mode or owner preview, skip guest fetching
        if (rawToken === 'admin' || (isOwner && !isGuestPreview && !guestToken)) {
             setLoading(false);
             return;
        }

        if (guestToken) {
            try {
                // Validar si el token parece un UUID válido antes de consultar al RPC
                const isTokenUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(guestToken);
                
                if (isTokenUuid) {
                    const { data, error: rpcError } = await supabase.rpc('get_guest_by_token', {
                        p_token: guestToken,
                        p_slug: eventData.slug
                    });

                    if (!rpcError && data && data.guest) {
                        const guestData = data.guest as Guest;
                        const rsvpData = data.rsvp;

                        setGuest(guestData);
                        setGuestName(guestData.name);

                        // Inicialización predeterminada según capacidad del invitado (Acompañantes adicionales)
                        if (guestData.max_plus_ones > 0) {
                            setIsAccompanied(true);
                            setAdultsCount(guestData.max_plus_ones);
                        }

                        // Procesar RSVP existente si lo hay
                        if (rsvpData) {
                            try {
                                const msg = rsvpData.message || '';
                                const adultsMatch = msg.match(/Adultos: (\d+)/);
                                const kidsMatch = msg.match(/Niños: (\d+)/);
                                if (adultsMatch) {
                                    setAdultsCount(parseInt(adultsMatch[1]));
                                    setIsAccompanied(true);
                                }
                                if (kidsMatch) setKidsCount(parseInt(kidsMatch[1]));
                            } catch (e) {
                                console.error('Error parsing RSVP counts', e);
                            }
                            if (rsvpData.status === 'yes' || rsvpData.status === 'no') {
                                setRsvpChoice(rsvpData.status as 'yes' | 'no');
                                setConfirmedGuestToken(guestData.guest_token || guestData.id || null);
                                setRsvpIsPreview(false);
                                setRsvpSuccess(true);
                            }
                        }

                        // Persistir token en sesión y limpiar URL
                        if (sessionKey && rawToken) {
                            sessionStorage.setItem(sessionKey, rawToken);
                            window.history.replaceState({}, '', window.location.pathname);
                        }
                    } else if (rpcError) {
                        console.error('RPC Error fetching guest:', rpcError);
                    }
                } else {
                    console.log('Token is not a valid UUID:', guestToken);
                }
            } catch (err) {
                console.warn('Guest fetch failed:', err);
            }
        }
        setLoading(false);
    };

    const handleRsvp = async (status: 'yes' | 'no', customReason?: string) => {
        if (!event) {
            setError('No pudimos registrar tu confirmación, intenta de nuevo o contacta al anfitrión.');
            return;
        }

        let cleanedName = guestName.trim();
        const isPreviewToken = Boolean(
            rawToken === 'admin' ||
            rawToken === 'preview' ||
            rawToken === 'token-preview' ||
            guestToken === 'admin' ||
            guestToken === 'preview' ||
            guestToken === 'token-preview' ||
            searchParams.get('wizard_preview') === '1' ||
            searchParams.get('preview') === 'true' ||
            searchParams.get('preview') === 'draft'
        );

        if (!cleanedName) {
            if (guest?.name) {
                cleanedName = guest.name.trim();
            } else if (isDemo || isPreviewToken) {
                cleanedName = 'Invitado de Ejemplo';
                setGuestName('Invitado de Ejemplo');
            } else {
                setError('Por favor ingresa tu nombre completo');
                return;
            }
        }

        setSubmitting(true);
        setError(null);

        try {
            const totalPlusOnes = (status === 'yes' && isAccompanied) ? (adultsCount + kidsCount) : 0;
            const detailNote = (status === 'yes' && isAccompanied) ? `[Acompañantes - Adultos: ${adultsCount}, Niños: ${kidsCount}]` : '';
            const finalReason = customReason !== undefined ? customReason.trim() : declineReason.trim();
            const finalMessage = status === 'no'
                ? (finalReason ? `[Declinó] ${finalReason}` : 'Declinó asistencia')
                : (detailNote || 'Registro Directo');

            // Priorizar el ID real del invitado cargado para evitar confusiones de tokens antiguos
            const activeToken = guest?.id || guestToken;
            // Fuente única de verdad: siempre usar el slug real del evento cargado
            const resolvedSlug = event.slug;

            console.log('Submit RSVP Debug:', {
                slug: resolvedSlug,
                status,
                token: activeToken,
                totalPlusOnes,
                finalMessage
            });

            // Detectar modo preview / demo SOLO para tokens/modos reales de vista previa
            const isPreviewRsvp = Boolean(
                isDemo ||
                isPreviewToken ||
                activeToken === 'admin' ||
                activeToken === 'preview' ||
                activeToken === 'token-preview' ||
                activeToken?.startsWith('token-') ||
                guest?.id?.startsWith('guest-') ||
                isMockEventId(event?.id)
            );

            if (isPreviewRsvp) {
                console.log('Preview / Demo RSVP simulation: bypassing database RPC', { status, activeToken });
                setRsvpChoice(status);
                setRsvpIsPreview(true);
                setConfirmedGuestToken(null);
                setRsvpSuccess(true);
                setShowDeclineModal(false);
                if (guest) {
                    setGuest(prev => prev ? ({
                        ...prev,
                        status: status === 'yes' ? 'confirmed' : 'declined',
                        decline_reason: status === 'no' ? (finalReason || null) : null
                    }) : null);
                }
                return;
            }

            if (!resolvedSlug) {
                console.error('Missing event.slug for RSVP persistence', { eventId: event.id });
                throw new Error('missing_event_slug');
            }

            let rpcData: any = null;
            let usedFallbackRegister = false;

            if (activeToken) {
                // Confirmación con token personal (RPC Bypass RLS)
                const { data, error: rpcErr } = await supabase.rpc('submit_rsvp_by_token', {
                    p_token: activeToken,
                    p_slug: resolvedSlug,
                    p_status: status,
                    p_plus_ones: totalPlusOnes,
                    p_dietary: null,
                    p_message: finalMessage
                });
                if (rpcErr) {
                    console.error('RPC Submit Error:', rpcErr);
                    throw rpcErr;
                }
                rpcData = data;
            } else {
                // Registro público por nombre (RPC Bypass RLS) — incluye p_message para motivo de declinación
                let { data, error: rpcErr } = await supabase.rpc('register_rsvp_by_name', {
                    p_slug: resolvedSlug,
                    p_name: cleanedName,
                    p_status: status,
                    p_plus_ones: totalPlusOnes,
                    p_message: finalMessage
                });

                // Compatibilidad retroactiva si la BD aún tiene la firma anterior de 4 parámetros
                if (rpcErr && (rpcErr.code === 'PGRST202' || String(rpcErr.message || '').includes('register_rsvp_by_name'))) {
                    const fallback = await supabase.rpc('register_rsvp_by_name', {
                        p_slug: resolvedSlug,
                        p_name: cleanedName,
                        p_status: status,
                        p_plus_ones: totalPlusOnes
                    });
                    data = fallback.data;
                    rpcErr = fallback.error;
                    usedFallbackRegister = !rpcErr;
                }

                if (rpcErr) {
                    console.error('RPC Register Error:', rpcErr);
                    throw rpcErr;
                }
                rpcData = data;
            }

            // Verificar persistencia real: el RPC debe devolver una fila/objeto válido con guest_id o token
            const parsedRpc = typeof rpcData === 'string'
                ? (() => { try { return JSON.parse(rpcData); } catch { return null; } })()
                : rpcData;
            const rpcRecord = Array.isArray(parsedRpc) ? parsedRpc[0] : parsedRpc;
            const savedGuestId: string | null =
                rpcRecord && typeof rpcRecord === 'object'
                    ? (rpcRecord.guest_token || rpcRecord.guest_id || rpcRecord.id || rpcRecord.guest?.guest_token || rpcRecord.guest?.id || null)
                    : null;
            const isPersisted = Boolean(
                rpcRecord &&
                typeof rpcRecord === 'object' &&
                rpcRecord.success !== false &&
                typeof savedGuestId === 'string' &&
                savedGuestId.trim().length > 0
            );

            if (!isPersisted || !savedGuestId) {
                console.error('RPC RSVP did not confirm database persistence:', { rpcData, resolvedSlug, activeToken });
                throw new Error('unconfirmed_persistence');
            }

            // Si el registro público usó la firma anterior (4 args), persistir p_message vía submit_rsvp_by_token (SECURITY DEFINER)
            if (usedFallbackRegister && savedGuestId && (status === 'no' || finalReason || detailNote)) {
                await supabase
                    .rpc('submit_rsvp_by_token', {
                        p_token: savedGuestId,
                        p_slug: resolvedSlug,
                        p_status: status,
                        p_plus_ones: totalPlusOnes,
                        p_dietary: null,
                        p_message: finalMessage
                    })
                    .then(() => {}, () => {});
            }

            // Respaldo best-effort para sesiones con permiso UPDATE directo (p. ej. dueño del evento)
            const targetGuestId = guest?.id || savedGuestId;
            if (targetGuestId) {
                supabase
                    .from('guests')
                    .update({
                        whatsapp_opt_in: (status === 'yes' && isWhatsAppRsvpVisible) ? whatsappOptIn : false,
                        decline_reason: status === 'no' ? (finalReason || null) : null
                    })
                    .eq('id', targetGuestId)
                    .then(() => {}, () => {});
            }

            // Solo si la base confirmó el registro con un ID/token real, marcamos éxito y derivamos el pase QR
            const verifiedPassToken = guest?.guest_token || savedGuestId.trim();
            setConfirmedGuestToken(verifiedPassToken);
            setRsvpIsPreview(false);
            setRsvpChoice(status);
            setRsvpSuccess(true);
            setShowDeclineModal(false);

            const eventCategoria = event?.event_type || 'evento';

            if (typeof window !== 'undefined' && (window as any).fbq) {
                (window as any).fbq('trackCustom', 'InvitadoConfirmo', {
                    categoria: eventCategoria,
                    slug: resolvedSlug
                });
            }
            trackEvent('InvitadoConfirmo', {
                categoria: eventCategoria,
                slug: resolvedSlug,
                status: status,
                plus_ones: totalPlusOnes
            });
        } catch (err: any) {
            console.error('RSVP Full Error:', err);
            const friendlyError = 'No pudimos registrar tu confirmación, intenta de nuevo o contacta al anfitrión.';
            setRsvpSuccess(false);
            setRsvpIsPreview(false);
            setConfirmedGuestToken(null);
            setError(friendlyError);
            toast.error(friendlyError);
        } finally {
            setSubmitting(false);
        }
    };

    // Countdown timer effect
    useEffect(() => {
        if (!event) return;

        const updateCountdown = () => {
            const now = new Date().getTime();
            const eventTime = new Date(event.date_time).getTime();
            const distance = eventTime - now;

            if (distance > 0) {
                setCountdown({
                    days: Math.floor(distance / (1000 * 60 * 60 * 24)),
                    hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
                    minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
                    seconds: Math.floor((distance % (1000 * 60)) / 1000)
                });
            }
        };

        updateCountdown();
        const interval = setInterval(updateCountdown, 1000);

        return () => clearInterval(interval);
    }, [event]);

    // Broadcast para activar el modo/skin navideño en invitaciones de edición Navidad (Pro y Clásica)
    useEffect(() => {
        const currentTheme = event?.theme_config?.theme;
        const requestedCat = searchParams.get('category')?.toLowerCase().trim();
        const eventType = (event?.event_type || requestedCat || '').toLowerCase().trim();
        const isXmas = eventType === 'navidad' ||
            eventType === 'posada' ||
            Boolean(currentTheme?.startsWith('nav-')) ||
            (currentTheme ? ['pueblo-papel', 'bordado-lujo', 'epoca-bonita', 'noche-velas', 'posada-mexicana', 'posada-linea', 'cuadros-escoceses', 'rayas-rojas', 'holly-jolly', 'casita-nevada'].includes(currentTheme) : false);

        if (typeof window !== 'undefined') {
            (window as any).__INVITTO_CHRISTMAS_EVENT__ = isXmas;
            window.dispatchEvent(new CustomEvent('invitto:xmas-event-active', { detail: isXmas }));
        }
        return () => {
            if (typeof window !== 'undefined') {
                (window as any).__INVITTO_CHRISTMAS_EVENT__ = false;
                window.dispatchEvent(new CustomEvent('invitto:xmas-event-active', { detail: false }));
            }
        };
    }, [event?.event_type, event?.theme_config?.theme, searchParams]);

    // Generate calendar links
    const parseCalendarEventDate = (dt?: string | null): Date => {
        if (!dt) return new Date();
        const normalized = typeof dt === 'string' ? dt.trim().replace(' ', 'T') : dt;
        const d = new Date(normalized);
        return isNaN(d.getTime()) ? new Date() : d;
    };

    const fmtCalendarUtc = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

    const generateGoogleCalendarLink = () => {
        if (!event) return '#';
        const start = parseCalendarEventDate(event.date_time);
        const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);

        const title = event.title || 'Evento';
        const details = `Te esperamos en nuestra ${event.event_type === 'wedding' ? 'boda' : 'celebración'}.${typeof window !== 'undefined' ? `\n\nMás información: ${window.location.href}` : ''}`;
        const location = [event.venue_name, event.venue_address].filter(Boolean).join(', ');

        const params = new URLSearchParams({
            action: 'TEMPLATE',
            text: title,
            details,
            location,
        });

        return `https://calendar.google.com/calendar/render?${params.toString()}&dates=${fmtCalendarUtc(start)}/${fmtCalendarUtc(end)}`;
    };

    const handleDownloadICal = () => {
        if (!event) return;
        const start = parseCalendarEventDate(event.date_time);
        const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
        const esc = (s: string) => (s || '').replace(/[\\,;]/g, m => '\\' + m).replace(/\r?\n/g, '\\n');

        const icsContent = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Invitto//Invitaciones Digitales//ES',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'BEGIN:VEVENT',
            `UID:${(event.id || slug || 'evento')}-${start.getTime()}@invitto.com.mx`,
            `DTSTAMP:${fmtCalendarUtc(new Date())}`,
            `DTSTART:${fmtCalendarUtc(start)}`,
            `DTEND:${fmtCalendarUtc(end)}`,
            `SUMMARY:${esc(event.title || 'Evento')}`,
            `DESCRIPTION:${esc(`Te esperamos en nuestra ${event.event_type === 'wedding' ? 'boda' : 'celebración'}.${typeof window !== 'undefined' ? `\\n\\nMás información: ${window.location.href}` : ''}`)}`,
            `LOCATION:${esc([event.venue_name, event.venue_address].filter(Boolean).join(', '))}`,
            'STATUS:CONFIRMED',
            'END:VEVENT',
            'END:VCALENDAR',
        ].join('\r\n');

        try {
            const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `${(event.slug || slug || 'evento').replace(/[^a-zA-Z0-9_-]/g, '_')}.ics`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(url), 2000);
        } catch (err) {
            console.error('Error al generar archivo de calendario:', err);
        }
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-stone-50">
                <div className="text-center space-y-4">
                    <img 
                        src="/logo.png?v=3" 
                        alt="Invitto" 
                        className="h-10 sm:h-12 w-auto mx-auto animate-pulse object-contain drop-shadow-sm" 
                    />
                    <p className="text-stone-600 font-sans text-sm sm:text-base font-medium">Preparando tu invitación...</p>
                </div>
            </div>
        );
    }

    if (notFound || !event) {
        return (
            <div className="min-h-screen bg-stone-50 flex flex-col">
                {/* Header */}
                <header className="w-full px-6 py-5 border-b border-stone-200/80 bg-white/80 backdrop-blur-sm">
                    <Link to="/" className="text-2xl font-serif font-black tracking-tight text-stone-900">
                        Invitto<span className="text-[#DF3B94]">.</span>
                    </Link>
                </header>

                {/* Error content */}
                <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
                    <div className="max-w-md w-full bg-white rounded-3xl p-8 sm:p-10 shadow-xl border border-stone-200/80">
                        {/* Icon */}
                        <div className="w-16 h-16 rounded-2xl bg-pink-50 border border-pink-200/60 flex items-center justify-center mx-auto mb-6 text-[#DF3B94]">
                            <Heart className="h-8 w-8" />
                        </div>

                        {/* Message */}
                        <h1 className="text-2xl font-serif font-bold text-stone-900 mb-3">
                            Invitación no encontrada
                        </h1>
                        <p className="text-stone-500 text-sm leading-relaxed mb-8">
                            Es posible que el enlace haya expirado, que la invitación aún no esté disponible,
                            o que el link tenga un error tipográfico. Pide al organizador que te reenvíe el link correcto.
                        </p>

                        {/* Actions */}
                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                            <Link
                                to="/"
                                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#DF3B94] hover:bg-[#C52A7C] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-md shadow-pink-500/20"
                            >
                                <Home className="h-4 w-4" />
                                Ir al inicio
                            </Link>
                            <button
                                onClick={() => window.history.back()}
                                className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-stone-200 text-stone-600 hover:text-stone-900 text-xs font-semibold rounded-xl hover:bg-stone-50 transition-colors cursor-pointer"
                            >
                                Volver atrás
                            </button>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <footer className="w-full px-6 py-4 text-center">
                    <p className="text-xs text-stone-400">
                        ¿Quieres crear tu propia invitación?{' '}
                        <Link to="/" className="text-[#DF3B94] font-medium hover:underline">
                            Conoce Invitto
                        </Link>
                    </p>
                </footer>
            </div>
        );
    }

    if (!event.is_published) {
        const isOwner = user && user.id === event.user_id;

        if (isOwner) {
            // El anfitrión siempre puede ver su invitación completa en modo borrador
        } else {
            return (
                <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6 text-center">
                    <div className="max-w-md w-full bg-white rounded-3xl p-8 sm:p-12 shadow-xl border border-stone-200">
                        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center justify-center mx-auto mb-6">
                            <Lock className="h-8 w-8 text-amber-500" />
                        </div>
                        <h2 className="text-2xl font-serif font-bold text-stone-900 mb-2">Esta invitación aún no está activa</h2>
                        <p className="text-stone-500 text-sm leading-relaxed mb-6">
                            Pídele al anfitrión que active la invitación para que puedas ver los detalles y confirmar tu asistencia.
                        </p>
                        <Link
                            to="/"
                            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold tracking-wider transition-all"
                        >
                            <Home className="h-4 w-4" />
                            <span>Ir al inicio</span>
                        </Link>
                    </div>
                </div>
            );
        }
    }

    const eventDate = new Date(event.date_time);

    // ── Dynamic config from Visual Editor ──
    const cfg = event.theme_config || {};
    const isMonochromeTheme = cfg.theme === 'newspaper';
    // Locally overrides the theme's CSS variables to flip a section to a black
    // background with white text — used by a couple of sections in the
    // "Primera Plana" newspaper theme for the alternating black/white bands
    // seen in real newspaper spreads.
    const invertedPanelStyle: React.CSSProperties | undefined = isMonochromeTheme ? ({
        '--section-bg': '#242424',
        '--section-bg-alt': '#1A1A1A',
        '--card-bg': '#242424',
        '--card-border': '#3A3A3A',
        '--border-color': '#3A3A3A',
        '--text-primary': '#FFFFFF',
        '--text-secondary': '#B5B5B5',
        '--color-accent': '255 255 255',
        '--accent-contrast': '#1A1A1A',
    } as React.CSSProperties) : undefined;
    const heroTextColor = cfg.hero_text_color || cfg.heroTextColor || '#ffffff';
    const showHeroPhoto = resolveShowHeroPhoto(cfg, event?.event_type);
    const heroImageUrl = showHeroPhoto ? (cfg.hero_image_url || cfg.heroImage || null) : null;
    const heroCfg = showHeroPhoto ? cfg : { ...cfg, showHeroPhoto: false, show_hero_photo: false };
    const heroBgColor  = cfg.heroBgColor || cfg.hero_bg_color || '#1B2E1D';
    const subtitle = cfg.subtitle || '';
    const welcomeMessage = cfg.welcome_message || null;
    const venueTime = cfg.venue_time || null;

    // ── Typography — prefer theme font, fall back to user preset ──
    const typographyPreset = activeVars.fontPreset || cfg.typography_preset || cfg.typographyPreset || 'romantica';
    const fontMapping = {
        elegante:           { serif: 'Playfair Display', sans: 'Manrope' },
        moderna:            { serif: 'Outfit', sans: 'Inter' },
        romantica:          { serif: 'Libre Baskerville', sans: 'Lato' },
        'romantica-playfair': { serif: 'Playfair Display', sans: 'Lato' },
        divertida:          { serif: 'Fredoka', sans: 'Quicksand' },
    };
    const selectedFonts = fontMapping[typographyPreset as keyof typeof fontMapping] || fontMapping.romantica;

    // ── Compute accent hex RGB for color-accent variable ──
    const themeAccentHex = _accentColor.replace('#', '');
    const tR = parseInt(themeAccentHex.substring(0, 2), 16) || 197;
    const tG = parseInt(themeAccentHex.substring(2, 4), 16) || 160;
    const tB = parseInt(themeAccentHex.substring(4, 6), 16) || 89;
    const accentRgb = `${tR} ${tG} ${tB}`;
    // Legacy aliases used by older sections
    const accentColor = _accentColor;
    const buttonColor = _buttonColor;
    const primaryColor = _buttonColor;

    // ── Theme-specific style overrides ──
    // These inject on top of CSS variables for structural decoration per theme
    const isClassicTheme       = themeName === 'classic' || themeName === 'classic-elegance' || !themeName;
    const isClassicProTheme    = themeName === 'classic-elegance-pro';
    const isDarkTheme          = ['luxury-gold', 'neon-glow'].includes(themeName);
    const isModernTheme        = ['modern-minimalist', 'magazine', 'split-screen'].includes(themeName);
    const isBotanicalTheme     = themeName === 'romantic-botanical';
    const isFloralSymmetryTheme = themeName === 'floral-symmetry';
    const isWhimsicalKidsTheme = themeName === 'whimsical-kids';
    const isKidsFarmTheme      = themeName === 'kids-farm';
    const isGamerPartyTheme    = themeName === 'gamer-party';
    const isPixelCraftTheme    = themeName === 'pixel-craft';
    const isRainbowPopTheme    = themeName === 'rainbow-pop';
    const isCinematicMotionTheme = themeName === 'cinematic-motion';

    const themeSpecificCSS = isClassicTheme ? `
        /* ── Elegancia Clásica overrides ── */
        .invitation-content h2,
        .invitation-content h3 {
            color: ${_accentColor} !important;
            letter-spacing: 0.12em;
            text-transform: uppercase;
        }
        @media (max-width: 767px) {
            .invitation-content h2,
            .invitation-content h3 {
                letter-spacing: 0.04em !important;
            }
        }
        .invitation-content section {
            border-radius: 0 !important;
        }
        /* Buttons */
        .invitation-content button[class*="rounded-full"][style*="background"] {
            background: ${_buttonColor} !important;
            color: var(--button-contrast) !important;
        }
        /* Card borders */
        .invitation-content [class*="border-\\[var(--card-border)\\]"] {
            border-color: ${_accentColor}44 !important;
        }
        /* Section headings ornamental line */
        .invitation-content .text-4xl::after,
        .invitation-content .text-5xl::after {
            content: '';
            display: block;
            width: 60px;
            height: 1px;
            background: ${_accentColor};
            margin: 12px auto 0;
        }
    ` : isClassicProTheme ? `
        /* ── Elegancia Clásica Pro — dark editorial ── */

        /* Dark section backgrounds */
        .invitation-content {
            background-color: ${sectionBg} !important;
        }

        /* Headings */
        .invitation-content h2,
        .invitation-content h3 {
            color: ${_accentColor} !important;
            letter-spacing: 0.12em;
            text-transform: uppercase;
        }
        @media (max-width: 767px) {
            .invitation-content h2,
            .invitation-content h3 {
                letter-spacing: 0.04em !important;
            }
        }

        /* Main buttons */
        .invitation-content button[style*="background"],
        .invitation-content button.bg-accent,
        .invitation-content a.bg-accent {
            background: ${_buttonColor} !important;
            color: var(--button-contrast) !important;
            border-radius: 0 !important;
            letter-spacing: 0.15em;
            text-transform: uppercase;
            font-weight: 700;
        }
        .invitation-content [class*="rounded-3xl"],
        .invitation-content [class*="rounded-2xl"],
        .invitation-content [class*="rounded-full"] {
            border-radius: 4px !important;
        }

        /* Cards */
        .invitation-content [class*="shadow-xl"],
        .invitation-content [class*="shadow-2xl"] {
            box-shadow: 0 4px 24px rgba(0,0,0,0.5) !important;
        }
        .invitation-content [class*="border-\\[var(--card-border)\\]"] {
            border-color: ${_accentColor}40 !important;
        }

        /* Line under section headings */
        .invitation-content .text-4xl::after,
        .invitation-content .text-5xl::after {
            content: '';
            display: block;
            width: 40px;
            height: 1px;
            background: linear-gradient(to right, transparent, ${_accentColor}, transparent);
            margin: 10px auto 0;
        }

        /* Itinerary timeline */
        .invitation-content #itinerary .bg-stone-300 {
            background: ${_accentColor} !important;
        }
        .invitation-content #itinerary [class*="border-\\[var(--border-color)\\]"] {
            border-color: ${_accentColor}60 !important;
        }

        /* Outline buttons */
        .invitation-content button.border-accent,
        .invitation-content a.border-accent,
        .invitation-content button:not([style*="background"]):not(.bg-accent):not([class*="bg-"]):not([class*="text-"]) {
            border-color: ${_accentColor}60 !important;
            color: ${_accentColor} !important;
        }

        /* Footer */
        .invitation-content #footer {
            background: ${sectionBg} !important;
            border-top: 1px solid ${_accentColor}20;
        }
        .invitation-content #footer h2,
        .invitation-content #footer h3 {
            color: ${_accentColor} !important;
        }
    ` : isBotanicalTheme ? `
        /* ── Romántico Botánico (Invitto Pro) overrides ── */

        /* ── Global: botones ── */
        .invitation-content button[style*="background"],
        .invitation-content a > button[style*="background"] {
            background: ${_buttonColor} !important;
            color: var(--button-contrast) !important;
            border-radius: 0 !important;
            letter-spacing: 0.15em;
            text-transform: uppercase;
            font-weight: 700;
            box-shadow: none !important;
        }
        .invitation-content [class*="rounded-3xl"],
        .invitation-content [class*="rounded-2xl"],
        .invitation-content [class*="rounded-full"] {
            border-radius: 4px !important;
        }

        /* ── Headings ── */
        .invitation-content h2,
        .invitation-content h3 {
            color: ${_accentColor} !important;
            font-weight: 400;
        }
        .invitation-content h4 {
            color: ${_accentColor};
        }

        /* ── Ornamento en mensajes/welcome ── */
        .invitation-content #message .text-accent,
        .invitation-content #guest_welcome .text-accent {
            color: ${_accentColor} !important;
        }

        /* ── Cards: borde suave, sombra ligera ── */
        .invitation-content [class*="shadow-xl"] {
            box-shadow: 0 2px 8px rgba(0,0,0,0.08) !important;
        }
        .invitation-content [class*="border-\\[var(--card-border)\\]"] {
            border-color: #E5E7EB !important;
        }

        /* ── Botones outline ── */
        .invitation-content button:not([style*="background"]) {
            border-color: ${_accentColor};
            color: ${_buttonColor};
            border-radius: 0 !important;
            letter-spacing: 0.1em;
            font-size: 11px;
            text-transform: uppercase;
        }

        /* ── RSVP ── */
        .invitation-content #rsvp {
            background-color: ${_buttonColor} !important;
        }
        .invitation-content #rsvp h2,
        .invitation-content #rsvp h3,
        .invitation-content #rsvp p,
        .invitation-content #rsvp label {
            color: rgba(255,255,255,0.9) !important;
        }
        .invitation-content #rsvp h2 {
            color: ${_accentColor} !important;
        }
        .invitation-content #rsvp input {
            border-color: rgba(255,255,255,0.35) !important;
            color: #ffffff !important;
            background: transparent !important;
        }
        .invitation-content #rsvp input::placeholder {
            color: rgba(255,255,255,0.45) !important;
        }
        .invitation-content #rsvp button[style*="background"] {
            background: ${_accentColor} !important;
            color: var(--accent-contrast) !important;
        }
        .invitation-content #rsvp [class*="rounded"] {
            border-radius: 0 !important;
        }
        /* Radio buttons accent */
        .invitation-content #rsvp input[type="radio"] {
            accent-color: ${_accentColor};
        }

        /* ── Itinerary timeline ── */
        .invitation-content #itinerary .bg-stone-300 {
            background-color: ${_accentColor} !important;
        }
        .invitation-content #itinerary [class*="border-\\[var(--border-color)\\]"] {
            border-color: ${_accentColor} !important;
        }
        .invitation-content #itinerary .bg-\\[var\\(--section-bg\\)\\] {
            background-color: ${sectionBg} !important;
        }

        /* ── Dress code: label en accent ── */
        .invitation-content #dress_code [class*="text-accent"] {
            color: ${_accentColor} !important;
        }

        /* ── Honor court ── */
        .invitation-content #chambelanes [class*="rounded-full"],
        .invitation-content [class*="rounded-full"][class*="border"] {
            border-color: ${_accentColor} !important;
            border-radius: 50% !important;
        }

        /* ── Footer ── */
        .invitation-content #footer {
            background: ${cardBg} !important;
            border-top: 1px solid #E5E7EB;
        }
        .invitation-content #footer h2,
        .invitation-content #footer h3 {
            color: ${_accentColor} !important;
        }

        /* ── QR pase ── */
        .invitation-content #qr_pass [class*="border"] {
            border-color: ${_accentColor} !important;
        }
    ` : isDarkTheme ? `
        /* ── Dark theme overrides ── */
        .invitation-content button[class*="rounded-full"] {
            border: 1px solid ${_accentColor}44;
        }
    ` : isModernTheme ? `
        /* ── Modern theme overrides ── */
        .invitation-content h2,
        .invitation-content h3 {
            letter-spacing: -0.02em;
            font-weight: 700;
        }
        .invitation-content [class*="rounded-3xl"],
        .invitation-content [class*="rounded-2xl"] {
            border-radius: 0 !important;
        }
    ` : isWhimsicalKidsTheme ? `
        /* ── Infantil Fantasía overrides ── */
        .invitation-content h1,
        .invitation-content h2,
        .invitation-content h3,
        .invitation-content h4,
        .invitation-content .font-serif {
            font-family: 'Fredoka', 'Quicksand', cursive, sans-serif !important;
            letter-spacing: normal !important;
            font-weight: 600 !important;
        }
        .invitation-content,
        .invitation-content body,
        .invitation-content p,
        .invitation-content span,
        .invitation-content .font-sans {
            font-family: 'Quicksand', sans-serif !important;
        }
        .invitation-content p.font-serif,
        .invitation-content blockquote {
            font-family: 'Quicksand', sans-serif !important;
            font-weight: 600 !important;
            font-style: normal !important;
        }
        .invitation-content [class*="rounded-3xl"],
        .invitation-content [class*="rounded-2xl"] {
            border-radius: 1.75rem !important;
        }
        .invitation-content button[class*="rounded-full"][style*="background"] {
            font-family: 'Fredoka', 'Quicksand', cursive, sans-serif !important;
            letter-spacing: 0.05em;
        }
    ` : isKidsFarmTheme ? `
        /* ── Zoológico Aventura (kids-farm) overrides ── */
        .invitation-content h1,
        .invitation-content h2,
        .invitation-content h3,
        .invitation-content h4,
        .invitation-content .font-serif {
            font-family: 'Fredoka', 'Quicksand', cursive, sans-serif !important;
            letter-spacing: normal !important;
            font-weight: 700 !important;
        }
        .invitation-content h2,
        .invitation-content h3 {
            color: #15803D !important;
            text-shadow: 1px 1px 0 rgba(255,255,255,0.8);
        }
        .invitation-content,
        .invitation-content body,
        .invitation-content p,
        .invitation-content span,
        .invitation-content .font-sans {
            font-family: 'Quicksand', 'Fredoka', sans-serif !important;
        }
        .invitation-content [class*="rounded-3xl"],
        .invitation-content [class*="rounded-2xl"] {
            border-radius: 2rem !important;
            border-width: 3px !important;
            border-color: #FEF08A !important;
            box-shadow: 0 10px 25px -5px rgba(21, 128, 61, 0.12), 0 8px 10px -6px rgba(0, 0, 0, 0.05) !important;
        }
        /* Safari wooden timber accent divider between sections */
        .invitation-content section::after {
            content: '';
            display: block;
            width: 100%;
            height: 20px;
            margin-top: 2rem;
            background-image: repeating-linear-gradient(90deg, #D97706 0, #D97706 14px, #B45309 14px, #B45309 18px);
            border-radius: 6px;
            opacity: 0.85;
            box-shadow: 0 2px 4px rgba(0,0,0,0.08);
        }
        .invitation-content #footer::after {
            display: none !important;
        }
        /* Buttons with warm safari styling */
        .invitation-content button[style*="background"],
        .invitation-content a > button[style*="background"] {
            font-family: 'Fredoka', 'Quicksand', sans-serif !important;
            font-weight: 700 !important;
            border-radius: 9999px !important;
            border: 2px solid #FFF !important;
            box-shadow: 0 4px 12px rgba(21, 128, 61, 0.25) !important;
        }
        /* RSVP Section in cheerful safari green */
        .invitation-content #rsvp {
            background: linear-gradient(135deg, #15803D 0%, #166534 100%) !important;
            border-radius: 2.5rem !important;
            color: #FFFFFF !important;
            border: 4px solid #FEF08A !important;
        }
        .invitation-content #rsvp h2,
        .invitation-content #rsvp h3,
        .invitation-content #rsvp p,
        .invitation-content #rsvp label {
            color: #FFFFFF !important;
        }
        /* In Desktop, allow sections to look expansive and well centered */
        @media (min-width: 768px) {
            .invitation-content section > div {
                max-width: 960px !important;
            }
        }
    ` : isGamerPartyTheme ? `
        /* ── Gamer Party (Videojuegos / Level Up) overrides ── */
        .invitation-content h1,
        .invitation-content h2,
        .invitation-content h3 {
            font-family: 'Press Start 2P', monospace !important;
            letter-spacing: 0.05em !important;
            color: #10B981 !important;
            text-shadow: 0 0 12px rgba(16, 185, 129, 0.4);
            font-size: 1.15rem !important;
            line-height: 1.6 !important;
        }
        @media (min-width: 640px) {
            .invitation-content h1,
            .invitation-content h2,
            .invitation-content h3 {
                font-size: 1.35rem !important;
            }
        }
        .invitation-content h4 {
            font-family: 'Outfit', 'Inter', monospace !important;
            font-weight: 700 !important;
            color: #38BDF8 !important;
        }
        .invitation-content,
        .invitation-content body,
        .invitation-content p,
        .invitation-content span,
        .invitation-content label {
            font-family: 'Outfit', 'Inter', sans-serif !important;
            color: #E2E8F0;
        }
        /* Neon border and dark glow cards */
        .invitation-content [class*="rounded-3xl"],
        .invitation-content [class*="rounded-2xl"],
        .invitation-content [class*="rounded-xl"] {
            border-radius: 1.25rem !important;
            border: 1px solid rgba(16, 185, 129, 0.3) !important;
            background-color: #111827 !important;
            box-shadow: 0 0 20px rgba(16, 185, 129, 0.08), 0 4px 6px -1px rgba(0, 0, 0, 0.3) !important;
        }
        /* Accent neon divider between sections */
        .invitation-content section::after {
            content: '';
            display: block;
            width: 100%;
            height: 3px;
            margin-top: 2rem;
            background: linear-gradient(90deg, transparent 0%, #10B981 30%, #06B6D4 70%, transparent 100%);
            opacity: 0.7;
        }
        .invitation-content #footer::after {
            display: none !important;
        }
        /* Buttons */
        .invitation-content button[style*="background"],
        .invitation-content a > button[style*="background"] {
            font-family: 'Outfit', 'Inter', sans-serif !important;
            font-weight: 800 !important;
            text-transform: uppercase !important;
            letter-spacing: 0.05em !important;
            border-radius: 9999px !important;
            box-shadow: 0 0 15px rgba(16, 185, 129, 0.4) !important;
        }
        /* RSVP Section in dark gamer neon */
        .invitation-content #rsvp {
            background: linear-gradient(135deg, #111827 0%, #0F172A 100%) !important;
            border: 2px solid #EF4444 !important;
            box-shadow: 0 0 25px rgba(239, 68, 68, 0.2) !important;
        }
        .invitation-content #rsvp h2,
        .invitation-content #rsvp h3 {
            color: #EF4444 !important;
            text-shadow: 0 0 12px rgba(239, 68, 68, 0.5) !important;
        }
        /* In Desktop, allow sections to look expansive and well centered */
        @media (min-width: 768px) {
            .invitation-content section > div {
                max-width: 960px !important;
            }
        }
    ` : isPixelCraftTheme ? `
        /* ── Mundo Píxel (Minecraft) overrides ── */
        .invitation-content h1,
        .invitation-content h2,
        .invitation-content h3 {
            font-family: 'Press Start 2P', monospace !important;
            letter-spacing: 0.05em !important;
            color: #4ADE80 !important;
            text-shadow: 2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 0 4px 0 #0F3810 !important;
            font-size: 1.05rem !important;
            line-height: 1.6 !important;
        }
        @media (min-width: 640px) {
            .invitation-content h1,
            .invitation-content h2,
            .invitation-content h3 {
                font-size: 1.3rem !important;
            }
        }
        .invitation-content h4 {
            font-family: 'VT323', 'Press Start 2P', monospace !important;
            font-size: 1.25rem !important;
            color: #FACC15 !important;
            letter-spacing: 0.05em !important;
        }
        .invitation-content,
        .invitation-content body,
        .invitation-content p,
        .invitation-content span,
        .invitation-content label {
            font-family: 'Outfit', 'Inter', sans-serif !important;
            color: #FEF3C7;
        }
        /* Minecraft Block styling (sharp voxel corners, oak/stone border) */
        .invitation-content [class*="rounded-3xl"],
        .invitation-content [class*="rounded-2xl"],
        .invitation-content [class*="rounded-xl"],
        .invitation-content [class*="rounded-lg"] {
            border-radius: 0px !important;
            border: 4px solid #2A1A0E !important;
            background-color: #523A28 !important;
            box-shadow: 6px 6px 0px #170F08, inset 2px 2px 0 rgba(255, 255, 255, 0.08) !important;
        }
        /* Form inputs styled like Minecraft inventory slots */
        .invitation-content input,
        .invitation-content textarea,
        .invitation-content select {
            border-radius: 0px !important;
            background-color: #2A1A0E !important;
            border: 3px solid #85532A !important;
            color: #86EFAC !important;
            font-family: 'VT323', monospace !important;
            font-size: 1.2rem !important;
            box-shadow: inset 3px 3px 0 #170F08 !important;
        }
        /* Section divider with pixel grass fringe */
        .invitation-content section::after {
            content: '';
            display: block;
            width: 100%;
            height: 12px;
            margin-top: 2rem;
            background: repeating-linear-gradient(90deg, #4ADE80 0, #4ADE80 16px, #22C55E 16px, #22C55E 32px);
            border-bottom: 4px solid #78350F;
            box-shadow: 0 4px 0 #170F08;
        }
        .invitation-content #footer::after {
            display: none !important;
        }
        /* Minecraft 3D Beveled Buttons */
        .invitation-content button[style*="background"],
        .invitation-content a > button[style*="background"] {
            font-family: 'Press Start 2P', monospace !important;
            font-size: 0.72rem !important;
            letter-spacing: 0.04em !important;
            border-radius: 0px !important;
            border-top: 4px solid #86EFAC !important;
            border-left: 4px solid #86EFAC !important;
            border-right: 4px solid #14532D !important;
            border-bottom: 4px solid #14532D !important;
            background-color: #22C55E !important;
            color: #FFFFFF !important;
            box-shadow: 4px 4px 0px #000000 !important;
            text-transform: uppercase !important;
        }
        .invitation-content button[style*="background"]:active,
        .invitation-content a > button[style*="background"]:active {
            transform: translate(2px, 2px);
            box-shadow: 2px 2px 0px #000000 !important;
        }
        /* RSVP Section in Nether Portal / Obsidian aesthetic */
        .invitation-content #rsvp {
            background: linear-gradient(135deg, #2A1A0E 0%, #170F08 100%) !important;
            border: 4px solid #4ADE80 !important;
            box-shadow: 8px 8px 0px #000 !important;
        }
        .invitation-content #rsvp h2,
        .invitation-content #rsvp h3 {
            color: #FACC15 !important;
        }
        /* Desktop centered layout width */
        @media (min-width: 768px) {
            .invitation-content section > div {
                max-width: 960px !important;
            }
        }
    ` : isRainbowPopTheme ? `
        /* ── Rainbow Pop (Infantil / Pastel Pop) overrides ── */
        .invitation-content h1,
        .invitation-content h2,
        .invitation-content h3 {
            font-family: 'Fredoka', 'Quicksand', cursive, sans-serif !important;
            letter-spacing: normal !important;
            font-weight: 800 !important;
            color: #EC4899 !important;
            text-shadow: 1px 1px 0 rgba(0,0,0,0.03);
        }
        .invitation-content h4 {
            font-family: 'Fredoka', 'Quicksand', sans-serif !important;
            font-weight: 700 !important;
            color: #06B6D4 !important;
        }
        .invitation-content,
        .invitation-content body,
        .invitation-content p,
        .invitation-content span,
        .invitation-content label {
            font-family: 'Quicksand', 'Fredoka', sans-serif !important;
            color: #334155;
        }
        /* Pure white cards with cyan/teal border and sweet roundness */
        .invitation-content [class*="rounded-3xl"],
        .invitation-content [class*="rounded-2xl"],
        .invitation-content [class*="rounded-xl"],
        .invitation-content [class*="rounded-lg"] {
            border-radius: 1.75rem !important;
            background-color: #FFFFFF !important;
            border: 2.5px solid #38BDF8 !important;
            box-shadow: 0 10px 25px -5px rgba(56, 189, 248, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.04) !important;
        }
        /* Inputs & Form controls */
        .invitation-content input,
        .invitation-content textarea,
        .invitation-content select {
            border-radius: 1rem !important;
            border: 2px solid #BAE6FD !important;
            background-color: #F8FAFC !important;
            font-family: 'Quicksand', sans-serif !important;
            font-weight: 600 !important;
        }
        .invitation-content input:focus,
        .invitation-content textarea:focus {
            border-color: #EC4899 !important;
            outline: none !important;
        }
        /* Pastel rainbow dots section divider */
        .invitation-content section::after {
            content: '';
            display: block;
            width: 100%;
            height: 12px;
            margin-top: 2rem;
            background: radial-gradient(circle, #EC4899 2px, transparent 3px), radial-gradient(circle, #06B6D4 2px, transparent 3px), radial-gradient(circle, #10B981 2px, transparent 3px), radial-gradient(circle, #F59E0B 2px, transparent 3px);
            background-size: 24px 12px;
            background-position: 0 0, 6px 0, 12px 0, 18px 0;
            opacity: 0.75;
        }
        .invitation-content #footer::after {
            display: none !important;
        }
        /* Bubbly Gradient Pill Buttons */
        .invitation-content button[style*="background"],
        .invitation-content a > button[style*="background"] {
            font-family: 'Fredoka', 'Quicksand', sans-serif !important;
            font-weight: 700 !important;
            border-radius: 9999px !important;
            border: 2px solid #FFFFFF !important;
            box-shadow: 0 6px 18px rgba(236, 72, 153, 0.3) !important;
            letter-spacing: 0.04em !important;
            text-transform: uppercase !important;
        }
        /* RSVP Section in sweet pastel duo */
        .invitation-content #rsvp {
            background: linear-gradient(135deg, #FDF2F8 0%, #EFF6FF 100%) !important;
            border-radius: 2rem !important;
            border: 3px solid #EC4899 !important;
            box-shadow: 0 12px 30px -10px rgba(236, 72, 153, 0.25) !important;
        }
        .invitation-content #rsvp h2,
        .invitation-content #rsvp h3 {
            color: #EC4899 !important;
        }
        /* Desktop centered layout width */
        @media (min-width: 768px) {
            .invitation-content section > div {
                max-width: 960px !important;
            }
        }
    ` : isFloralSymmetryTheme ? `
        /* ── Simetría Floral overrides ── */
        .invitation-content h2,
        .invitation-content h3 {
            color: ${_buttonColor} !important;
            letter-spacing: 0.05em;
        }
        .invitation-content button[style*="background"],
        .invitation-content a > button[style*="background"] {
            background: ${_accentColor} !important;
            color: var(--accent-contrast) !important;
            border-radius: 9999px !important;
            box-shadow: 0 4px 14px ${_accentColor}4D !important;
        }
        .invitation-content [class*="border-\\[var(--card-border)\\]"] {
            border-color: #E8DFD8 !important;
        }
        .invitation-content #rsvp {
            background-color: ${_buttonColor} !important;
        }
        .invitation-content #rsvp h2,
        .invitation-content #rsvp h3,
        .invitation-content #rsvp p,
        .invitation-content #rsvp label {
            color: rgba(255,255,255,0.92) !important;
        }
        .invitation-content #rsvp h2 {
            color: ${_accentColor} !important;
        }
        .invitation-content #rsvp button[style*="background"] {
            background: ${_accentColor} !important;
            color: var(--accent-contrast) !important;
        }
    ` : isCinematicMotionTheme ? `
        /* ── Cinemática Dinámica (Paper & Motion) overrides ── */
        .invitation-content {
            background-color: transparent !important;
            color: #4A443E !important;
        }

        .invitation-content section {
            background-color: transparent !important;
            position: relative;
            z-index: 10;
        }

        /* Headings with high-contrast carbón / gris oscuro */
        .invitation-content h1,
        .invitation-content h2,
        .invitation-content h3 {
            font-family: 'Cinzel', 'Playfair Display', serif !important;
            color: #4A443E !important;
            letter-spacing: 0.06em;
            text-transform: uppercase;
        }

        .invitation-content h4 {
            color: #8D6B4F !important;
            letter-spacing: 0.05em;
        }

        .invitation-content p,
        .invitation-content span,
        .invitation-content label {
            color: #4A443E;
        }

        /* Warm Crema / Beige frosted cards (#FDF8F0) with Ocre (#CCA461) border */
        .invitation-content [class*="rounded-3xl"],
        .invitation-content [class*="rounded-2xl"],
        .invitation-content [class*="rounded-xl"] {
            background: rgba(253, 248, 240, 0.94) !important;
            backdrop-filter: blur(14px) !important;
            -webkit-backdrop-filter: blur(14px) !important;
            border: 1.5px solid rgba(204, 164, 97, 0.4) !important;
            box-shadow: 0 12px 32px -8px rgba(74, 68, 62, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.9) !important;
            transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.4s ease, box-shadow 0.4s ease !important;
        }

        .invitation-content [class*="rounded-3xl"]:hover,
        .invitation-content [class*="rounded-2xl"]:hover,
        .invitation-content [class*="rounded-xl"]:hover {
            border-color: rgba(204, 164, 97, 0.7) !important;
            box-shadow: 0 18px 40px -6px rgba(74, 68, 62, 0.15), 0 0 18px rgba(204, 164, 97, 0.25) !important;
        }

        /* Section divider with warm ocre line */
        .invitation-content section::after {
            content: '';
            display: block;
            width: 140px;
            height: 1.5px;
            margin: 2.75rem auto 0;
            background: linear-gradient(90deg, transparent 0%, #CCA461 50%, transparent 100%);
            opacity: 0.8;
        }

        .invitation-content #footer::after {
            display: none !important;
        }

        /* Warm Ocre buttons (#CCA461) with Crema text (#FDF8F0) */
        .invitation-content button[style*="background"],
        .invitation-content a > button[style*="background"],
        .invitation-content a.bg-accent,
        .invitation-content button.bg-accent {
            background: #CCA461 !important;
            color: #FDF8F0 !important;
            font-weight: 700 !important;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            border: 1px solid rgba(253, 248, 240, 0.4) !important;
            box-shadow: 0 6px 20px -3px rgba(204, 164, 97, 0.4) !important;
            transition: all 0.3s ease !important;
        }

        .invitation-content button[style*="background"]:hover,
        .invitation-content a > button[style*="background"]:hover {
            background: #b89150 !important;
            transform: translateY(-2px);
            box-shadow: 0 10px 24px -3px rgba(204, 164, 97, 0.55) !important;
        }

        /* Outline buttons */
        .invitation-content button.border-accent,
        .invitation-content a.border-accent,
        .invitation-content button:not([style*="background"]):not(.bg-accent) {
            border: 1.5px solid rgba(204, 164, 97, 0.6) !important;
            color: #8D6B4F !important;
            background: rgba(253, 248, 240, 0.85) !important;
            backdrop-filter: blur(8px);
        }

        /* Timeline in itinerary */
        .invitation-content #itinerary .timeline-line,
        .invitation-content #itinerary .bg-stone-300 {
            background: #CCA461 !important;
            box-shadow: 0 0 10px rgba(204, 164, 97, 0.4) !important;
        }

        /* RSVP Section */
        .invitation-content #rsvp {
            background: rgba(253, 248, 240, 0.95) !important;
            border-radius: 2rem !important;
            border: 1.5px solid rgba(204, 164, 97, 0.45) !important;
            box-shadow: 0 16px 40px rgba(74, 68, 62, 0.1) !important;
            color: #4A443E !important;
        }

        .invitation-content #rsvp h2,
        .invitation-content #rsvp h3 {
            color: #4A443E !important;
        }

        .invitation-content #rsvp label,
        .invitation-content #rsvp p {
            color: #8D6B4F !important;
        }

        .invitation-content #rsvp input,
        .invitation-content #rsvp textarea,
        .invitation-content #rsvp select {
            background: #FFFFFF !important;
            border: 1.5px solid rgba(204, 164, 97, 0.4) !important;
            color: #4A443E !important;
            border-radius: 0.85rem !important;
        }

        .invitation-content #rsvp input:focus,
        .invitation-content #rsvp textarea:focus,
        .invitation-content #rsvp select:focus {
            border-color: #CCA461 !important;
            box-shadow: 0 0 0 2px rgba(204, 164, 97, 0.25) !important;
            outline: none !important;
        }

        /* Footer */
        .invitation-content #footer {
            background: transparent !important;
            border-top: 1px solid rgba(204, 164, 97, 0.35) !important;
            color: #8D6B4F !important;
        }
    ` : '';

    // Inject styles directly into tags for dynamic updates - Scoped to .invitation-content
    const commonStyles = `
        :root, html, .invitation-content { 
            --color-accent: ${accentRgb} !important; 
            --color-button: ${_buttonColor} !important;
        }
        .invitation-content button.bg-accent,
        .invitation-content a.bg-accent {
            background-color: rgb(var(--color-accent)) !important;
            color: var(--accent-contrast) !important;
        }
        .invitation-content button.border-accent,
        .invitation-content a.border-accent {
            border-color: rgb(var(--color-accent)) !important;
            color: rgb(var(--color-accent)) !important;
        }
        .invitation-content h1, 
        .invitation-content h2, 
        .invitation-content h3, 
        .invitation-content .font-serif { 
            font-family: "${selectedFonts.serif}", serif !important; 
        }
        .invitation-content,
        .invitation-content body, 
        .invitation-content .font-sans { 
            font-family: "${selectedFonts.sans}", sans-serif !important; 
        }

        /* Responsive Móvil Estricto: 1 Columna Universal (Móvil físico y Simulador Admin) */
        @media (max-width: 767px) {
            .invitation-content {
                overflow-x: hidden !important;
                max-width: 100vw !important;
            }
            .invitation-content section {
                max-width: 100% !important;
                overflow-x: hidden !important;
            }
            .invitation-content .invitation-locations-wrapper {
                flex-direction: column !important;
                align-items: stretch !important;
            }
            .invitation-content .invitation-locations-wrapper > * {
                width: 100% !important;
                max-width: 100% !important;
                flex: 1 1 100% !important;
            }
            .invitation-content .invitation-itinerary-wrapper .timeline-line {
                left: 27px !important;
                transform: none !important;
            }
            .invitation-content .invitation-itinerary-wrapper .timeline-dot {
                left: 0 !important;
                transform: none !important;
            }
            .invitation-content .invitation-itinerary-wrapper .timeline-item {
                left: 0 !important;
                width: 100% !important;
                margin-left: 0 !important;
                padding-left: 64px !important;
                padding-right: 0 !important;
                text-align: left !important;
            }
            .invitation-content .invitation-rsvp-grid {
                grid-template-columns: 1fr !important;
                display: flex !important;
                flex-direction: column !important;
            }
            .invitation-content .invitation-rsvp-grid > * {
                width: 100% !important;
                max-width: 100% !important;
            }
            .invitation-content .invitation-hotels-grid,
            .invitation-content .invitation-chambelanes-grid {
                grid-template-columns: 1fr !important;
                display: flex !important;
                flex-direction: column !important;
            }
            .invitation-content .invitation-hotels-grid > *,
            .invitation-content .invitation-chambelanes-grid > * {
                width: 100% !important;
                max-width: 100% !important;
            }
            .invitation-content h1 {
                font-size: clamp(1.85rem, 7.5vw, 3rem) !important;
                line-height: 1.15 !important;
                word-break: normal !important;
                overflow-wrap: normal !important;
                hyphens: none !important;
            }
            .invitation-content h2 {
                font-size: clamp(1.4rem, 5vw, 2.25rem) !important;
                line-height: 1.2 !important;
                letter-spacing: 0.04em !important;
                overflow-wrap: break-word !important;
                word-break: break-word !important;
                max-width: 100% !important;
            }
            .invitation-content h3 {
                font-size: clamp(1.2rem, 4.2vw, 1.75rem) !important;
                line-height: 1.25 !important;
                letter-spacing: 0.04em !important;
                overflow-wrap: break-word !important;
                word-break: break-word !important;
                max-width: 100% !important;
            }
        }

        .is-mobile-preview .invitation-content,
        .invitation-content.is-mobile-preview {
            max-width: 100% !important;
            overflow-x: hidden !important;
        }
        .is-mobile-preview .invitation-content section,
        .invitation-content.is-mobile-preview section {
            max-width: 100% !important;
            overflow-x: hidden !important;
        }
        .is-mobile-preview header.fixed,
        .invitation-content.is-mobile-preview header.fixed {
            display: none !important;
        }
        .is-mobile-preview .invitation-locations-wrapper,
        .invitation-content.is-mobile-preview .invitation-locations-wrapper {
            flex-direction: column !important;
            align-items: stretch !important;
        }
        .is-mobile-preview .invitation-locations-wrapper > *,
        .invitation-content.is-mobile-preview .invitation-locations-wrapper > * {
            width: 100% !important;
            max-width: 100% !important;
            flex: 1 1 100% !important;
        }
        .is-mobile-preview .invitation-itinerary-wrapper .timeline-line,
        .invitation-content.is-mobile-preview .invitation-itinerary-wrapper .timeline-line {
            left: 27px !important;
            transform: none !important;
        }
        .is-mobile-preview .invitation-itinerary-wrapper .timeline-dot,
        .invitation-content.is-mobile-preview .invitation-itinerary-wrapper .timeline-dot {
            left: 0 !important;
            transform: none !important;
        }
        .is-mobile-preview .invitation-itinerary-wrapper .timeline-item,
        .invitation-content.is-mobile-preview .invitation-itinerary-wrapper .timeline-item {
            left: 0 !important;
            width: 100% !important;
            margin-left: 0 !important;
            padding-left: 64px !important;
            padding-right: 0 !important;
            text-align: left !important;
        }
        .is-mobile-preview .invitation-rsvp-grid,
        .invitation-content.is-mobile-preview .invitation-rsvp-grid {
            grid-template-columns: 1fr !important;
            display: flex !important;
            flex-direction: column !important;
        }
        .is-mobile-preview .invitation-rsvp-grid > *,
        .invitation-content.is-mobile-preview .invitation-rsvp-grid > * {
            width: 100% !important;
            max-width: 100% !important;
        }
        .is-mobile-preview .invitation-rsvp-grid .lg\\:flex,
        .invitation-content.is-mobile-preview .invitation-rsvp-grid .lg\\:flex {
            display: none !important;
        }
        .is-mobile-preview .invitation-hotels-grid,
        .invitation-content.is-mobile-preview .invitation-hotels-grid,
        .is-mobile-preview .invitation-chambelanes-grid,
        .invitation-content.is-mobile-preview .invitation-chambelanes-grid {
            grid-template-columns: 1fr !important;
            display: flex !important;
            flex-direction: column !important;
        }
        .is-mobile-preview .invitation-hotels-grid > *,
        .invitation-content.is-mobile-preview .invitation-hotels-grid > *,
        .is-mobile-preview .invitation-chambelanes-grid > *,
        .invitation-content.is-mobile-preview .invitation-chambelanes-grid > * {
            width: 100% !important;
            max-width: 100% !important;
        }
        .is-mobile-preview .invitation-content h1,
        .invitation-content.is-mobile-preview h1 {
            font-size: clamp(1.85rem, 7.5vw, 3rem) !important;
            line-height: 1.15 !important;
            word-break: normal !important;
            overflow-wrap: normal !important;
            hyphens: none !important;
        }
        .is-mobile-preview .invitation-content h2,
        .invitation-content.is-mobile-preview h2 {
            font-size: clamp(1.4rem, 5vw, 2.25rem) !important;
            line-height: 1.2 !important;
            letter-spacing: 0.04em !important;
            overflow-wrap: break-word !important;
            word-break: break-word !important;
            max-width: 100% !important;
        }
        .is-mobile-preview .invitation-content h3,
        .invitation-content.is-mobile-preview h3 {
            font-size: clamp(1.2rem, 4.2vw, 1.75rem) !important;
            line-height: 1.25 !important;
            letter-spacing: 0.04em !important;
            overflow-wrap: break-word !important;
            word-break: break-word !important;
            max-width: 100% !important;
        }

        /* ── Strict Mobile Preview Hero & Theme Overrides (Simulator) ── */
        .is-mobile-preview .theme-splitscreen-wrapper,
        .invitation-content.is-mobile-preview .theme-splitscreen-wrapper {
            flex-direction: column !important;
        }
        .is-mobile-preview .theme-splitscreen-img,
        .invitation-content.is-mobile-preview .theme-splitscreen-img {
            width: 100% !important;
            height: 42vh !important;
        }
        .is-mobile-preview .theme-splitscreen-content,
        .invitation-content.is-mobile-preview .theme-splitscreen-content {
            width: 100% !important;
            min-height: 58vh !important;
            padding: 1.5rem !important;
        }
        .is-mobile-preview .theme-splitscreen-content h1,
        .invitation-content.is-mobile-preview .theme-splitscreen-content h1 {
            font-size: 2rem !important;
            line-height: 1.2 !important;
        }

        .is-mobile-preview .theme-passport-card,
        .invitation-content.is-mobile-preview .theme-passport-card {
            flex-direction: column !important;
            max-width: 100% !important;
        }
        .is-mobile-preview .theme-passport-image,
        .invitation-content.is-mobile-preview .theme-passport-image {
            width: 100% !important;
            height: 12rem !important;
        }
        .is-mobile-preview .theme-passport-info,
        .invitation-content.is-mobile-preview .theme-passport-info {
            width: 100% !important;
            padding: 1.25rem !important;
        }

        .is-mobile-preview .theme-collage-container,
        .invitation-content.is-mobile-preview .theme-collage-container {
            flex-direction: column !important;
        }
        .is-mobile-preview .theme-collage-desktop-left,
        .invitation-content.is-mobile-preview .theme-collage-desktop-left,
        .is-mobile-preview .theme-collage-desktop-right,
        .invitation-content.is-mobile-preview .theme-collage-desktop-right {
            display: none !important;
        }
        .is-mobile-preview .theme-collage-mobile-fan,
        .invitation-content.is-mobile-preview .theme-collage-mobile-fan {
            display: flex !important;
        }
        .is-mobile-preview .theme-collage-center,
        .invitation-content.is-mobile-preview .theme-collage-center {
            width: 100% !important;
            padding: 0.5rem !important;
        }
        .is-mobile-preview .theme-collage-center h1,
        .invitation-content.is-mobile-preview .theme-collage-center h1 {
            font-size: 2.25rem !important;
            line-height: 1.2 !important;
        }
        .is-mobile-preview .theme-collage-details,
        .invitation-content.is-mobile-preview .theme-collage-details {
            flex-direction: column !important;
            gap: 1.25rem !important;
        }

        /* ── Modern Minimalist Hero in Mobile Simulator ── */
        .is-mobile-preview .theme-modern-countdown,
        .invitation-content.is-mobile-preview .theme-modern-countdown {
            gap: 0.5rem !important;
            margin-bottom: 2rem !important;
            flex-wrap: nowrap !important;
        }
        .is-mobile-preview .theme-modern-countdown-box,
        .invitation-content.is-mobile-preview .theme-modern-countdown-box {
            width: 4.25rem !important;
            height: 4.85rem !important;
            padding: 0.35rem !important;
            border-radius: 1rem !important;
        }
        .is-mobile-preview .theme-modern-countdown-box p:first-child,
        .invitation-content.is-mobile-preview .theme-modern-countdown-box p:first-child {
            font-size: 1.65rem !important;
            line-height: 1.1 !important;
            margin-bottom: 0.2rem !important;
        }
        .is-mobile-preview .theme-modern-countdown-box p:last-child,
        .invitation-content.is-mobile-preview .theme-modern-countdown-box p:last-child {
            font-size: 0.55rem !important;
            letter-spacing: 0.15em !important;
        }
        .is-mobile-preview .theme-modern-details,
        .invitation-content.is-mobile-preview .theme-modern-details {
            flex-direction: column !important;
            gap: 1.25rem !important;
        }
        .is-mobile-preview .theme-modern-divider,
        .invitation-content.is-mobile-preview .theme-modern-divider {
            display: none !important;
        }

        /* ── Classic Elegance Heroes in Mobile Simulator ── */
        .is-mobile-preview .theme-classic-countdown,
        .invitation-content.is-mobile-preview .theme-classic-countdown {
            gap: 0.25rem !important;
        }
        .is-mobile-preview .theme-classic-countdown span:first-child,
        .invitation-content.is-mobile-preview .theme-classic-countdown span:first-child {
            font-size: 1.85rem !important;
        }
        .is-mobile-preview .theme-classicpro-countdown,
        .invitation-content.is-mobile-preview .theme-classicpro-countdown {
            gap: 1.25rem !important;
        }
        .is-mobile-preview .theme-classicpro-countdown span:first-child,
        .invitation-content.is-mobile-preview .theme-classicpro-countdown span:first-child {
            font-size: 1.85rem !important;
        }

        /* ── Visual feedback highlight on save ── */
        @keyframes sectionSavePulse {
            0% {
                outline: 2px solid transparent;
                box-shadow: 0 0 0 0 transparent;
            }
            30% {
                outline: 3px solid var(--color-accent-raw, ${_accentColor});
                outline-offset: -2px;
                box-shadow: 0 0 35px 6px var(--color-accent-raw, ${_accentColor});
            }
            100% {
                outline: 2px solid transparent;
                box-shadow: 0 0 0 0 transparent;
            }
        }
        .section-save-highlight {
            animation: sectionSavePulse 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
            position: relative;
            z-index: 20;
        }

        ${themeSpecificCSS}
        ${customStyles}
    `;

    // ── Layout modular: sección queue ────────────────────────────────
    const currentDemo = demoIndex >= 0 ? CANONICAL_TEMPLATES[demoIndex] : CANONICAL_TEMPLATES[0];

    // Determine active category:
    // If selectedCategory is 'auto', we infer from URL param or currentDemo's primary category
    const activeCategory = (selectedCategory && selectedCategory !== 'auto')
        ? selectedCategory
        : (searchParams.get('category') || currentDemo?.category || 'todas');

    // Filter canonical templates based on activeCategory
    const filteredDemos = CANONICAL_TEMPLATES.filter(tpl => {
        if (activeCategory === 'todas') return true;
        return tpl.category === activeCategory || (tpl.categories && tpl.categories.includes(activeCategory));
    });

    const effectiveDemos = filteredDemos.length > 0 ? filteredDemos : CANONICAL_TEMPLATES;

    const filteredIndex = effectiveDemos.findIndex(
        t => t.slug === slug || (baseSlug && t.slug.replace(/-pro$|-premium$/, '') === baseSlug) || t.id === currentDemo?.id
    );
    const activeFilteredIndex = filteredIndex >= 0 ? filteredIndex : 0;

    const prevDemo = effectiveDemos[(activeFilteredIndex - 1 + effectiveDemos.length) % effectiveDemos.length];
    const nextDemo = effectiveDemos[(activeFilteredIndex + 1) % effectiveDemos.length];
    const currentCategoryObj = DEMO_CATEGORIES.find(c => c.id === activeCategory) || DEMO_CATEGORIES[0];

    const handleSelectCategory = (catId: string) => {
        setSelectedCategory(catId);
        setShowCategoryMenu(false);

        const matches = catId === 'todas' || currentDemo.category === catId || (currentDemo.categories && currentDemo.categories.includes(catId));
        if (!matches) {
            const firstMatch = CANONICAL_TEMPLATES.find(t => 
                catId === 'todas' || t.category === catId || (t.categories && t.categories.includes(catId))
            );
            if (firstMatch) {
                navigate(`/i/${firstMatch.slug}?t=token-preview&category=${catId}`);
            }
        } else {
            const newParams = new URLSearchParams(searchParams);
            if (catId === 'todas') {
                newParams.delete('category');
            } else {
                newParams.set('category', catId);
            }
            navigate(`?${newParams.toString()}`, { replace: true });
            setEvent(prev => prev ? applyCategoryDemoOverlay(prev, catId) : prev);
        }
    };

    // ── Filtrado inteligente de plantillas por tipo de evento ──
    const effectiveEventCategory = normalizeEventCategory(
        event?.event_type || currentDemo?.category || searchParams.get('category') || 'boda',
        cfg.theme
    );
    const categoryTemplates = getTemplatesForCategory(effectiveEventCategory, cfg.theme);
    const otherTemplates = CANONICAL_TEMPLATES.filter(t => !categoryTemplates.some(ct => ct.id === t.id));
    const categoryLabel = EVENT_CATEGORY_LABELS[effectiveEventCategory] || 'Evento';

    const isPro     = cfg.isPro     === true
                   || normalizePlan(event.plan) === 'pro'
                   || (isDemo && currentVersion === 'pro');
    const isPremium = cfg.isPremium === true
                   || normalizePlan(event.plan) === 'premium'
                   || (isDemo && currentVersion === 'premium');
    const planTier = isPremium ? 'premium' : isPro ? 'pro' : ('clasico' as const);
    // Portada y sobre en video: solo plan Concierge (y en los ejemplos públicos, como escaparate)
    const conciergeVideoAllowed = cfg.isConcierge === true || isConciergePlan(event?.plan) || isConciergePlan(cfg.plan) || isDemo;

    const defaultLayout = getLayoutForEventType(effectiveEventCategory);
    const rawSavedOrder = (cfg.sectionOrder ?? defaultLayout) as SectionId[];
    const cleanSavedOrder = rawSavedOrder.filter(id => id !== 'hero' && id !== 'guest_welcome' && id !== 'footer');
    const cleanDefaultOrder = defaultLayout.filter(id => id !== 'hero' && id !== 'guest_welcome' && id !== 'footer');
    const reorderableSavedOrder = [
        ...cleanSavedOrder,
        ...cleanDefaultOrder.filter(id => !cleanSavedOrder.includes(id))
    ];
    // Orden garantizado: 'hero' siempre al inicio, 'guest_welcome' siempre segundo, y 'footer' siempre al final absoluto
    const savedOrder: SectionId[] = ['hero', 'guest_welcome', ...reorderableSavedOrder, 'footer'];
    const sectionQueue = buildSectionQueue(planTier, cfg as Record<string, unknown>, savedOrder, effectiveEventCategory);

    const scrollToSection = (id: string) => {
        if (STORY_THEMES.includes(cfg?.theme) && id === 'rsvp') {
            setShowRsvpModal(true);
            return;
        }
        const element = document.getElementById(id);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setIsAdminOpen(false); // Cierra el menú al navegar
        }
    };

    const eventLabels: Record<string, { ceremony: string; reception: string; tagline: string; welcome: string }> = {
        wedding:          { ceremony: 'Misa', reception: 'Celebración', tagline: 'Nos Casamos', welcome: 'Nuestra Boda' },
        boda:             { ceremony: 'Misa', reception: 'Celebración', tagline: 'Nos Casamos', welcome: 'Nuestra Boda' },
        birthday:         { ceremony: 'Celebración', reception: 'Fiesta', tagline: 'Cumpleaños', welcome: 'Mi Cumpleaños' },
        cumpleanos:       { ceremony: 'Celebración', reception: 'Fiesta', tagline: 'Cumpleaños', welcome: 'Mi Cumpleaños' },
        infantil:         { ceremony: 'Festejo', reception: 'Fiesta Infantil', tagline: 'Mi Cumpleaños', welcome: '¡Mi Fiesta!' },
        xv:               { ceremony: 'Misa de XV', reception: 'Fiesta de XV', tagline: 'Mis XV Años', welcome: 'Mis XV Años' },
        xv_anos:          { ceremony: 'Misa de XV', reception: 'Fiesta de XV', tagline: 'Mis XV Años', welcome: 'Mis XV Años' },
        bautizo:          { ceremony: 'Misa de Bautizo', reception: 'Recepción Familiar', tagline: 'Mi Bautizo', welcome: 'Mi Bautizo' },
        baptism:          { ceremony: 'Misa de Bautizo', reception: 'Recepción Familiar', tagline: 'Mi Bautizo', welcome: 'Mi Bautizo' },
        primera_comunion: { ceremony: 'Misa de Primera Comunión', reception: 'Celebración', tagline: 'Mi Primera Comunión', welcome: 'Mi Primera Comunión' },
        comunion:         { ceremony: 'Misa de Primera Comunión', reception: 'Celebración', tagline: 'Mi Primera Comunión', welcome: 'Mi Primera Comunión' },
        first_communion:  { ceremony: 'Misa de Primera Comunión', reception: 'Celebración', tagline: 'Mi Primera Comunión', welcome: 'Mi Primera Comunión' },
        confirmacion:     { ceremony: 'Misa de Confirmación', reception: 'Celebración', tagline: 'Mi Confirmación', welcome: 'Mi Confirmación' },
        baby_shower:      { ceremony: 'Celebración', reception: 'Fiesta de Baby Shower', tagline: 'Baby Shower', welcome: 'Nuestro Baby Shower' },
        gender_reveal:    { ceremony: 'Dinámica de Revelación', reception: 'Celebración', tagline: 'Revelación de Género', welcome: 'Revelación de Género' },
        graduacion:       { ceremony: 'Ceremonia de Graduación', reception: 'Festejo de Graduación', tagline: 'Mi Graduación', welcome: 'Mi Graduación' },
        graduation:       { ceremony: 'Ceremonia de Graduación', reception: 'Festejo de Graduación', tagline: 'Graduación', welcome: 'Mi Graduación' },
        corporate:        { ceremony: 'Conferencia', reception: 'Recepción', tagline: 'Evento Corporativo', welcome: 'Bienvenidos' },
        fin_de_ano:       { ceremony: 'Brindis', reception: 'Cena de Fin de Año', tagline: 'Cena de Fin de Año', welcome: 'Nuestra Celebración' },
        navidad:          { ceremony: 'Posada', reception: 'Cena Navideña', tagline: 'Posada Navideña', welcome: 'Nuestra Posada' },
        other:            { ceremony: 'Ceremonia', reception: 'Celebración', tagline: 'Nuestra Celebración', welcome: 'Bienvenidos' }
    };
    const labels = eventLabels[event.event_type] || eventLabels['birthday'];

    // ── Section Renderers ───────────────────────────────────────────
    const renderHero = () => {
        // CONCIERGE: portada en video (prioridad sobre la portada de la plantilla)
        if (conciergeVideoAllowed && (cfg.hero_video_url || cfg.heroVideoUrl)) {
            return <VideoCoverHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} />;
        }
        // FULL-PAGE THEMES (Highest priority - override default hero)
        if (cfg.theme === 'cinematic-motion') {
            return <CinematicMotionHero key="hero" event={event} guest={guest} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'classic-elegance-pro') {
            return <ClassicEleganceProHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'classic-elegance' || cfg.theme === 'classic' || !cfg.theme) {
            return <ClassicEleganceHero key="hero" event={event} cfg={heroCfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'floral-symmetry') {
            return <FloralSymmetryHero key="hero" event={event} cfg={heroCfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'astronauta') {
            return <AstronautaHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'nube-de-miel') {
            return <NubeDeMielHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'sirenita') {
            return <SirenitaHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'gotico-suave') {
            return <GoticoSuaveHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'lacre-rojo') {
            return <LacreRojoHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'bodegon-nocturno') {
            return <BodegonNocturnoHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'unicornio') {
            return <UnicornioHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'castillo') {
            return <CastilloHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'arcoiris') {
            return <ArcoirisHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'piloto' || cfg.theme === 'babyshower' || cfg.theme === 'bomberos' || cfg.theme === 'policias' || cfg.theme === 'hadas' || cfg.theme === 'hadita' || cfg.theme === 'dulcelandia' || cfg.theme === 'tienda-dulces' || cfg.theme === 'convivio' || cfg.theme === 'juguetes' || cfg.theme === 'capibaras' || cfg.theme === 'perritos' || cfg.theme === 'mariposas' || cfg.theme === 'globos3d') {
            return <KidsLayeredHero key="hero" theme={cfg.theme} event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'monograma') {
            return <MonogramaHero key="hero" event={event} cfg={cfg} countdown={countdown} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'medianoche') {
            return <MedianocheHero key="hero" event={event} cfg={cfg} countdown={countdown} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'relicario') {
            return <RelicarioHero key="hero" event={event} cfg={cfg} countdown={countdown} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'lienzo') {
            return <LienzoHero key="hero" event={event} cfg={cfg} countdown={countdown} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'memorias') {
            return <MemoriasHero key="hero" event={event} cfg={cfg} countdown={countdown} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'olivo') {
            return <OlivoHero key="hero" event={event} cfg={cfg} countdown={countdown} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (STORY_THEMES.includes(cfg.theme)) {
            return (
                <HaciendaHero
                    key="hero"
                    event={event}
                    cfg={cfg}
                    countdown={countdown}
                    heroImageUrl={heroImageUrl}
                    scrollToSection={scrollToSection}
                    onOpenRsvp={() => setShowRsvpModal(true)}
                    onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined}
                />
            );
        }
        if (cfg.theme === 'dulce-espera') {
            return <DulceEsperaHero key="hero" event={event} cfg={cfg} countdown={countdown} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'pueblo-papel' || cfg.theme === 'bordado-lujo' || cfg.theme === 'epoca-bonita' || cfg.theme === 'noche-velas' || cfg.theme === 'posada-mexicana' || cfg.theme === 'posada-linea' || cfg.theme === 'cuadros-escoceses' || cfg.theme === 'rayas-rojas' || cfg.theme === 'holly-jolly' || cfg.theme === 'casita-nevada' || cfg.theme === 'brindis-oro' || cfg.theme === 'globos-champana' || cfg.theme === 'noche-disco' || cfg.theme === 'cena-gala' || cfg.theme === 'cierre-brillante' || cfg.theme === 'perlas-champana' || cfg.theme === 'soiree-deco' || cfg.theme === 'esmoquin' || cfg.theme === 'fuegos-plata' || cfg.theme === 'arco-dorado' || cfg.theme === 'brillo-oro' || cfg.theme === 'monos-rojos' || cfg.theme === 'mesa-nochevieja') {
            return <NavidadLayeredHero key="hero" theme={cfg.theme} event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'pase-abordar' || cfg.theme === 'sobre-marino' || cfg.theme === 'terciopelo-vino' || cfg.theme === 'azul-acuarela' || cfg.theme === 'editorial-bn' || cfg.theme === 'rosas-noche' || cfg.theme === 'salvia-eucalipto' || cfg.theme === 'malva-empolvado') {
            return <WeddingLayeredHero key="hero" theme={cfg.theme} event={event} cfg={heroCfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'anturio-vino') {
            return <AnturioVinoHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'dinosaurios') {
            return <DinosauriosHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'lirio-vainilla') {
            return <LirioVainillaHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'collage') {
            return <CollageHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'modern-minimalist') {
            return <ModernMinimalistHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'romantic-botanical') {
            return <RomanticBotanicalHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'split-screen') {
            return <SplitScreenHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'magazine') {
            return <MagazineHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'newspaper') {
            return <NewspaperHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'neon-glow') {
            return <NeonGlowHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'luxury-gold') {
            return <LuxuryGoldHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'passport') {
            return <PassportHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'polaroid-vintage') {
            return <PolaroidVintageHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'whimsical-kids') {
            return <WhimsicalKidsHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'kids-farm') {
            return <KidsFarmHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'gamer-party') {
            return <GamerPartyHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'pixel-craft') {
            return <PixelCraftHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'rainbow-pop') {
            return <RainbowPopHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'reveal-bw') {
            return <RevealBwHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }
        if (cfg.theme === 'reveal-duo') {
            return <RevealDuoHero key="hero" event={event} cfg={cfg} countdown={countdown} labels={labels} heroImageUrl={heroImageUrl} scrollToSection={scrollToSection} onEditHero={isAdminMode ? () => setEditingSection('hero') : undefined} />;
        }

        if (planTier === 'clasico') {
            return (
                <section id="hero" key="hero" className="relative min-h-screen flex items-center justify-center overflow-hidden">
                    {heroImageUrl ? (
                        <div className="absolute inset-0">
                            <img src={heroImageUrl} alt="" className="w-full h-full object-cover" style={getHeroImageStyle(cfg)} />
                            <div className="absolute inset-0 bg-black/30" />
                        </div>
                    ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-rose-50 via-cream to-amber-50/30" />
                    )}

                    <div className="relative z-10 text-center px-6 py-20 max-w-2xl">
                        {(cfg.decorative_image_url || cfg.decorativeImage) && (
                            <div className="mb-8">
                                <img
                                    src={cfg.decorative_image_url || cfg.decorativeImage}
                                    alt="Logo o Monograma"
                                    className="h-16 sm:h-20 w-auto max-w-[200px] mx-auto object-contain mb-6 drop-shadow-sm"
                                />
                            </div>
                        )}
                        <p className="text-sm uppercase tracking-[0.4em] mb-6 font-sans" style={{color: heroTextColor, opacity: 0.85}}>
                            {subtitle || labels.tagline}
                        </p>
                        <h1 className="text-3xl sm:text-6xl md:text-7xl font-serif font-light mb-6 leading-[1.15] md:leading-none drop-shadow-sm break-normal hyphens-none" style={{color: heroTextColor}}>
                            {event.title}
                        </h1>
                        {welcomeMessage && (
                            <p className="text-lg font-serif italic mb-12 max-w-md mx-auto leading-relaxed" style={{color: heroTextColor, opacity: 0.9}}>
                                {welcomeMessage}
                            </p>
                        )}
                        <div className={`inline-block rounded-full p-8 mb-12 ${heroImageUrl ? 'bg-[var(--section-bg)]/20 backdrop-blur-sm border border-white/30' : 'bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl'}`}>
                            <p className="text-5xl font-serif font-light mb-2" style={{color: accentColor}}>
                                {format(eventDate, 'dd', { locale: es })}
                            </p>
                            <p className="text-sm uppercase tracking-[0.3em]" style={{color: heroImageUrl ? heroTextColor : 'rgb(87,83,78)', opacity: heroImageUrl ? 0.8 : 1}}>
                                {format(eventDate, 'MMMM', { locale: es })}
                            </p>
                            <p className="text-2xl font-serif mt-1" style={{color: heroImageUrl ? heroTextColor : 'rgb(28,25,23)'}}>
                                {format(eventDate, 'yyyy', { locale: es })}
                            </p>
                        </div>
                        <div className="mt-4">
                            {(cfg.showCountdown !== false) && (
                            <div className="mb-8 flex flex-wrap justify-center gap-6">
                                {[
                                    { label: 'Días', value: countdown.days },
                                    { label: 'Hrs', value: countdown.hours },
                                    { label: 'Min', value: countdown.minutes },
                                    { label: 'Seg', value: countdown.seconds },
                                ].map((item) => (
                                    <div key={item.label} className="text-center min-w-[70px]">
                                        <p className="text-3xl font-serif mb-1" style={{color: heroTextColor}}>{item.value}</p>
                                        <p className="text-[10px] uppercase tracking-widest opacity-60" style={{color: heroTextColor}}>{item.label}</p>
                                    </div>
                                ))}
                            </div>
                            )}
                        </div>
                    </div>
                </section>
            );
        }

        if (planTier === 'pro') {
            return (
                <section id="hero" key="hero" className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#1B2E1D]">
                    {heroImageUrl ? (
                        <div className="absolute inset-0">
                            <img src={heroImageUrl} alt="" className="w-full h-full object-cover opacity-60" style={getHeroImageStyle(cfg)} />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#1B2E1D] via-transparent to-transparent" />
                        </div>
                    ) : (
                        <div className="absolute inset-0">
                            <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-accent/20 rounded-full blur-[120px]" />
                            <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-accent/10 rounded-full blur-[100px]" />
                        </div>
                    )}

                    <div className="relative z-10 text-center px-6 max-w-4xl">
                        <div className="mb-8 sm:mb-12 animate-in fade-in slide-in-from-top-10 duration-1000">
                            <div className="h-px w-24 bg-gradient-to-r from-transparent via-accent/50 to-transparent mx-auto mb-6 sm:mb-8" />
                            <p className="text-xs sm:text-sm uppercase tracking-[0.4em] sm:tracking-[0.6em] mb-6 sm:mb-8 font-sans text-accent font-black">
                                {subtitle || labels.tagline}
                            </p>
                            <h1 className="text-3xl sm:text-7xl md:text-8xl lg:text-9xl font-serif font-light mb-6 sm:mb-10 leading-[1.15] md:leading-tight tracking-tight text-white drop-shadow-2xl break-normal hyphens-none">
                                {event.title}
                            </h1>
                            <div className="h-px w-24 bg-gradient-to-r from-transparent via-accent/50 to-transparent mx-auto mt-2" />
                        </div>
                        {(cfg.showCountdown !== false) && (
                            <div className="grid grid-cols-4 gap-4 sm:gap-10 max-w-2xl mx-auto mb-16 animate-in fade-in zoom-in duration-1000 delay-300">
                                {[
                                    { label: 'Días', value: countdown.days },
                                    { label: 'Horas', value: countdown.hours },
                                    { label: 'Minutos', value: countdown.minutes },
                                    { label: 'Segundos', value: countdown.seconds },
                                ].map((item) => (
                                    <div key={item.label} className="group cursor-default">
                                        <div className="relative">
                                            <div className="text-3xl sm:text-6xl font-serif font-light text-white mb-2">{item.value.toString().padStart(2, '0')}</div>
                                            <p className="text-[10px] sm:text-xs uppercase tracking-widest text-accent font-bold">{item.label}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-12 text-white">
                            <div className="flex items-center gap-4 group">
                                <div className="h-12 w-12 rounded-2xl bg-[var(--section-bg)]/5 border border-white/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                                    <Calendar className="h-5 w-5 text-accent" />
                                </div>
                                <div className="text-left">
                                    <p className="text-[10px] uppercase tracking-widest text-accent font-bold">Fecha</p>
                                    <p className="text-lg font-serif">{format(eventDate, "d 'de' MMMM", { locale: es })}</p>
                                </div>
                            </div>
                            <div className="h-12 w-px bg-[var(--section-bg)]/10 hidden sm:block" />
                            <div className="flex items-center gap-4 group">
                                <div className="h-12 w-12 rounded-2xl bg-[var(--section-bg)]/5 border border-white/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                                    <Clock className="h-5 w-5 text-accent" />
                                </div>
                                <div className="text-left">
                                    <p className="text-[10px] uppercase tracking-widest text-accent font-bold">Hora</p>
                                    <p className="text-lg font-serif">{format(eventDate, 'HH:mm', { locale: es })} hrs</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
                        <div className="h-12 w-6 rounded-full border-2 border-white/20 flex items-start justify-center p-2">
                            <div className="h-2 w-1 bg-accent rounded-full animate-scroll-inner" />
                        </div>
                    </div>
                </section>
            );
        }
        return (
            <section id="hero" key="hero" className="relative min-h-screen flex items-center justify-center overflow-hidden" style={{ background: heroBgColor }}>
                {heroImageUrl && (
                    <div className="absolute inset-0">
                        <img src={heroImageUrl} alt="" className="w-full h-full object-cover opacity-80" style={getHeroImageStyle(cfg)} />
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/60" />
                    </div>
                )}
                <div className="absolute inset-0">
                    <div className="absolute top-0 left-0 w-full h-full bg-[url('/noise.png')] opacity-[0.03] pointer-events-none" />
                    <div className="absolute -top-[20%] -right-[10%] w-[60%] h-[60%] bg-accent/10 rounded-full blur-[140px]" />
                    <div className="absolute -bottom-[20%] -left-[10%] w-[60%] h-[60%] bg-accent/5 rounded-full blur-[140px]" />
                </div>

                <div className="relative z-10 text-center px-6 w-full max-w-6xl">
                    <div className="space-y-12 mb-20">
                        <div className="space-y-6 animate-in fade-in slide-in-from-top-12 duration-1000">
                            <p className="text-[10px] sm:text-sm uppercase tracking-[0.4em] sm:tracking-[0.8em] font-sans text-accent font-black mb-6 sm:mb-8">
                                {subtitle || labels.tagline}
                            </p>
                            <h1 className="text-3xl sm:text-7xl md:text-9xl font-serif font-light leading-[1.1] sm:leading-[0.85] tracking-tighter text-white drop-shadow-2xl break-normal hyphens-none">
                                {event.title}
                            </h1>
                        </div>

                        {(cfg.showCountdown !== false) && (
                            <div className="flex justify-center items-center gap-4 sm:gap-16 animate-in fade-in zoom-in duration-1000 delay-500">
                                {[
                                    { label: 'Días', value: countdown.days },
                                    { label: 'Hrs', value: countdown.hours },
                                    { label: 'Min', value: countdown.minutes },
                                    { label: 'Seg', value: countdown.seconds },
                                ].map((item, idx) => (
                                    <div key={item.label} className="flex items-center gap-4 sm:gap-16">
                                        <div className="text-center">
                                            <p className="text-5xl sm:text-8xl font-serif font-light text-white mb-2">{item.value.toString().padStart(2, '0')}</p>
                                            <p className="text-[10px] sm:text-xs uppercase tracking-[0.4em] text-accent/60 font-bold">{item.label}</p>
                                        </div>
                                        {idx < 3 && <div className="h-12 w-px bg-[var(--section-bg)]/10 hidden sm:block" />}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-12 max-w-4xl mx-auto border-t border-white/10 pt-16 animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-700">
                        <div className="space-y-3">
                            <p className="text-[10px] uppercase tracking-[0.4em] text-accent font-black">Cuándo</p>
                            <p className="text-2xl font-serif text-white">{format(eventDate, "d 'de' MMMM", { locale: es })}</p>
                            <p className="text-sm text-white/50 uppercase tracking-widest">{format(eventDate, "yyyy", { locale: es })}</p>
                        </div>
                        <div className="space-y-3">
                            <p className="text-[10px] uppercase tracking-[0.4em] text-accent font-black">Hora</p>
                            <p className="text-2xl font-serif text-white">{format(eventDate, 'HH:mm', { locale: es })} hrs</p>
                            <p className="text-sm text-white/50 uppercase tracking-widest">Puntual</p>
                        </div>
                        <div className="space-y-3">
                            <p className="text-[10px] uppercase tracking-[0.4em] text-accent font-black">Dónde</p>
                            <p className="text-2xl font-serif text-white">{event.venue_name}</p>
                            <p className="text-sm text-white/50 uppercase tracking-widest truncate max-w-[200px] mx-auto">{event.venue_address}</p>
                        </div>
                    </div>
                </div>
            </section>
        );
    };

    const renderGuestWelcome = () => (
        <section id="guest_welcome" key="guest_welcome" className="py-24 bg-[var(--section-bg)] border-b border-[var(--border-color)]">
            <div className="max-w-4xl mx-auto px-6 text-center">
                <div className="mb-12 inline-flex items-center justify-center">
                    <div className="h-px w-20 sm:w-28 bg-accent/30" />
                </div>
                
                <h2 className="text-2xl sm:text-4xl md:text-5xl font-serif font-light text-[var(--text-primary)] mb-6 sm:mb-8 leading-tight whitespace-pre-line break-words max-w-full">
                    {guest ? (
                        <>
                            <T k="hola">¡Hola,</T> <span className="text-accent">{guest.name.split(' ')[0]}</span>!
                        </>
                    ) : (
                        cfg.welcome_title || cfg.welcomeTitle || t("bienvenidos", "¡Bienvenidos!")
                    )}
                </h2>
                
                <p className="text-xl font-serif italic text-[var(--text-secondary)] leading-relaxed max-w-2xl mx-auto whitespace-pre-line">
                    {cfg.welcome_quote || cfg.welcomeQuote || cfg.quote || (
                        event.event_type === 'wedding' 
                            ? t("el_amor_no_consiste_en_mirarse_el_uno_al_o", "\"El amor no consiste en mirarse el uno al otro, sino en mirar juntos en la misma dirección\"")
                            : event.event_type === 'xv'
                            ? t("el_momento_mas_especial_de_mi_vida_y_quier", "\"El momento más especial de mi vida, y quiero compartirlo contigo\"")
                            : t("un_momento_especial_que_quiero_compartir_c", "\"Un momento especial que quiero compartir contigo\"")
                    )}
                </p>
            </div>
        </section>
    );

    const renderMessage = () => (
        <section id="message" key="message" className="py-20 bg-[var(--section-bg)]">
            <div className="max-w-3xl mx-auto px-6 text-center space-y-8">
                <div className="relative inline-block">
                    <Heart className="h-12 w-12 text-accent/20 mx-auto" />
                    <div className="absolute inset-0 animate-ping opacity-20">
                        <Heart className="h-12 w-12 text-accent/20 mx-auto" />
                    </div>
                </div>
                <div className="space-y-6">
                    {event.title && (
                        <h3 className="text-3xl font-serif text-[var(--text-primary)] mb-4 whitespace-pre-line">
                            {event.title}
                        </h3>
                    )}
                    <p className="text-[var(--text-secondary)] leading-relaxed text-lg whitespace-pre-line">
                        {welcomeMessage ? welcomeMessage : `Es un honor para nosotros invitarte a ser parte de este momento tan especial.\nTu presencia hará este día aún más memorable.`}
                    </p>
                </div>
            </div>
        </section>
    );

    const renderLocation = () => {
        // Icono contextual para la ceremonia / misa
        const CeremonyIcon = (() => {
            const explicit = cfg.ceremony_icon || cfg.misa_icon;
            if (explicit === 'church') return Church;
            if (explicit === 'heart') return Heart;
            if (explicit === 'graduation') return GraduationCap;
            if (explicit === 'map') return MapPin;

            const text = `${labels.ceremony || ''} ${cfg.misa_name || ''} ${event.event_type || ''}`.toLowerCase();
            if (text.includes('misa') || text.includes('iglesia') || text.includes('parroquia') || text.includes('templo') || text.includes('bautizo') || text.includes('comunion') || text.includes('religios')) {
                return Church;
            }
            if (text.includes('gradua')) {
                return GraduationCap;
            }
            if (text.includes('posada') || text.includes('navidad')) {
                return TreePine;
            }
            return Heart;
        })();

        // Icono contextual para la recepción / cena / fiesta / ubicación
        const ReceptionIcon = (() => {
            const explicit = cfg.reception_icon || cfg.venue_icon;
            if (explicit === 'utensils' || explicit === 'dinner') return Utensils;
            if (explicit === 'party') return PartyPopper;
            if (explicit === 'map' || explicit === 'location') return MapPin;
            if (explicit === 'wine') return Wine;
            if (explicit === 'cake') return Cake;
            if (explicit === 'tree' || explicit === 'navidad') return TreePine;
            if (explicit === 'music') return Music;
            if (explicit === 'heart') return Heart;

            const text = `${labels.reception || ''} ${event.venue_name || ''} ${event.event_type || ''}`.toLowerCase();
            if (text.includes('cena') || text.includes('comida') || text.includes('banquete') || text.includes('brunch') || text.includes('taquiza') || text.includes('desayuno')) {
                return Utensils;
            }
            if (text.includes('infantil') || text.includes('cumple') || text.includes('piñata')) {
                return Cake;
            }
            if (text.includes('posada') || text.includes('fiesta') || text.includes('festejo') || text.includes('party')) {
                return PartyPopper;
            }
            if (text.includes('navidad')) {
                return TreePine;
            }
            if (text.includes('coctel') || text.includes('cóctel') || text.includes('brindis') || text.includes('vino')) {
                return Wine;
            }
            if (text.includes('gradua')) {
                return GraduationCap;
            }
            return MapPin;
        })();

        return (
        <section id="location" key="location" className="py-24 bg-[var(--section-bg)]">
            <div className="max-w-6xl mx-auto px-6">
                <div className="text-center mb-16">
                    <h3 className="text-4xl sm:text-5xl font-serif font-light text-[var(--text-primary)] mb-4"><T k="ubicacion">Ubicación</T></h3>
                    <p className="text-[var(--text-secondary)]"><T k="gracias_por_estar_con_nosotros_aqui_las_ub">Gracias por estar con nosotros, aquí las ubicaciones del evento</T></p>
                </div>

                <div className="invitation-locations-wrapper flex flex-col md:flex-row justify-center items-stretch gap-8 max-w-5xl mx-auto">
                    {cfg.misa_name && (
                        <div className="flex-1 bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl rounded-3xl p-10 text-center space-y-6 hover:shadow-2xl transition-all flex flex-col items-center">
                            <div className="inline-flex justify-center">
                                <div className={`h-20 w-20 rounded-full flex items-center justify-center shadow-md ${isMonochromeTheme ? 'bg-gradient-to-br from-stone-200 to-stone-100' : 'bg-gradient-to-br from-rose-100 to-rose-50'}`}>
                                    <CeremonyIcon className={`h-10 w-10 ${isMonochromeTheme ? 'text-stone-600' : 'text-rose-400'}`} />
                                </div>
                            </div>
                            <h4 className="text-2xl font-serif font-medium text-[var(--text-primary)] uppercase tracking-wider">{labels.ceremony}</h4>
                            <div className="space-y-3 text-[var(--text-secondary)] w-full">
                                <p className="flex items-center justify-center gap-3 text-lg">
                                    <Clock className="h-5 w-5 text-accent flex-shrink-0" />
                                    <span className="font-sans">{cfg.misa_time || t("por_confirmar", "Por confirmar")} <T k="hrs">hrs</T></span>
                                </p>
                                <div className="flex flex-col items-center gap-1">
                                    <p className="font-serif text-lg text-[var(--text-primary)]">{cfg.misa_name}</p>
                                    <p className="text-sm font-light text-[var(--text-secondary)] italic max-w-[250px]">{cfg.misa_address}</p>
                                </div>
                            </div>
                            {cfg.misa_maps_link && (
                                <a 
                                    href={cfg.misa_maps_link} 
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="mt-auto pt-4 inline-flex items-center justify-center min-h-[44px] px-8 py-3 rounded-full text-[var(--button-contrast)] font-sans font-medium text-[11px] uppercase tracking-[0.2em] hover:opacity-90 transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5 no-underline" 
                                    style={{ background: buttonColor, color: buttonContrast }}
                                >
                                    <T k="como_llegar">¿Cómo llegar?</T>
                                </a>
                            )}
                        </div>
                    )}

                    <div className="flex-1 bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl rounded-3xl p-10 text-center space-y-6 hover:shadow-2xl transition-all flex flex-col items-center">
                        <div className="inline-flex justify-center">
                            <div className={`h-20 w-20 rounded-full flex items-center justify-center shadow-md ${isMonochromeTheme ? 'bg-gradient-to-br from-stone-200 to-stone-100' : 'bg-gradient-to-br from-amber-100 to-amber-50'}`}>
                                <ReceptionIcon className={`h-10 w-10 ${isMonochromeTheme ? 'text-stone-600' : 'text-amber-500'}`} />
                            </div>
                        </div>
                        <h4 className="text-2xl font-serif font-medium text-[var(--text-primary)] uppercase tracking-wider">{labels.reception}</h4>
                        <div className="space-y-3 text-[var(--text-secondary)] w-full">
                            <p className="flex items-center justify-center gap-3 text-lg">
                                <Clock className="h-5 w-5 text-accent flex-shrink-0" />
                                <span className="font-sans">
                                    {venueTime ? `${venueTime} hrs` : `${format(eventDate, 'HH:mm', { locale: es })} hrs`}
                                </span>
                            </p>
                            <div className="flex flex-col items-center gap-1">
                                <p className="font-serif text-lg text-[var(--text-primary)]">{event.venue_name}</p>
                                <p className="text-sm font-light text-[var(--text-secondary)] italic max-w-[250px]">{event.venue_address}</p>
                            </div>
                        </div>
                        {event.maps_link && (
                            <a 
                                href={event.maps_link} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="mt-auto pt-4 inline-flex items-center justify-center min-h-[44px] px-8 py-3 rounded-full text-[var(--button-contrast)] font-sans font-medium text-[11px] uppercase tracking-[0.2em] hover:opacity-90 transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5 no-underline" 
                                style={{ background: buttonColor, color: buttonContrast }}
                            >
                                <T k="como_llegar">¿Cómo llegar?</T>
                            </a>
                        )}
                    </div>
                </div>

                {event.maps_link && (
                    <div className="mt-16 max-w-5xl mx-auto">
                        <div className="bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl rounded-3xl overflow-hidden shadow-2xl">
                            <iframe
                                src={`https://maps.google.com/maps?q=${encodeURIComponent(event.venue_address || event.venue_name || '')}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                                width="100%"
                                height="450"
                                style={{ border: 0 }}
                                allowFullScreen={true}
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                className="w-full"
                            />
                        </div>
                        <p className="text-center text-sm text-[var(--text-secondary)] mt-4">
                            <T k="toca_el_mapa_para_ver_la_ubicacion_en_goog">Toca el mapa para ver la ubicación en Google Maps</T>
                        </p>
                    </div>
                )}
            </div>
        </section>
        );
    };

    const renderDressCode = () => (
        <section id="dress_code" key="dress_code" className="py-20 bg-[var(--section-bg-alt)]">
            <div className="max-w-3xl mx-auto px-6 text-center">
                {STORY_THEMES.includes(cfg.theme) ? <img src={storyAsset(cfg.theme, 'vestimenta')} alt="" className="ha-dress-img" /> : <Shirt className="h-10 w-10 mx-auto mb-8 text-accent/70" strokeWidth={1.5} />}
                <h3 className="text-4xl font-serif font-light text-[var(--text-primary)] mb-6"><T k="codigo_de_vestimenta">Código de Vestimenta</T></h3>
                <div className="bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl rounded-3xl p-8 sm:p-12 inline-block max-w-lg w-full">
                    <p className="text-2xl sm:text-3xl font-serif text-[var(--text-primary)]">{event.dress_code || t("formal", "Formal")}</p>
                    {STORY_THEMES.includes(cfg.theme) && <img src={storyAsset(cfg.theme, 'paleta')} alt="Paleta sugerida" className="ha-paleta" />}
                    {(cfg.dress_code_notes || cfg.dressCodeNotes) && (
                        <p className="text-sm text-[var(--text-secondary)] mt-4 leading-relaxed whitespace-pre-line">
                            {cfg.dress_code_notes || cfg.dressCodeNotes}
                        </p>
                    )}
                </div>
            </div>
        </section>
    );

    const renderItinerary = () => {
        if ((effectiveEventCategory === 'gender_reveal' && cfg.theme !== 'cinematic-motion') || cfg.theme === 'reveal-bw' || cfg.theme === 'reveal-duo') return null;
        const items = (Array.isArray(cfg?.itinerary) && cfg.itinerary.length > 0 ? cfg.itinerary : (Array.isArray(cfg?.schedule) ? cfg.schedule : []));
        if (items.length === 0) return null;
        
        const itineraryAccentColor = isMonochromeTheme ? '#FFFFFF' : accentColor;

        return (
            <section id="itinerary" key="itinerary" className="py-24 bg-[var(--section-bg-alt)]" style={invertedPanelStyle}>
                <div className="max-w-4xl mx-auto px-6">
                    <div className="text-center mb-16">
                        <h3 className="text-4xl sm:text-5xl font-serif font-light text-[var(--text-primary)] mb-4"><T k="itinerario">Itinerario</T></h3>
                        <p className="text-[var(--text-secondary)]"><T k="programa_del_dia">Programa del día</T></p>
                    </div>

                    <div className="invitation-itinerary-wrapper relative max-w-2xl mx-auto py-8">
                        <div className={`timeline-line absolute left-[27px] md:left-1/2 top-0 bottom-0 w-0.5 md:-translate-x-1/2 ${isMonochromeTheme ? 'bg-white/20' : 'bg-stone-300'}`} />
                        
                        <div className="space-y-12">
                            {items.map((item: any, idx: number) => {
                                const isEven = idx % 2 === 0;

                                const getItineraryIcon = () => {
                                    if (item.icon === 'crown') return Crown;
                                    if (item.icon === 'church') return Church;
                                    if (item.icon === 'camera') return Camera;
                                    if (item.icon === 'wine') return Wine;
                                    if (item.icon === 'utensils') return Utensils;
                                    if (item.icon === 'music') return Music;
                                    if (item.icon === 'party') return PartyPopper;
                                    if (item.icon === 'moon') return Moon;
                                    if (item.icon === 'clock') return Clock;
                                    if (item.icon === 'cake') return Cake;
                                    if (item.icon === 'heart') return Heart;

                                    const text = `${item.title || ''} ${item.event || ''} ${item.description || ''} ${item.location || ''}`.toLowerCase();
                                    
                                    if (text.includes('misa') || text.includes('ceremonia') || text.includes('religios') || text.includes('iglesia') || text.includes('capilla')) {
                                        return Church;
                                    }
                                    if (text.includes('look') || text.includes('vestido') || text.includes('princesa') || text.includes('tiara') || text.includes('corona')) {
                                        return Crown;
                                    }
                                    if (text.includes('foto') || text.includes('sesión') || text.includes('sesion') || text.includes('shooting')) {
                                        return Camera;
                                    }
                                    if (text.includes('recepción') || text.includes('recepcion') || text.includes('brindis') || text.includes('coctel') || text.includes('cocktail')) {
                                        return Wine;
                                    }
                                    if (text.includes('cena') || text.includes('banquete') || text.includes('comida') || text.includes('almuerzo') || text.includes('buffet') || text.includes('menu')) {
                                        return Utensils;
                                    }
                                    if (text.includes('vals') || text.includes('baile') || text.includes('pista') || text.includes('musica') || text.includes('música') || text.includes('cancion')) {
                                        return event?.event_type === 'xv' ? Crown : Music;
                                    }
                                    if (text.includes('show') || text.includes('espectaculo') || text.includes('fiesta') || text.includes('hora loca') || text.includes('after') || text.includes('dj') || text.includes('animacion')) {
                                        return PartyPopper;
                                    }
                                    if (text.includes('pastel') || text.includes('torta') || text.includes('mañanitas') || text.includes('cumple')) {
                                        return Cake;
                                    }

                                    if (event?.event_type === 'xv') {
                                        return Crown;
                                    }
                                    if (event?.event_type === 'bautizo') return Baby;
                                    if (event?.event_type === 'graduacion') return GraduationCap;
                                    if (event?.event_type === 'birthday') return Cake;

                                    return Heart;
                                };

                                const ItemIcon = getItineraryIcon();

                                const getPosadaIcon = () => {
                                    if (!isCinematicMotionTheme) return null;
                                    const txt = `${item.title || ''} ${item.event || ''} ${item.description || ''} ${item.location || ''}`.toLowerCase();
                                    if (txt.includes('piñata') || txt.includes('pinata')) return '/images/icons/pinata.png';
                                    if (txt.includes('posada') || txt.includes('canto') || txt.includes('farol')) return '/images/icons/farol.png';
                                    if (txt.includes('revelación') || txt.includes('revelacion') || txt.includes('luz') || txt.includes('luces')) return '/images/icons/luces.png';
                                    if (txt.includes('bebé') || txt.includes('bebe') || txt.includes('cena')) return '/images/icons/bebe.png';
                                    if (txt.includes('fogata') || txt.includes('ponche') || txt.includes('vela')) return '/images/icons/vela.png';
                                    return null;
                                };
                                const getHaciendaIcon = () => {
                                    if (!STORY_THEMES.includes(cfg.theme)) return null;
                                    const txt = `${item.title || ''} ${item.event || ''} ${item.description || ''}`.toLowerCase();
                                    if (txt.includes('pastel') || txt.includes('torta')) return storyAsset(cfg.theme, 'ico-pastel');
                                    if (txt.includes('ceremonia') || txt.includes('misa') || txt.includes('capilla') || txt.includes('iglesia') || txt.includes('civil')) return storyAsset(cfg.theme, 'ico-ceremonia');
                                    if (txt.includes('brindis') || txt.includes('coctel') || txt.includes('cóctel') || txt.includes('bebida')) return storyAsset(cfg.theme, 'ico-brindis');
                                    if (txt.includes('cena') || txt.includes('banquete') || txt.includes('comida')) return storyAsset(cfg.theme, 'ico-cena');
                                    if (txt.includes('fiesta') || txt.includes('baile') || txt.includes('vals') || txt.includes('música') || txt.includes('musica') || txt.includes('mariachi')) return storyAsset(cfg.theme, 'ico-fiesta');
                                    if (txt.includes('llegada') || txt.includes('recepción') || txt.includes('recepcion') || txt.includes('bienvenida')) return storyAsset(cfg.theme, 'ico-llegada');
                                    return storyAsset(cfg.theme, ['ico-llegada', 'ico-ceremonia', 'ico-brindis', 'ico-cena', 'ico-fiesta', 'ico-pastel'][idx % 6]);
                                };
                                const posadaIcon = getHaciendaIcon() || getPosadaIcon();

                                const itemTitle = item.title || item.event;
                                const itemDesc = item.description || item.location;

                                return (
                                    <div key={idx} className={`relative flex flex-col md:flex-row items-start md:items-center ${isEven ? 'md:flex-row-reverse' : ''}`}>
                                        <div className="timeline-dot absolute left-0 md:left-1/2 md:-translate-x-1/2 w-12 h-12 xs:w-14 xs:h-14 rounded-full bg-[var(--section-bg)] border-4 border-[var(--border-color)] flex items-center justify-center z-10 shadow-md transition-transform hover:scale-110" style={{color: itineraryAccentColor}}>
                                            {posadaIcon ? (
                                                <img src={posadaIcon} alt="Icono" className="w-6 h-6 xs:w-7 xs:h-7 object-contain" />
                                            ) : (
                                                <ItemIcon className="h-5 w-5 xs:h-6 xs:w-6" />
                                            )}
                                        </div>
                                        <div className={`timeline-item w-full md:w-1/2 pl-16 md:pl-0 ${isEven ? 'md:pr-16 md:text-right' : 'md:pl-16 md:text-left'}`}>
                                            <div className="bg-[var(--section-bg)]/80 backdrop-blur-sm p-5 xs:p-6 rounded-2xl border border-[var(--border-color)]/50 shadow-sm hover:shadow-md transition-shadow">
                                                <span className="inline-block px-3 py-1.5 rounded-full text-[9px] xs:text-[10px] font-bold tracking-[0.2em] uppercase mb-3" style={{backgroundColor: `${itineraryAccentColor}1A`, color: itineraryAccentColor}}>
                                                    {item.time}
                                                </span>
                                                <h4 className="text-lg xs:text-xl font-serif text-[var(--text-primary)]">{itemTitle}</h4>
                                                {itemDesc && <p className="text-[var(--text-secondary)] mt-2 text-sm xs:text-base leading-relaxed">{itemDesc}</p>}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </section>
        );
    };

    const renderRSVP = () => {
        const isConfirmaActive = isWhatsAppAvailable;
        const resolvedEventSlug = event?.slug || slug || '';
        const verifiedPassToken = !rsvpIsPreview ? (confirmedGuestToken || guest?.guest_token || guest?.id || null) : null;
        const guestRefToken = verifiedPassToken || guest?.guest_token || guest?.id || '';
        const rawBusinessNumber = (confirmaSettings?.business_number || event?.theme_config?.confirma_number || '').trim();
        const cleanBusinessNumber = rawBusinessNumber.replace(/\D/g, '') || '525512345678';
        const eventTitle = event?.title || 'el evento';
        const whatsappDeepLink = `https://wa.me/${cleanBusinessNumber}?text=${encodeURIComponent(`Confirmo mi asistencia a ${eventTitle} [ref:${guestRefToken}]`)}`;

        return (
        <section id="rsvp" key="rsvp" className="py-16 bg-[var(--section-bg)]">
            <div className="max-w-5xl mx-auto px-6">
                {STORY_THEMES.includes(cfg.theme) && (
                    <div className="ha-buzon-wrap">
                        <h3 className="text-4xl font-serif"><T k="confirma_tu_asistencia">Confirma tu asistencia</T></h3>
                        <img 
                            src={storyAsset(cfg.theme, buzonAnim ? 'buzon-abierto' : 'buzon-cerrado')} 
                            alt={cfg.theme === 'rosas' ? "Jaula: toca para confirmar" : "Buzón: toca para confirmar"}
                            className="ha-buzon" 
                            role="button" 
                            tabIndex={0}
                            onClick={() => { 
                                if (buzonAnim) return; 
                                setBuzonAnim(true); 
                                setTimeout(() => {
                                    setBuzonAnim(false);
                                    setShowRsvpModal(true);
                                }, 700); 
                            }}
                            onKeyDown={(e) => { 
                                if (e.key === 'Enter') { 
                                    setBuzonAnim(true); 
                                    setTimeout(() => {
                                        setBuzonAnim(false);
                                        setShowRsvpModal(true);
                                    }, 700); 
                                } 
                            }} 
                        />
                        <p className="ha-buzon-hint">{cfg.theme === 'rosas' ? t("toca_la_jaula_para_responder", "Toca la jaula para responder") : t("toca_el_buzon_para_responder", "Toca el buzón para responder")}</p>
                        <button
                            type="button"
                            onClick={() => setShowRsvpModal(true)}
                            className="ha-btn-confirm mt-4 inline-flex items-center justify-center px-8 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest cursor-pointer shadow-md hover:scale-105 active:scale-95 transition-transform"
                            style={{ background: buttonColor, color: buttonContrast }}
                        >
                            <T k="confirmar_asistencia">Confirmar Asistencia</T>
                        </button>
                    </div>
                )}
                <div className="invitation-rsvp-grid grid lg:grid-cols-2 gap-12 items-center" style={STORY_THEMES.includes(cfg.theme) ? { display: 'none' } : undefined}>
                    <div>
                        {guest && (
                            <div className="mb-6 animate-in fade-in slide-in-from-top-4 duration-700">
                                <span className="inline-block px-4 py-1 rounded-full bg-accent/10 border border-accent/20 text-accent text-[10px] font-black uppercase tracking-widest mb-4">
                                    <T k="invitacion_personalizada">Invitación Personalizada</T>
                                </span>
                                <h2 className="text-4xl sm:text-5xl font-serif text-[#1B2E1D]"><T k="hola">¡Hola,</T> {guest.name}!</h2>
                            </div>
                        )}

                        {rsvpSuccess ? (
                            <div className="animate-fade-in flex flex-col items-center lg:items-start text-center lg:text-left space-y-6">
                                <div className={`h-16 w-16 rounded-full flex items-center justify-center shadow-sm border ${
                                    rsvpIsPreview
                                        ? 'bg-amber-50 border-amber-200'
                                        : rsvpChoice === 'yes'
                                            ? 'bg-green-50 border-green-100'
                                            : 'bg-[var(--section-bg-alt)] border-[var(--border-color)]'
                                }`}>
                                    {rsvpIsPreview ? (
                                        <Eye className="h-8 w-8 text-amber-600" />
                                    ) : rsvpChoice === 'yes' ? (
                                        <CheckCircle2 className="h-8 w-8 text-green-500" />
                                    ) : (
                                        <X className="h-8 w-8 text-[var(--text-secondary)]" />
                                    )}
                                </div>

                                <div>
                                    <h2 className="text-3xl font-serif text-[var(--text-primary)] mb-1">
                                        {rsvpIsPreview
                                            ? t("vista_previa_no_se_guarda", "Vista previa — no se guarda")
                                            : (rsvpChoice === 'yes' ? t("confirmado", "¡Confirmado!") : t("anotado", "¡Anotado!"))}
                                    </h2>
                                    <p className="text-[var(--text-secondary)] text-sm">
                                        {rsvpIsPreview
                                            ? t("esta_es_una_simulacion_en_modo_vista_previ", "Esta es una simulación en modo vista previa. Tu respuesta no se registró en la base de datos.")
                                            : rsvpChoice === 'yes'
                                                ? `Gracias ${guestName || 'por confirmar'}. Tu respuesta ha sido registrada.`
                                                : `Lamentamos que no puedas acompañarnos, ${guestName || ''}. Se ha registrado tu respuesta.`}
                                    </p>
                                </div>

                                {!rsvpIsPreview && rsvpChoice === 'yes' && verifiedPassToken && (
                                    <div className="lg:hidden w-full flex flex-col items-center gap-6">
                                        <div ref={qrCardRef} className="bg-[var(--section-bg-alt)] border border-[var(--border-color)] rounded-2xl p-6 flex flex-col items-center gap-4 w-full max-w-xs">
                                            <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)]"><T k="tu_pase_de_entrada">Tu pase de entrada</T></p>
                                            <div className="bg-[var(--section-bg)] p-3 rounded-xl shadow-sm">
                                                <QRCodeCanvas
                                                    ref={qrCanvasRef}
                                                    value={`${window.location.origin}/i/${resolvedEventSlug}?t=${verifiedPassToken}`}
                                                    size={180}
                                                    level="M"
                                                    includeMargin={false}
                                                />
                                            </div>
                                            <p className="text-[10px] text-[var(--text-secondary)] text-center"><T k="muestra_este_codigo_en_la_entrada_del_even">Muestra este código en la entrada del evento</T></p>
                                            <button onClick={() => downloadQR(false)} className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors border border-[var(--card-border)] hover:border-stone-400 rounded-xl px-4 py-2">
                                                <Download className="h-3.5 w-3.5" /> <T k="descargar_qr">Descargar QR</T>
                                            </button>
                                        </div>

                                        <div className="w-full max-w-xs space-y-2">
                                            <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)] mb-3 text-center"><T k="agendar_en_mi_calendario">Agendar en mi calendario</T></p>
                                            <a href={generateGoogleCalendarLink()} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-[var(--card-border)] hover:border-stone-400 hover:bg-[var(--section-bg-alt)] transition-all text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)] cursor-pointer">
                                                <Calendar className="h-3.5 w-3.5" /> <T k="google_calendar">Google Calendar</T>
                                            </a>
                                            <button type="button" onClick={handleDownloadICal} className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-[var(--card-border)] hover:border-stone-400 hover:bg-[var(--section-bg-alt)] transition-all text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)] cursor-pointer">
                                                <Calendar className="h-3.5 w-3.5" /> <T k="ical_apple_outlook">iCal / Apple / Outlook</T>
                                            </button>
                                        </div>

                                        {isConfirmaActive && (
                                            <div className="w-full max-w-xs p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-center space-y-2">
                                                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                                                    <T k="deseas_tener_tu_pase_a_la_mano_y_recibir_r">¿Deseas tener tu pase a la mano y recibir recordatorios 48 hrs antes?</T>
                                                </p>
                                                <a
                                                    href={`https://wa.me/${cleanBusinessNumber}?text=${encodeURIComponent(`Hola! Ya confirmé mi asistencia a ${eventTitle} y autorizo recibir mi pase digital y recordatorios [ref:${guestRefToken}]`)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="w-full py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all"
                                                >
                                                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                                                    </svg>
                                                    <span><T k="enviar_pase_a_mi_whatsapp">Enviar pase a mi WhatsApp</T></span>
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {(rsvpIsPreview || !guestToken) && (
                                    <button onClick={() => { setRsvpSuccess(false); setRsvpIsPreview(false); }} className="text-[10px] uppercase tracking-[0.2em] font-bold text-stone-400 hover:text-[var(--text-secondary)] transition-colors pt-4 cursor-pointer">
                                        {rsvpIsPreview ? t("probar_de_nuevo", "PROBAR DE NUEVO") : t("modificar_respuesta", "MODIFICAR RESPUESTA")}
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-10">
                                <div className="space-y-2">
                                    <h3 className="text-3xl sm:text-4xl font-serif font-light text-[var(--text-primary)] mb-1"><T k="confirma_tu_asistencia">Confirma tu asistencia</T></h3>
                                    {event.rsvp_deadline && (
                                        <p className="text-sm text-[var(--text-secondary)] mb-4">
                                            <T k="por_favor_confirma_tu_asistencia_antes_del">Por favor confirma tu asistencia antes del</T> {format(new Date(event.rsvp_deadline), "dd 'de' MMMM 'de' yyyy", { locale: es })}
                                        </p>
                                    )}
                                    {cfg.rsvp_notes && (
                                        <p className="text-xs text-[var(--text-secondary)] italic max-w-md whitespace-pre-line mb-6">
                                            {cfg.rsvp_notes}
                                        </p>
                                    )}
                                </div>

                                {isConfirmaActive && guestRefToken && (
                                    <div className="p-4 sm:p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 mb-6">
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="w-8 h-8 rounded-full bg-[#25D366] flex items-center justify-center text-white shrink-0 shadow-sm">
                                                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                                                </svg>
                                            </div>
                                            <div>
                                                <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">Invitto Confirma</h4>
                                                <p className="text-[11px] text-[var(--text-secondary)]"><T k="prefieres_confirmar_por_whatsapp_nuestro_a">¿Prefieres confirmar por WhatsApp? Nuestro asistente te guía en segundos.</T></p>
                                            </div>
                                        </div>
                                        <a
                                            href={whatsappDeepLink}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mt-3 w-full py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all"
                                        >
                                            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                                            </svg>
                                            <T k="confirmar_por_whatsapp">Confirmar por WhatsApp</T>
                                        </a>
                                        <div className="relative flex py-3 items-center">
                                            <div className="flex-grow border-t border-[var(--border-color)] opacity-60"></div>
                                            <span className="flex-shrink mx-3 text-[10px] text-[var(--text-secondary)] uppercase tracking-wider font-bold"><T k="o_confirma_en_el_formulario">o confirma en el formulario</T></span>
                                            <div className="flex-grow border-t border-[var(--border-color)] opacity-60"></div>
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-8">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--text-secondary)]"><T k="nombre_completo">Nombre Completo</T></label>
                                        <input required type="text" value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Tu nombre" disabled={submitting} className="w-full bg-transparent border-b border-[var(--card-border)] py-3 focus:border-stone-400 outline-none transition-colors font-light text-xl text-[var(--text-primary)] placeholder:text-stone-500 placeholder:opacity-75" readOnly={!!guest && !!guestToken} />
                                    </div>

                                    {(!guest || guest.max_plus_ones > 0) && (
                                        <div className="flex flex-col gap-6">
                                            <label className="flex items-start gap-4 cursor-pointer group">
                                                <div className="relative flex items-center justify-center mt-1">
                                                    <input type="checkbox" checked={isAccompanied} onChange={(e) => { const checked = e.target.checked; setIsAccompanied(checked); if (checked) setShowPlusOnesModal(true); }} className="peer h-6 w-6 rounded-md border-2 border-[var(--card-border)] checked:bg-[#1B2E1D] checked:border-[#1B2E1D] transition-all appearance-none cursor-pointer" />
                                                    <X className="absolute h-4 w-4 text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none rotate-45" />
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                    <span className="text-sm font-black uppercase tracking-widest text-[#1B2E1D] group-hover:text-[var(--text-primary)] transition-colors">
                                                        {guest ? `CONFIRMAR ACOMPAÑANTES (TOTAL: ${(guest.max_plus_ones || 0) + 1} PERSONAS)` : `CONFIRMAR ACOMPAÑANTES`}
                                                    </span>
                                                    {isAccompanied && (
                                                        <div onClick={(e) => { e.preventDefault(); setShowPlusOnesModal(true); }} className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest font-medium hover:text-[#BD7474] transition-colors">
                                                            {adultsCount} <T k="adultos">Adultos,</T> {kidsCount} <T k="ninos">Niños •</T> <span className="underline underline-offset-2"><T k="editar">Editar</T></span>
                                                        </div>
                                                    )}
                                                </div>
                                            </label>
                                        </div>
                                    )}

                                    {error && <p className="text-red-500 text-sm font-semibold bg-red-50 border border-red-200 rounded-lg px-4 py-3">{error}</p>}

                                    <div className="space-y-4 pt-4">
                                        {/* Opt-in WhatsApp Checkbox: solo si el evento tiene WhatsApp y está habilitado en config */}
                                        {isWhatsAppRsvpVisible && (
                                            <label className="flex items-start gap-3 cursor-pointer group p-3 rounded-xl bg-[var(--section-bg-alt)] border border-[var(--border-color)]">
                                                <input
                                                    type="checkbox"
                                                    checked={whatsappOptIn}
                                                    onChange={(e) => setWhatsappOptIn(e.target.checked)}
                                                    className="mt-0.5 h-4 w-4 rounded border-stone-300 text-[#25D366] focus:ring-[#25D366] cursor-pointer"
                                                />
                                                <span className="text-xs text-[var(--text-secondary)] leading-snug">
                                                    <T k="deseo_recibir_mi_pase_digital_y_recordator">Deseo recibir mi pase digital y recordatorios de la celebración por WhatsApp</T>
                                                </span>
                                            </label>
                                        )}

                                        <button onClick={() => handleRsvp('yes')} disabled={submitting} className="w-full h-16 md:h-20 rounded-2xl text-[var(--button-contrast)] font-bold text-[10px] md:text-xs uppercase tracking-[0.35em] transition-all disabled:opacity-50 shadow-xl hover:shadow-2xl hover:-translate-y-0.5 active:scale-[0.98] flex items-center justify-center subtle-shimmer cursor-pointer" style={{ background: buttonColor, color: buttonContrast }}>
                                            {submitting ? t("procesando", "PROCESANDO...") : t("si_confirmar_asistencia", "SÍ, CONFIRMAR ASISTENCIA")}
                                        </button>
                                        <button onClick={() => setShowDeclineModal(true)} disabled={submitting} className="w-full h-12 text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold text-[10px] uppercase tracking-[0.2em] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer">
                                            <T k="no_podre_asistir">No podré asistir</T>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="hidden lg:flex flex-col items-center justify-center w-full max-w-md mx-auto">
                        {rsvpSuccess && !rsvpIsPreview && rsvpChoice === 'yes' && verifiedPassToken ? (
                            <div className="w-full flex flex-col items-center gap-8">
                                <div ref={qrCardDesktopRef} className="bg-[var(--section-bg)] border border-[var(--border-color)] rounded-[2rem] p-8 flex flex-col items-center gap-4 w-full shadow-2xl">
                                    <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-accent"><T k="tu_pase_de_entrada_2">Tu Pase de Entrada</T></p>
                                    <div className="bg-[var(--section-bg-alt)] p-4 rounded-2xl shadow-inner border border-[var(--card-border)]">
                                        <QRCodeCanvas
                                            id={`qr-desktop-${verifiedPassToken}`}
                                            value={`${window.location.origin}/i/${resolvedEventSlug}?t=${verifiedPassToken}`}
                                            size={200}
                                            level="H"
                                            fgColor={primaryColor}
                                        />
                                    </div>
                                    <button onClick={() => downloadQR(true)} className="mt-2 flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors border border-[var(--card-border)] hover:border-stone-400 rounded-xl px-6 py-3 shadow-sm cursor-pointer">
                                        <Download className="h-4 w-4" /> <T k="guardar_codigo">Guardar Código</T>
                                    </button>
                                    <div className="w-full max-w-xs space-y-2 pt-2">
                                        <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)] mb-2 text-center"><T k="agendar_en_mi_calendario">Agendar en mi calendario</T></p>
                                        <a href={generateGoogleCalendarLink()} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-[var(--card-border)] hover:border-stone-400 hover:bg-[var(--section-bg-alt)] transition-all text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)] cursor-pointer">
                                            <Calendar className="h-3.5 w-3.5" /> <T k="google_calendar">Google Calendar</T>
                                        </a>
                                        <button type="button" onClick={handleDownloadICal} className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-[var(--card-border)] hover:border-stone-400 hover:bg-[var(--section-bg-alt)] transition-all text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)] cursor-pointer">
                                            <Calendar className="h-3.5 w-3.5" /> <T k="ical_apple_outlook">iCal / Apple / Outlook</T>
                                        </button>
                                    </div>
                                    {isConfirmaActive && (
                                        <a
                                            href={`https://wa.me/${cleanBusinessNumber}?text=${encodeURIComponent(`Hola! Ya confirmé mi asistencia a ${eventTitle} y autorizo recibir mi pase digital y recordatorios [ref:${guestRefToken}]`)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="w-full py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all"
                                        >
                                            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                                            </svg>
                                            <span><T k="enviar_pase_a_mi_whatsapp">Enviar pase a mi WhatsApp</T></span>
                                        </a>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="bg-gradient-to-br from-[var(--section-bg-alt)] to-[var(--card-bg)] border border-[var(--border-color)] rounded-[2rem] p-12 flex flex-col items-center text-center gap-6 w-full shadow-2xl relative overflow-hidden opacity-60">
                                {rsvpSuccess && rsvpIsPreview ? (
                                    <>
                                        <Eye className="h-10 w-10 text-amber-600" />
                                        <h4 className="font-serif text-2xl text-[var(--text-primary)]">Vista previa — no se guarda</h4>
                                        <p className="text-xs text-[var(--text-secondary)]">El código QR se genera únicamente cuando una confirmación real se guarda.</p>
                                    </>
                                ) : (
                                    <>
                                        <Shield className="h-10 w-10 text-[var(--text-secondary)]" />
                                        <h4 className="font-serif text-3xl text-[var(--text-primary)]"><T k="pase_de_acceso">Pase de Acceso</T></h4>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal de Motivo de Declinación */}
            {showDeclineModal && typeof document !== 'undefined' && createPortal(
                <div 
                    className={`theme-${themeName} fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200`}
                    style={{ ...globalStyles, position: 'fixed', inset: 0, zIndex: 9999 }}
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setShowDeclineModal(false);
                    }}
                >
                    <div 
                        className="rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-[var(--border-color,#e5e7eb)] space-y-5 animate-in zoom-in-95 duration-200"
                        style={{ backgroundColor: cardBg || '#ffffff' }}
                    >
                        <div className="text-center space-y-2">
                            <span className="text-3xl">💌</span>
                            <h3 className="text-xl font-serif text-[var(--text-primary,#111827)]"><T k="lamentamos_que_no_puedas_acompanarnos">Lamentamos que no puedas acompañarnos</T></h3>
                            <p className="text-xs text-[var(--text-secondary,#6b7280)] leading-relaxed">
                                <T k="deseas_dejarle_unas_palabras_o_el_motivo_d">¿Deseas dejarle unas palabras o el motivo de tu ausencia a los festejados? (Opcional)</T>
                            </p>
                        </div>
                        <textarea
                            value={declineReason}
                            onChange={(e) => setDeclineReason(e.target.value)}
                            placeholder="Ej. Estaremos fuera de la ciudad ese fin de semana, pero les deseamos lo mejor en este gran día..."
                            className="w-full bg-[var(--section-bg-alt,#f9fafb)] border border-[var(--card-border,#e5e7eb)] rounded-2xl p-4 text-sm text-[var(--text-primary,#111827)] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#DF3B94] resize-none h-28"
                        />
                        <div className="flex flex-col gap-2 pt-2">
                            <button
                                onClick={() => {
                                    setShowDeclineModal(false);
                                    handleRsvp('no', declineReason);
                                }}
                                disabled={submitting}
                                className="w-full py-3.5 px-4 bg-[#222B38] hover:bg-stone-900 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
                            >
                                {declineReason.trim() ? t("enviar_motivo_y_registrar_ausencia", "Enviar motivo y registrar ausencia") : t("confirmar_que_no_podre_asistir", "Confirmar que no podré asistir")}
                            </button>
                            <button
                                onClick={() => setShowDeclineModal(false)}
                                className="w-full py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary,#6b7280)] hover:text-[var(--text-primary,#111827)] transition-colors cursor-pointer"
                            >
                                <T k="regresar">Regresar</T>
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Modal Popup RSVP (Hacienda / Popup) */}
            {showRsvpModal && typeof document !== 'undefined' && createPortal(
                <div 
                    className={`theme-${themeName} fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200`}
                    style={{ ...globalStyles, position: 'fixed', inset: 0, zIndex: 9990 }}
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setShowRsvpModal(false);
                    }}
                >
                    <div 
                        className="ha-rsvp-modal-box relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-200"
                        style={{ backgroundColor: cardBg || '#FFFDF8' }}
                    >
                        <button
                            type="button"
                            onClick={() => setShowRsvpModal(false)}
                            className="absolute top-4 right-4 p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100/70 transition-colors z-20 cursor-pointer"
                            aria-label="Cerrar modal de confirmación"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        {guest && (
                            <div className="mb-6 animate-in fade-in slide-in-from-top-4 duration-700 pr-8">
                                <span className="inline-block px-3 py-1 rounded-full bg-accent/10 border border-accent/20 text-accent text-[10px] font-black uppercase tracking-widest mb-2">
                                    <T k="invitacion_personalizada">Invitación Personalizada</T>
                                </span>
                                <h2 className="text-2xl sm:text-3xl font-serif text-[#1B2E1D]"><T k="hola">¡Hola,</T> {guest.name}!</h2>
                            </div>
                        )}

                        {rsvpSuccess ? (
                            <div className="animate-fade-in flex flex-col items-center text-center space-y-6 pt-2">
                                <div className={`h-16 w-16 rounded-full flex items-center justify-center shadow-sm border ${
                                    rsvpIsPreview
                                        ? 'bg-amber-50 border-amber-200'
                                        : rsvpChoice === 'yes'
                                            ? 'bg-green-50 border-green-100'
                                            : 'bg-[var(--section-bg-alt)] border-[var(--border-color)]'
                                }`}>
                                    {rsvpIsPreview ? (
                                        <Eye className="h-8 w-8 text-amber-600" />
                                    ) : rsvpChoice === 'yes' ? (
                                        <CheckCircle2 className="h-8 w-8 text-green-500" />
                                    ) : (
                                        <X className="h-8 w-8 text-[var(--text-secondary)]" />
                                    )}
                                </div>

                                <div>
                                    <h2 className="text-3xl font-serif text-[var(--text-primary)] mb-1">
                                        {rsvpIsPreview
                                            ? t("vista_previa_no_se_guarda", "Vista previa — no se guarda")
                                            : (rsvpChoice === 'yes' ? t("confirmado", "¡Confirmado!") : t("anotado", "¡Anotado!"))}
                                    </h2>
                                    <p className="text-[var(--text-secondary)] text-sm">
                                        {rsvpIsPreview
                                            ? t("esta_es_una_simulacion_en_modo_vista_previ", "Esta es una simulación en modo vista previa. Tu respuesta no se registró en la base de datos.")
                                            : rsvpChoice === 'yes'
                                                ? `Gracias ${guestName || 'por confirmar'}. Tu respuesta ha sido registrada.`
                                                : `Lamentamos que no puedas acompañarnos, ${guestName || ''}. Se ha registrado tu respuesta.`}
                                    </p>
                                </div>

                                {!rsvpIsPreview && rsvpChoice === 'yes' && verifiedPassToken && (
                                    <div className="w-full flex flex-col items-center gap-6">
                                        <div ref={qrCardModalRef} className="bg-[var(--section-bg-alt)] border border-[var(--border-color)] rounded-2xl p-6 flex flex-col items-center gap-4 w-full max-w-xs shadow-md">
                                            <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)]"><T k="tu_pase_de_entrada">Tu pase de entrada</T></p>
                                            <div className="bg-white p-3 rounded-xl shadow-sm border border-stone-100">
                                                <QRCodeCanvas
                                                    value={`${window.location.origin}/i/${resolvedEventSlug}?t=${verifiedPassToken}`}
                                                    size={180}
                                                    level="M"
                                                    includeMargin={false}
                                                />
                                            </div>
                                            <p className="text-[10px] text-[var(--text-secondary)] text-center"><T k="muestra_este_codigo_en_la_entrada_del_even">Muestra este código en la entrada del evento</T></p>
                                            <button onClick={() => downloadQR(false, true)} className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors border border-[var(--card-border)] hover:border-stone-400 rounded-xl px-4 py-2 cursor-pointer">
                                                <Download className="h-3.5 w-3.5" /> <T k="descargar_qr">Descargar QR</T>
                                            </button>
                                        </div>

                                        <div className="w-full max-w-xs space-y-2">
                                            <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)] mb-3 text-center"><T k="agendar_en_mi_calendario">Agendar en mi calendario</T></p>
                                            <a href={generateGoogleCalendarLink()} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-[var(--card-border)] hover:border-stone-400 hover:bg-[var(--section-bg-alt)] transition-all text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)] cursor-pointer">
                                                <Calendar className="h-3.5 w-3.5" /> <T k="google_calendar">Google Calendar</T>
                                            </a>
                                            <button type="button" onClick={handleDownloadICal} className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-[var(--card-border)] hover:border-stone-400 hover:bg-[var(--section-bg-alt)] transition-all text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text-secondary)] cursor-pointer">
                                                <Calendar className="h-3.5 w-3.5" /> <T k="ical_apple_outlook">iCal / Apple / Outlook</T>
                                            </button>
                                        </div>

                                        {isConfirmaActive && (
                                            <div className="w-full max-w-xs p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-center space-y-2">
                                                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                                                    <T k="deseas_tener_tu_pase_a_la_mano_y_recibir_r">¿Deseas tener tu pase a la mano y recibir recordatorios 48 hrs antes?</T>
                                                </p>
                                                <a
                                                    href={`https://wa.me/${cleanBusinessNumber}?text=${encodeURIComponent(`Hola! Ya confirmé mi asistencia a ${eventTitle} y autorizo recibir mi pase digital y recordatorios [ref:${guestRefToken}]`)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="w-full py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all"
                                                >
                                                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                                                    </svg>
                                                    <span><T k="enviar_pase_a_mi_whatsapp">Enviar pase a mi WhatsApp</T></span>
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {(rsvpIsPreview || !guestToken) && (
                                    <button onClick={() => { setRsvpSuccess(false); setRsvpIsPreview(false); }} className="text-[10px] uppercase tracking-[0.2em] font-bold text-stone-400 hover:text-[var(--text-secondary)] transition-colors pt-2 cursor-pointer">
                                        {rsvpIsPreview ? t("probar_de_nuevo", "PROBAR DE NUEVO") : t("modificar_respuesta", "MODIFICAR RESPUESTA")}
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-6 pt-2">
                                <div className="space-y-2">
                                    <h3 className="text-2xl sm:text-3xl font-serif font-light text-[var(--text-primary)]"><T k="confirma_tu_asistencia">Confirma tu asistencia</T></h3>
                                    {event.rsvp_deadline && (
                                        <p className="text-xs text-[var(--text-secondary)]">
                                            <T k="por_favor_confirma_tu_asistencia_antes_del">Por favor confirma tu asistencia antes del</T> {format(new Date(event.rsvp_deadline), "dd 'de' MMMM 'de' yyyy", { locale: es })}
                                        </p>
                                    )}
                                    {cfg.rsvp_notes && (
                                        <p className="text-xs text-[var(--text-secondary)] italic whitespace-pre-line">
                                            {cfg.rsvp_notes}
                                        </p>
                                    )}
                                </div>

                                {isConfirmaActive && guestRefToken && (
                                    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25">
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="w-8 h-8 rounded-full bg-[#25D366] flex items-center justify-center text-white shrink-0 shadow-sm">
                                                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                                                </svg>
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-bold text-[var(--text-primary)]">Invitto Confirma</h4>
                                                <p className="text-[10px] text-[var(--text-secondary)]"><T k="prefieres_confirmar_por_whatsapp_te_guia_e">¿Prefieres confirmar por WhatsApp? Te guía en segundos.</T></p>
                                            </div>
                                        </div>
                                        <a
                                            href={whatsappDeepLink}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mt-2 w-full py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all"
                                        >
                                            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                                            </svg>
                                            <T k="confirmar_por_whatsapp">Confirmar por WhatsApp</T>
                                        </a>
                                        <div className="relative flex py-2 items-center">
                                            <div className="flex-grow border-t border-[var(--border-color)] opacity-60"></div>
                                            <span className="flex-shrink mx-3 text-[9px] text-[var(--text-secondary)] uppercase tracking-wider font-bold"><T k="o_confirma_en_el_formulario">o confirma en el formulario</T></span>
                                            <div className="flex-grow border-t border-[var(--border-color)] opacity-60"></div>
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-6">
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--text-secondary)]"><T k="nombre_completo">Nombre Completo</T></label>
                                        <input 
                                            required 
                                            type="text" 
                                            value={guestName} 
                                            onChange={(e) => setGuestName(e.target.value)} 
                                            placeholder="Tu nombre" 
                                            disabled={submitting} 
                                            className="w-full bg-transparent border-b border-[var(--card-border)] py-2.5 focus:border-stone-400 outline-none transition-colors font-light text-lg text-[var(--text-primary)] placeholder:text-stone-400" 
                                            readOnly={!!guest && !!guestToken} 
                                        />
                                    </div>

                                    {(!guest || guest.max_plus_ones > 0) && (
                                        <div className="flex flex-col gap-4">
                                            <label className="flex items-start gap-4 cursor-pointer group">
                                                <div className="relative flex items-center justify-center mt-1">
                                                    <input 
                                                        type="checkbox" 
                                                        checked={isAccompanied} 
                                                        onChange={(e) => { 
                                                            const checked = e.target.checked; 
                                                            setIsAccompanied(checked); 
                                                            if (checked) setShowPlusOnesModal(true); 
                                                        }} 
                                                        className="peer h-5 w-5 rounded-md border-2 border-[var(--card-border)] checked:bg-[#1B2E1D] checked:border-[#1B2E1D] transition-all appearance-none cursor-pointer" 
                                                    />
                                                    <X className="absolute h-3.5 w-3.5 text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none rotate-45" />
                                                </div>
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-xs font-black uppercase tracking-widest text-[#1B2E1D] group-hover:text-[var(--text-primary)] transition-colors">
                                                        {guest ? `CONFIRMAR ACOMPAÑANTES (TOTAL: ${(guest.max_plus_ones || 0) + 1} PERSONAS)` : `CONFIRMAR ACOMPAÑANTES`}
                                                    </span>
                                                    {isAccompanied && (
                                                        <div onClick={(e) => { e.preventDefault(); setShowPlusOnesModal(true); }} className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest font-medium hover:text-[#BD7474] transition-colors cursor-pointer">
                                                            {adultsCount} <T k="adultos">Adultos,</T> {kidsCount} <T k="ninos">Niños •</T> <span className="underline underline-offset-2"><T k="editar">Editar</T></span>
                                                        </div>
                                                    )}
                                                </div>
                                            </label>
                                        </div>
                                    )}

                                    {error && <p className="text-red-500 text-xs font-semibold bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

                                    <div className="space-y-3 pt-2">
                                        {isWhatsAppRsvpVisible && (
                                            <label className="flex items-start gap-3 cursor-pointer group p-3 rounded-xl bg-[var(--section-bg-alt)] border border-[var(--border-color)]">
                                                <input
                                                    type="checkbox"
                                                    checked={whatsappOptIn}
                                                    onChange={(e) => setWhatsappOptIn(e.target.checked)}
                                                    className="mt-0.5 h-4 w-4 rounded border-stone-300 text-[#25D366] focus:ring-[#25D366] cursor-pointer"
                                                />
                                                <span className="text-xs text-[var(--text-secondary)] leading-snug">
                                                    <T k="deseo_recibir_mi_pase_digital_y_recordator">Deseo recibir mi pase digital y recordatorios de la celebración por WhatsApp</T>
                                                </span>
                                            </label>
                                        )}

                                        <button 
                                            onClick={() => handleRsvp('yes')} 
                                            disabled={submitting} 
                                            className="w-full h-14 rounded-2xl text-[var(--button-contrast)] font-bold text-xs uppercase tracking-[0.25em] transition-all disabled:opacity-50 shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:scale-[0.98] flex items-center justify-center subtle-shimmer cursor-pointer" 
                                            style={{ background: buttonColor, color: buttonContrast }}
                                        >
                                            {submitting ? t("procesando", "PROCESANDO...") : t("si_confirmar_asistencia", "SÍ, CONFIRMAR ASISTENCIA")}
                                        </button>
                                        <button 
                                            onClick={() => setShowDeclineModal(true)} 
                                            disabled={submitting} 
                                            className="w-full h-10 text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold text-[10px] uppercase tracking-[0.2em] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                                        >
                                            <T k="no_podre_asistir">No podré asistir</T>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>,
                document.body
            )}
        </section>
        );
    };

    const isRegistryPreviewMode = Boolean(
        isDemo ||
        rawToken === 'admin' ||
        rawToken === 'preview' ||
        rawToken === 'token-preview' ||
        searchParams.get('preview') === 'true' ||
        searchParams.get('wizard') === 'true' ||
        isMockEventId(event?.id)
    );

    const renderGifts = () => {
        const hasInteractiveRegistry = Boolean(publicRegistry?.registry?.is_visible);

        // Si el usuario desactivó regalos legacy y tampoco tiene mesa interactiva visible
        const hideLegacyGifts =
            cfg?.showGifts === false || cfg?.show_gifts === false || cfg?.gift_registry_type === 'none';

        if (hideLegacyGifts && !hasInteractiveRegistry) {
            return null;
        }

        if (hideLegacyGifts && hasInteractiveRegistry && publicRegistry) {
            return (
                <PublicGiftRegistrySection
                    key="gifts"
                    data={publicRegistry}
                    defaultGuestName={guest?.name}
                    guestToken={guestToken}
                    isPreviewMode={isRegistryPreviewMode}
                    sectionStyle={invertedPanelStyle}
                    onRefresh={refreshPublicRegistry}
                />
            );
        }

        const isCashOnly = cfg?.gift_registry_type === 'cash';
        const isRegistryOnly = cfg?.gift_registry_type === 'registry';

        const rawRegistryOptions = cfg?.registry_items 
            || cfg?.giftRegistry?.options 
            || cfg?.gift_registry?.options 
            || [];
        const safeRegistryOptions = Array.isArray(rawRegistryOptions) ? rawRegistryOptions : [];

        const storeItems = safeRegistryOptions
            .map((item: any) => ({
                store: item.store || item.type || item.name || t("mesa_de_regalos", "Mesa de Regalos"),
                link: item.link || item.url || '',
                description: item.description || ''
            }))
            .filter((item: any) => {
                const name = (item.store || '').toLowerCase();
                return !name.includes('efectivo') && !name.includes('sobre') && !name.includes('transferencia');
            });

        // Solo mostrar tiendas si no es exclusivamente efectivo y hay tiendas configuradas (o fallback para modo registro)
        const finalItems = isCashOnly ? [] : (storeItems.length > 0 ? storeItems : (isRegistryOnly ? [
            { store: 'Liverpool', link: 'https://liverpool.com.mx' },
            { store: 'Amazon', link: 'https://amazon.com.mx' }
        ] : []));

        // Si hay Mesa de Regalos interactiva visible, mostrarla primero (y conservar Lluvia de Sobres / tiendas legacy si existen)
        if (hasInteractiveRegistry && publicRegistry) {
            const hasCashDetails = !isRegistryOnly && Boolean(cfg?.bank_name || cfg?.bank_clabe || cfg?.bank_beneficiary);
            return (
                <div key="gifts" id="gifts">
                    <PublicGiftRegistrySection
                        data={publicRegistry}
                        defaultGuestName={guest?.name}
                        guestToken={guestToken}
                        isPreviewMode={isRegistryPreviewMode}
                        sectionStyle={invertedPanelStyle}
                        onRefresh={refreshPublicRegistry}
                    />
                    {hasCashDetails && (
                        <section className="pb-20 bg-[var(--section-bg-alt)]" style={invertedPanelStyle}>
                            <div className="max-w-3xl mx-auto px-6">
                                <div className="bg-[var(--card-bg)] border border-[var(--card-border)] shadow-lg rounded-3xl p-6 sm:p-10 text-center">
                                    <p className="text-sm uppercase tracking-wider text-[var(--text-secondary)] mb-3">
                                        {cfg?.cash_gift_title || t("lluvia_de_sobres", "Lluvia de Sobres")}
                                    </p>
                                    <p className="text-[var(--text-secondary)] max-w-md mx-auto text-sm whitespace-pre-line">
                                        {cfg?.cash_gift_message || cfg?.cashGiftMessage || t("si_prefieres_hacernos_un_obsequio_en_efect", "Si prefieres hacernos un obsequio en efectivo, te lo agradeceremos mucho")}
                                    </p>
                                    <div className="mt-6 p-4 rounded-2xl bg-[var(--section-bg)] border border-[var(--card-border)] text-xs text-[var(--text-primary)] max-w-sm mx-auto space-y-1.5 text-left">
                                        {cfg.bank_name && <p><span className="font-bold text-accent"><T k="banco">Banco:</T></span> {cfg.bank_name}</p>}
                                        {cfg.bank_clabe && <p><span className="font-bold text-accent"><T k="clabe">CLABE:</T></span> {cfg.bank_clabe}</p>}
                                        {cfg.bank_beneficiary && <p><span className="font-bold text-accent"><T k="beneficiario">Beneficiario:</T></span> {cfg.bank_beneficiary}</p>}
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}
                </div>
            );
        }

        return (
            <section id="gifts" key="gifts" className="py-24 bg-[var(--section-bg-alt)]" style={invertedPanelStyle}>
                <div className="max-w-3xl mx-auto px-6">
                    <div className="text-center mb-12">
                        <h3 className="text-4xl font-serif font-light text-[var(--text-primary)] mb-4">
                            {cfg?.gift_title || cfg?.giftTitle || t("mesa_de_regalos", "Mesa de Regalos")}
                        </h3>
                        <p className="text-[var(--text-secondary)] leading-relaxed max-w-xl mx-auto whitespace-pre-line">
                            {cfg?.gift_message || cfg?.giftMessage || t("nuestro_mejor_regalo_es_que_estes_con_noso", "Nuestro mejor regalo es que estés con nosotros en nuestro día, pero si quieres hacernos un obsequio aquí están nuestras opciones")}
                        </p>
                    </div>

                    <div className="bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl rounded-3xl p-6 sm:p-12 text-center">
                        <Gift className="h-16 w-16 mx-auto mb-8 text-accent" />
                        
                        {finalItems.length > 0 && (
                            <div className="flex flex-col sm:flex-row gap-3.5 sm:gap-4 justify-center items-center mb-8 flex-wrap">
                                {finalItems.map((item: any, idx: number) => {
                                    const Component = item.link ? 'a' : 'div';
                                    return (
                                        <Component
                                            key={idx}
                                            href={item.link || undefined}
                                            target={item.link ? "_blank" : undefined}
                                            rel={item.link ? "noopener noreferrer" : undefined}
                                            className="w-full sm:w-auto min-w-[190px] max-w-[270px] px-6 py-4 rounded-2xl border-2 border-accent text-accent hover:bg-accent hover:text-[var(--accent-contrast)] font-sans font-bold text-xs uppercase tracking-wider transition-all duration-200 shadow-xs hover:shadow-md hover:-translate-y-0.5 flex items-center justify-center gap-2.5 cursor-pointer no-underline group/btn"
                                        >
                                            <Gift className="h-4 w-4 shrink-0 opacity-70 group-hover/btn:scale-110 transition-transform" />
                                            <span className="truncate">{item.store}</span>
                                            {item.link && <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60 group-hover/btn:translate-x-0.5 transition-transform" />}
                                        </Component>
                                    );
                                })}
                            </div>
                        )}

                        {!isRegistryOnly && (
                            <div className={finalItems.length > 0 ? "mt-12 pt-8 border-t border-[var(--card-border)]" : ""}>
                                <p className="text-sm uppercase tracking-wider text-[var(--text-secondary)] mb-4">
                                    {cfg?.cash_gift_title || t("lluvia_de_sobres", "Lluvia de Sobres")}
                                </p>
                                <p className="text-[var(--text-secondary)] max-w-md mx-auto text-sm whitespace-pre-line">
                                    {cfg?.cash_gift_message || cfg?.cashGiftMessage || t("si_prefieres_hacernos_un_obsequio_en_efect", "Si prefieres hacernos un obsequio en efectivo, te lo agradeceremos mucho")}
                                </p>
                                {(cfg?.bank_name || cfg?.bank_clabe || cfg?.bank_beneficiary) && (
                                    <div className="mt-6 p-4 rounded-2xl bg-[var(--section-bg)] border border-[var(--card-border)] text-xs text-[var(--text-primary)] max-w-sm mx-auto space-y-1.5 text-left">
                                        {cfg.bank_name && <p><span className="font-bold text-accent"><T k="banco">Banco:</T></span> {cfg.bank_name}</p>}
                                        {cfg.bank_clabe && <p><span className="font-bold text-accent"><T k="clabe">CLABE:</T></span> {cfg.bank_clabe}</p>}
                                        {cfg.bank_beneficiary && <p><span className="font-bold text-accent"><T k="beneficiario">Beneficiario:</T></span> {cfg.bank_beneficiary}</p>}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </section>
        );
    };

    const renderGallery = () => {
        const rawImages = cfg?.gallery_images 
            || cfg?.galleryImages 
            || cfg?.gallery 
            || cfg?.photoGallery?.images 
            || [];
        // Map string arrays to the {url, caption} format expected by PhotoGallery and filter valid URLs
        const galleryImages = (Array.isArray(rawImages) ? rawImages : [])
            .map((img: any) => typeof img === 'string' ? { url: img, caption: '' } : img)
            .filter((img: any) => typeof img?.url === 'string' && img.url.trim().length > 0);

        if (galleryImages.length === 0) {
            return null;
        }

        return (
            <div id="gallery" key="gallery">
                <PhotoGallery
                    images={galleryImages}
                    title={cfg?.gallery_title || cfg?.galleryTitle || "Galería de Fotos"}
                    subtitle={cfg?.gallery_subtitle || cfg?.gallerySubtitle || t("momentos_inolvidables_compartidos_con_amor", "Momentos inolvidables compartidos con amor.")}
                    grayscale={isMonochromeTheme}
                />
            </div>
        );
    };

    const renderChambelanes = () => {
        if (effectiveEventCategory === 'gender_reveal' || cfg.theme === 'reveal-bw' || cfg.theme === 'reveal-duo') return null;
        const chambelanesList = Array.isArray(cfg.chambelanes) ? cfg.chambelanes : [];
        const damasList = Array.isArray(cfg.damas) ? cfg.damas : [];
        const padrinosList = Array.isArray(cfg.padrinos)
            ? cfg.padrinos
            : (typeof cfg.padrinos === 'string' && cfg.padrinos.trim().length > 0)
                ? [{ role: 'Padrinos de Honor', names: cfg.padrinos.replace(/^Padrinos(?: de Honor)?:\s*/i, '').replace(/^Mis Padrinos:\s*/i, '') }]
                : [];

        const hasChambelanes = chambelanesList.length > 0;
        const hasDamas = damasList.length > 0;
        const hasPadrinos = padrinosList.length > 0;
        const hasParents = !!cfg.parents;

        if (!hasChambelanes && !hasDamas && !hasPadrinos && !hasParents) return null;

        const parentsTitle = (effectiveEventCategory === 'xv' || effectiveEventCategory === 'bautizo' || effectiveEventCategory === 'comunion')
            ? t("mis_padres", "Mis Padres")
            : t("nuestros_padres", "Nuestros Padres");

        return (
            <section id="chambelanes" key="chambelanes" className="py-24 bg-[var(--section-bg)]">
                <div className="max-w-6xl mx-auto px-6">
                    <div className="text-center mb-16">
                        <h3 className="text-4xl sm:text-5xl font-serif font-light text-[var(--text-primary)] mb-4"><T k="corte_de_honor">Corte de Honor</T></h3>
                        <p className="text-[var(--text-secondary)]"><T k="acompanantes_especiales">Acompañantes especiales</T></p>
                    </div>

                    {hasParents && (
                        <div className="mb-16">
                            <h4 className="text-2xl font-serif text-center mb-8 text-[var(--text-primary)]">{parentsTitle}</h4>
                            {typeof cfg.parents === 'string' ? (
                                <div className="max-w-md mx-auto bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl rounded-xl p-6 text-center">
                                    <p className="text-lg font-serif text-[var(--text-primary)]">{cfg.parents}</p>
                                </div>
                            ) : (cfg.parents?.bride || cfg.parents?.groom) ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {cfg.parents.bride && (
                                        <div className="bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl rounded-xl p-6 text-center">
                                            <p className="text-sm uppercase tracking-wider text-[var(--text-secondary)] mb-4 font-bold" style={{color: accentColor}}><T k="padres_de_la_novia">Padres de la Novia</T></p>
                                            {cfg.parents.bride.father && <p className="text-lg font-serif text-[var(--text-primary)] mb-2">{cfg.parents.bride.father}</p>}
                                            {cfg.parents.bride.mother && <p className="text-lg font-serif text-[var(--text-primary)]">{cfg.parents.bride.mother}</p>}
                                        </div>
                                    )}
                                    {cfg.parents.groom && (
                                        <div className="bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl rounded-xl p-6 text-center">
                                            <p className="text-sm uppercase tracking-wider text-[var(--text-secondary)] mb-4 font-bold" style={{color: accentColor}}><T k="padres_del_novio">Padres del Novio</T></p>
                                            {cfg.parents.groom.father && <p className="text-lg font-serif text-[var(--text-primary)] mb-2">{cfg.parents.groom.father}</p>}
                                            {cfg.parents.groom.mother && <p className="text-lg font-serif text-[var(--text-primary)]">{cfg.parents.groom.mother}</p>}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="max-w-md mx-auto bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl rounded-xl p-6 text-center">
                                    {cfg.parents?.father && <p className="text-lg font-serif text-[var(--text-primary)] mb-2">{cfg.parents.father}</p>}
                                    {cfg.parents?.mother && <p className="text-lg font-serif text-[var(--text-primary)]">{cfg.parents.mother}</p>}
                                </div>
                            )}
                        </div>
                    )}

                    <div className={`grid gap-12 ${hasChambelanes && hasDamas ? 'grid-cols-1 md:grid-cols-2' : hasPadrinos ? 'grid-cols-1' : 'max-w-2xl mx-auto'}`}>
                        {hasChambelanes && (
                            <div>
                                <h4 className="text-2xl font-serif text-center mb-8 text-[var(--text-primary)]"><T k="chambelanes">Chambelanes</T></h4>
                                <div className="space-y-4">
                                    {chambelanesList.map((name: any, idx: number) => (
                                        <div key={idx} className="bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl rounded-xl p-4 text-center">
                                            <p className="text-lg text-[var(--text-primary)]">{typeof name === 'string' ? name : name?.name || String(name)}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {hasDamas && (
                            <div>
                                <h4 className="text-2xl font-serif text-center mb-8 text-[var(--text-primary)]"><T k="damas">Damas</T></h4>
                                <div className="space-y-4">
                                    {damasList.map((name: any, idx: number) => (
                                        <div key={idx} className="bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl rounded-xl p-4 text-center">
                                            <p className="text-lg text-[var(--text-primary)]">{typeof name === 'string' ? name : name?.name || String(name)}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {hasPadrinos && (
                            <div className={hasChambelanes || hasDamas ? 'md:col-span-2' : ''}>
                                <h4 className="text-2xl font-serif text-center mb-8 text-[var(--text-primary)]"><T k="padrinos">Padrinos</T></h4>
                                <div className="invitation-chambelanes-grid grid grid-cols-1 md:grid-cols-3 gap-6">
                                    {padrinosList.map((padrino: any, idx: number) => {
                                        const role = (typeof padrino === 'object' && padrino?.role) ? padrino.role : t("padrinos", "Padrinos");
                                        const names = (typeof padrino === 'object' && padrino?.names) ? padrino.names : String(padrino || '');
                                        return (
                                            <div key={idx} className="bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl rounded-xl p-6 text-center">
                                                <p className="text-sm uppercase tracking-wider text-[var(--text-secondary)] mb-2 font-bold" style={{color: accentColor}}>{role}</p>
                                                <p className="text-lg font-serif text-[var(--text-primary)]">{names}</p>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </section>
        );
    };

    const renderAccommodation = () => {
        if (effectiveEventCategory === 'gender_reveal' || cfg.theme === 'reveal-bw' || cfg.theme === 'reveal-duo') return null;
        const rawHotelList = cfg.hotels || cfg.accommodations?.hotels || [];
        const hotelList = Array.isArray(rawHotelList) ? rawHotelList : [];
        if (hotelList.length === 0) return null;

        return (
            <section id="hotels" key="hotels" className="py-24 bg-[var(--section-bg-alt)] border-b border-[var(--border-color)]">
                <div className="max-w-6xl mx-auto px-6">
                    <div className="text-center mb-16">
                        <Hotel className="h-12 w-12 mx-auto mb-6 text-accent" />
                        <h3 className="text-3xl sm:text-5xl font-serif font-light text-[var(--text-primary)] mb-4"><T k="hoteles_y_hospedaje">Hoteles y Hospedaje</T></h3>
                        <p className="text-sm font-sans uppercase tracking-[0.2em] text-[var(--text-secondary)]"><T k="alojamiento_recomendado_para_invitados">Alojamiento recomendado para invitados</T></p>
                    </div>
                    <div className="invitation-hotels-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                        {hotelList.map((hotel: any, idx: number) => (
                            <div key={idx} className="bg-[var(--card-bg)] rounded-2xl overflow-hidden border border-[var(--card-border)] p-6 sm:p-8 flex flex-col justify-between shadow-lg hover:shadow-xl transition-all relative">
                                {hotel.isRecommended && (
                                    <div className="absolute top-4 right-4 bg-amber-500/10 text-amber-600 border border-amber-500/30 text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">
                                        <T k="recomendado">Recomendado</T>
                                    </div>
                                )}
                                <div>
                                    <h4 className="text-xl font-serif font-semibold text-[var(--text-primary)] mb-2">{hotel.name}</h4>
                                    {(hotel.address || hotel.distance) && (
                                        <p className="text-xs text-accent font-medium mb-3 flex items-center gap-1.5">
                                            <span>📍</span> {hotel.address || hotel.distance}
                                        </p>
                                    )}
                                    {hotel.description && (
                                        <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-4 whitespace-pre-line">{hotel.description}</p>
                                    )}
                                    {(hotel.code || hotel.discount) && (
                                        <div className="mb-4 p-3 rounded-xl bg-[var(--section-bg)] border border-[var(--border-color)] text-xs">
                                            <span className="font-semibold text-accent uppercase tracking-wider block text-[10px] mb-0.5"><T k="codigo_tarifa_especial">Código / Tarifa Especial:</T></span>
                                            <span className="font-mono font-bold text-[var(--text-primary)]">{hotel.code || hotel.discount}</span>
                                        </div>
                                    )}
                                    {hotel.price && (
                                        <p className="text-xs font-bold text-[var(--text-primary)] mb-4">
                                            <T k="tarifa_aprox">Tarifa aprox:</T> <span className="text-accent">{hotel.price}</span>
                                        </p>
                                    )}
                                </div>
                                {hotel.link && (
                                    <a 
                                        href={hotel.link.startsWith('http') ? hotel.link : `https://${hotel.link}`} 
                                        target="_blank" 
                                        rel="noopener noreferrer" 
                                        className="mt-4 flex items-center justify-center min-h-[44px] w-full py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider text-[var(--button-contrast)] hover:opacity-90 transition-opacity shadow-md no-underline"
                                        style={{ background: buttonColor, color: buttonContrast }}
                                    >
                                        <T k="ver_hotel_reservar">Ver Hotel / Reservar</T>
                                    </a>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        );
    };

    const renderFooter = () => {
        const handleWatermarkClick = () => {
            const eventCategoria = event?.event_type || 'evento';
            const eventSlug = slug || event?.slug || '';
            if (typeof window !== 'undefined' && (window as any).fbq) {
                (window as any).fbq('trackCustom', 'ClicMarcaAgua', {
                    categoria: eventCategoria,
                    slug: eventSlug
                });
            }
            trackEvent('ClicMarcaAgua', {
                categoria: eventCategoria,
                slug: eventSlug
            });
        };

        // Mensaje de cierre: parte del módulo Pie en TODAS las plantillas.
        // Texto editable (closing_message); si no hay, se sugiere uno según el tipo de evento.
        // Tipografía: usa la de títulos de la plantilla (font-serif / reglas del tema), no una fija.
        // Solo se muestra si show_closing_message === true: las invitaciones nuevas lo traen prendido
        // desde el asistente; las que ya existían no cambian hasta que el anfitrión lo active.
        const showClosing = cfg.show_closing_message === true || cfg.showClosingMessage === true;
        const closingText = (cfg.closing_message ?? cfg.closingMessage ?? getDefaultClosingMessage(event?.event_type)).trim();
        const closingDate = event?.date_time ? new Date(event.date_time) : null;
        const closingDateLabel = closingDate && !isNaN(closingDate.getTime()) ? format(closingDate, 'dd · MM · yyyy') : '';

        return (
            <footer id="footer" key="footer" className={`bg-[var(--section-bg-alt)] text-[var(--text-primary)] ${showClosing && closingText ? '' : 'pt-10'} pb-10 text-center space-y-4`}>
                {showClosing && closingText && (
                    <div
                        className="invitation-closing relative px-8 py-20 sm:py-24 mb-10"
                        style={{ background: 'var(--color-button-raw)', color: 'var(--button-contrast)' }}
                    >
                        {isAdminMode && (
                            <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); setEditingSection('footer'); }}
                                className="absolute top-4 right-4 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-stone-50 text-stone-700 rounded-lg border border-stone-200 shadow-sm text-xs font-medium normal-case tracking-normal cursor-pointer"
                                title="Editar mensaje de cierre"
                            >
                                <Edit2 className="h-3.5 w-3.5 text-stone-400" />
                                <span>Editar</span>
                            </button>
                        )}
                        <div className="invitation-closing-ornament mx-auto mb-8 flex items-center justify-center gap-3" aria-hidden="true">
                            <span className="h-px w-10 bg-current opacity-40" />
                            <span className="h-1.5 w-1.5 rotate-45 bg-current opacity-60" />
                            <span className="h-px w-10 bg-current opacity-40" />
                        </div>
                        <h2
                            className="invitation-closing-title font-serif font-light mx-auto max-w-xl whitespace-pre-line"
                            style={{ fontSize: 'clamp(2.4rem, 10vw, 4rem)', lineHeight: 1.1, textWrap: 'balance' } as React.CSSProperties}
                        >
                            {closingText}
                        </h2>
                        {(event?.title || closingDateLabel) && (
                            <p className="invitation-closing-sub mt-7 text-[11px] uppercase tracking-[0.32em] opacity-75">
                                {[event?.title, closingDateLabel].filter(Boolean).join('  ·  ')}
                            </p>
                        )}
                    </div>
                )}
                {isAdminMode && !(showClosing && closingText) && (
                    <button
                        type="button"
                        onClick={() => setEditingSection('footer')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-stone-700 rounded-lg border border-stone-200 shadow-sm text-xs font-medium normal-case tracking-normal cursor-pointer"
                    >
                        <Edit2 className="h-3.5 w-3.5 text-stone-400" />
                        <span>Agregar mensaje de cierre</span>
                    </button>
                )}
                <div className="h-px w-32 mx-auto mb-6" style={{backgroundColor: accentColor, opacity: 0.4}} />
                <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--text-secondary)]">
                    Creado con amor · <a 
                        href="https://invitto.com.mx/" 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        onClick={handleWatermarkClick}
                        className="hover:text-accent transition-colors underline decoration-dotted underline-offset-4"
                    >
                        Crea tu invitación con Invitto
                    </a>
                </p>
                <p className="text-[10px] text-[var(--text-secondary)]">© {new Date().getFullYear()} Todos los derechos reservados</p>
            </footer>
        );
    };

    // ── Section Mapping ──────────────────────────────────────────────
    const SECTION_COMPONENTS: Record<SectionId, () => React.ReactNode> = {
        hero:          renderHero,
        guest_welcome: renderGuestWelcome,
        message:       renderMessage,
        location:      renderLocation,
        dress_code:    renderDressCode,
        itinerary:     renderItinerary,
        rsvp:          renderRSVP,
        gifts:         renderGifts,
        gallery:       renderGallery,
        chambelanes:   renderChambelanes,
        hotels:        renderAccommodation,
        footer:        () => null, // El footer se renderiza explícita e incondicionalmente al final absoluto
        countdown:     () => null, // Integrated into Hero
    };

    const pageOgTitle = event.title || 'Invitación Digital';
    const pageOgDescription = [
        event.date_time
            ? (() => {
                try {
                    return format(new Date(event.date_time), "EEEE d 'de' MMMM 'de' yyyy", { locale: es });
                } catch {
                    return '';
                }
            })()
            : '',
        event.venue_name || '',
        cfg?.welcome_quote || '¡Estás invitado! Abre tu invitación y confirma tu asistencia.',
    ].filter(Boolean).join(' · ');
    const pageOgImage =
        (heroImageUrl && /^https?:\/\//i.test(heroImageUrl))
            ? heroImageUrl
            : (heroImageUrl && heroImageUrl.startsWith('/'))
                ? `https://invitto.com.mx${heroImageUrl}`
                : 'https://invitto.com.mx/og-invitation.jpg';
    const pageCanonicalUrl = event.slug ? `https://invitto.com.mx/i/${encodeURIComponent(event.slug)}` : 'https://invitto.com.mx/';

    return (
        <TemplateTextsProvider cfg={cfg}>
        <RetirarSeoEstatico />
        <Helmet>
            <title>{`${pageOgTitle} · Invitto`}</title>
            <meta name="description" content={pageOgDescription} />
            <link rel="canonical" href={pageCanonicalUrl} />
            <meta property="og:title" content={pageOgTitle} />
            <meta property="og:description" content={pageOgDescription} />
            <meta property="og:image" content={pageOgImage} />
            <meta property="og:url" content={pageCanonicalUrl} />
            <meta name="twitter:title" content={pageOgTitle} />
            <meta name="twitter:description" content={pageOgDescription} />
            <meta name="twitter:image" content={pageOgImage} />
        </Helmet>
        <div className={`min-h-screen bg-[var(--section-bg)] text-[var(--text-primary)] transition-colors duration-500 theme-${themeName}`} style={globalStyles}>
            <style>{commonStyles}</style>

            {/* Parallax Backdrop for Cinematic Motion Theme */}
            {isCinematicMotionTheme && (
                <CinematicParallaxBackdrop accentColor={_accentColor} />
            )}

            {/* Sticky Draft Banner for Owner Preview */}
            {!event.is_published && isOwner && (
                <>
                    <aside aria-label="Aviso de borrador" className="sticky top-0 z-[1000] bg-stone-950/95 text-white px-3 sm:px-6 py-2.5 backdrop-blur-md border-b border-white/10 shadow-2xl">
                        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <span className="bg-[#DF3B94] text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm shrink-0">
                                    Borrador
                                </span>
                                <p className="text-stone-300 truncate hidden md:inline">
                                    Solo tú puedes ver esta vista previa con tus datos. Publícala para compartirla con tus invitados.
                                </p>
                                <p className="text-stone-300 truncate md:hidden text-[11px]">
                                    Vista previa de tu invitación
                                </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <Link
                                    to={`/dashboard/design/${event.id}${checkoutIntent.plan ? `?plan=${checkoutIntent.plan}` : ''}${checkoutIntent.coupon ? `${checkoutIntent.plan ? '&' : '?'}coupon=${checkoutIntent.coupon}` : ''}`}
                                    className="px-2.5 sm:px-3 py-1.5 bg-white/10 hover:bg-white/20 text-stone-200 rounded-xl transition-colors text-xs font-medium flex items-center gap-1.5"
                                    title="Personalizar diseño y funciones"
                                >
                                    <Palette className="h-3.5 w-3.5 text-stone-400" />
                                    <span className="hidden sm:inline">Personalizar</span>
                                </Link>
                                <Link
                                    to={publishCta ? publishCta.url : `/planes?id=${event.id}`}
                                    className="inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-1.5 sm:py-2 bg-gradient-to-r from-[#DF3B94] to-pink-600 hover:from-[#C52A7C] hover:to-pink-700 text-white font-bold rounded-xl transition-all shadow-md shadow-pink-500/25 active:scale-95 text-xs tracking-wide whitespace-nowrap cursor-pointer"
                                >
                                    <Crown className="h-3.5 w-3.5 text-amber-200 fill-amber-200/40 shrink-0" />
                                    <span>{publishCta ? publishCta.buttonText : 'Publicar mi invitación – desde $499'}</span>
                                </Link>
                                <Link
                                    to={`/planes?id=${event.id}&theme=${themeName}${checkoutIntent.coupon ? `&coupon=${encodeURIComponent(checkoutIntent.coupon)}` : ''}`}
                                    className="hidden lg:inline text-[11px] text-stone-400 hover:text-white underline underline-offset-2 ml-1"
                                >
                                    Ver planes
                                </Link>
                            </div>
                        </div>
                    </aside>

                    {/* Mobile Floating Action Bar for Draft */}
                    <div className="fixed bottom-4 left-3 right-3 z-[995] sm:hidden bg-stone-950/95 backdrop-blur-md text-white p-3 rounded-2xl shadow-2xl border border-white/15 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-[10px] text-stone-400 font-semibold uppercase tracking-wider">¿Te gustó cómo quedó?</p>
                            <p className="text-xs font-bold text-white truncate">Actívala para tus invitados</p>
                        </div>
                        <Link
                            to={publishCta ? publishCta.url : `/planes?id=${event.id}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-[#DF3B94] to-pink-600 hover:from-[#C52A7C] hover:to-pink-700 text-white font-bold rounded-xl text-xs shadow-lg shadow-pink-500/30 whitespace-nowrap active:scale-95 transition-transform"
                        >
                            <span>{publishCta ? publishCta.mobileButtonText : 'Publicar – desde $499'}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>

                    {/* Subtle Draft Watermark Badge on Desktop */}
                    <div className="fixed bottom-6 left-6 z-[900] pointer-events-none opacity-80 select-none hidden sm:flex items-center gap-2 bg-stone-950/80 backdrop-blur-md text-stone-300 px-3.5 py-1.5 rounded-full border border-white/15 shadow-xl text-[10px] font-mono uppercase tracking-widest">
                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                        <span>Borrador · Vista Previa Privada</span>
                    </div>
                </>
            )}
            
            {/* Demo Showcase Navigation & Template Drawer */}
            {isDemo && (
                <>
                    {/* Flechas Laterales Flotantes (Desktop) */}
                    <Link
                        to={`/i/${prevDemo.slug}?t=token-preview&category=${activeCategory}`}
                        className="fixed left-4 top-1/2 -translate-y-1/2 z-[990] hidden lg:flex items-center group no-underline"
                        title={`Ejemplo anterior de ${currentCategoryObj?.name}: ${prevDemo.name}`}
                    >
                        <div className="w-12 h-12 rounded-full bg-stone-900/80 hover:bg-stone-900 text-white backdrop-blur-md border border-white/20 shadow-2xl flex items-center justify-center transition-all group-hover:scale-110 group-hover:border-[#DF3B94]">
                            <ChevronLeft className="h-6 w-6 transition-transform group-hover:-translate-x-0.5" />
                        </div>
                        {/* Tooltip flotante al hover */}
                        <div className="absolute left-16 top-1/2 -translate-y-1/2 hidden group-hover:flex items-center gap-3 bg-stone-950/95 text-white p-2 rounded-2xl shadow-2xl border border-white/10 backdrop-blur-md whitespace-nowrap pointer-events-none animate-in fade-in slide-in-from-left-2 duration-200">
                            <img src={prevDemo.thumbnail} alt={prevDemo.name} className="w-10 h-10 rounded-xl object-cover border border-white/10" />
                            <div className="pr-3 text-left">
                                <p className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Anterior ({activeFilteredIndex + 1 > 1 ? activeFilteredIndex : effectiveDemos.length}/{effectiveDemos.length} · {currentCategoryObj?.name})</p>
                                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                                    <span>{prevDemo.icon}</span> {prevDemo.name}
                                </p>
                            </div>
                        </div>
                    </Link>

                    <Link
                        to={`/i/${nextDemo.slug}?t=token-preview&category=${activeCategory}`}
                        className="fixed right-4 top-1/2 -translate-y-1/2 z-[990] hidden lg:flex items-center group no-underline"
                        title={`Siguiente ejemplo de ${currentCategoryObj?.name}: ${nextDemo.name}`}
                    >
                        {/* Tooltip flotante al hover */}
                        <div className="absolute right-16 top-1/2 -translate-y-1/2 hidden group-hover:flex items-center gap-3 bg-stone-950/95 text-white p-2 rounded-2xl shadow-2xl border border-white/10 backdrop-blur-md whitespace-nowrap pointer-events-none animate-in fade-in slide-in-from-right-2 duration-200">
                            <div className="pl-3 text-right">
                                <p className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Siguiente ({((activeFilteredIndex + 1) % effectiveDemos.length) + 1}/{effectiveDemos.length} · {currentCategoryObj?.name})</p>
                                <p className="text-xs font-bold text-white flex items-center gap-1.5 justify-end">
                                    <span>{nextDemo.name}</span> <span>{nextDemo.icon}</span>
                                </p>
                            </div>
                            <img src={nextDemo.thumbnail} alt={nextDemo.name} className="w-10 h-10 rounded-xl object-cover border border-white/10" />
                        </div>
                        <div className="w-12 h-12 rounded-full bg-stone-900/80 hover:bg-stone-900 text-white backdrop-blur-md border border-white/20 shadow-2xl flex items-center justify-center transition-all group-hover:scale-110 group-hover:border-[#DF3B94]">
                            <ChevronRight className="h-6 w-6 transition-transform group-hover:translate-x-0.5" />
                        </div>
                    </Link>

                    {/* Barra Inferior Flotante */}
                    <div className="fixed bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 z-[999] flex flex-col sm:flex-row items-center gap-2 p-2 pt-3.5 sm:p-2 bg-stone-950/95 sm:bg-stone-950/90 backdrop-blur-xl border border-white/15 rounded-2xl sm:rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.55)] transition-all max-w-[96vw] w-[calc(100vw-24px)] sm:w-auto">
                        {/* Badge flotante del plan en móvil */}
                        {(() => {
                            const badge = planCatalogBadge(currentDemo.plan);
                            return (
                                <span
                                    className={`sm:hidden absolute -top-3.5 left-1/2 -translate-x-1/2 z-10 inline-flex items-center px-3 py-1 rounded-full text-[10px] uppercase tracking-widest font-bold backdrop-blur-md border shadow-lg whitespace-nowrap pointer-events-none ${badge.classes}`}
                                    title={badge.label}
                                >
                                    {badge.label}
                                </span>
                            );
                        })()}

                        {/* Fila de controles de navegación (en móvil superior, en desktop en línea) */}
                        <div className="flex items-center justify-between sm:justify-start gap-1 sm:gap-2 w-full sm:w-auto">
                            {/* Botón Flecha Anterior */}
                            <Link
                                to={`/i/${prevDemo.slug}?t=token-preview&category=${activeCategory}`}
                                className="flex items-center justify-center gap-1 px-2 sm:px-2.5 py-2 sm:py-2 min-h-[44px] sm:min-h-0 rounded-full text-xs font-semibold text-stone-200 hover:text-white hover:bg-white/10 transition-colors no-underline shrink-0"
                                title={`Ejemplo anterior de ${currentCategoryObj?.name}: ${prevDemo.name}`}
                            >
                                <ChevronLeft className="h-4 w-4 shrink-0" />
                                <span className="hidden md:inline">Anterior</span>
                            </Link>

                            {/* SELECTOR DE CATEGORÍA CON POPOVER */}
                            <div className="relative shrink-0">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowCategoryMenu(prev => !prev);
                                        setShowTemplateMenu(false);
                                    }}
                                    className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2 min-h-[44px] sm:min-h-0 rounded-full text-xs font-bold transition-all border ${
                                        showCategoryMenu 
                                            ? 'bg-[#DF3B94] text-white border-[#DF3B94]' 
                                            : 'bg-white/10 hover:bg-white/20 text-stone-200 hover:text-white border-white/10'
                                    }`}
                                    title="Filtrar por categoría (Bodas, Infantiles, XV, etc.)"
                                >
                                    <span className="text-xs sm:text-sm">{currentCategoryObj?.emoji}</span>
                                    <span className="inline max-w-[85px] sm:max-w-[90px] truncate">{currentCategoryObj?.name}</span>
                                    <ChevronDown className={`h-3 w-3 text-stone-400 transition-transform ${showCategoryMenu ? 'rotate-180 text-white' : ''}`} />
                                </button>

                                {/* Dropdown Popover de Categorías */}
                                {showCategoryMenu && (
                                    <>
                                        <div 
                                            className="fixed inset-0 z-40 bg-transparent" 
                                            onClick={() => setShowCategoryMenu(false)} 
                                        />
                                        <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 z-50 w-56 sm:w-64 bg-stone-950/95 backdrop-blur-2xl border border-white/15 rounded-2xl shadow-2xl p-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
                                            <div className="px-3 py-1.5 border-b border-white/10 mb-1 flex items-center justify-between">
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Filtrar por Categoría</span>
                                                <span className="text-[10px] text-stone-500 font-mono">{CANONICAL_TEMPLATES.length} modelos</span>
                                            </div>
                                            <div className="space-y-1">
                                                {DEMO_CATEGORIES.map(cat => {
                                                    const isSel = activeCategory === cat.id;
                                                    const count = cat.id === 'todas'
                                                        ? CANONICAL_TEMPLATES.length
                                                        : CANONICAL_TEMPLATES.filter(t => t.category === cat.id || (t.categories && t.categories.includes(cat.id))).length;
                                                    return (
                                                        <button
                                                            key={cat.id}
                                                            type="button"
                                                            onClick={() => handleSelectCategory(cat.id)}
                                                            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                                                                isSel
                                                                    ? 'bg-[#DF3B94] text-white font-bold shadow-md'
                                                                    : 'text-stone-300 hover:text-white hover:bg-white/10'
                                                            }`}
                                                        >
                                                            <div className="flex items-center gap-2">
                                                                <span>{cat.emoji}</span>
                                                                <span>{cat.name}</span>
                                                            </div>
                                                            <div className="flex items-center gap-1.5">
                                                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isSel ? 'bg-black/20 text-white' : 'bg-stone-800 text-stone-400'}`}>
                                                                    {count}
                                                                </span>
                                                                {isSel && <Check className="w-3.5 h-3.5 text-white" />}
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Botón Selector / Catálogo de Modelos (abre Drawer lateral) */}
                            <button
                                type="button"
                                onClick={() => {
                                    setShowTemplateMenu(prev => !prev);
                                    setShowCategoryMenu(false);
                                }}
                                className="flex flex-1 sm:flex-initial min-w-0 items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-2 sm:py-2 min-h-[44px] sm:min-h-0 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/10 hover:border-white/25 active:scale-95 sm:shrink-0"
                                title={`Explorar las ${effectiveDemos.length} plantillas de ${currentCategoryObj?.name}`}
                            >
                                <span className="text-sm shrink-0">{currentDemo.icon}</span>
                                <span className="sm:max-w-[130px] truncate">{currentDemo.name}</span>
                                {(() => {
                                    const badge = planCatalogBadge(currentDemo.plan);
                                    return (
                                        <span
                                            className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[9px] uppercase tracking-widest font-bold backdrop-blur-md border shrink-0 leading-tight ${badge.classes}`}
                                            title={badge.label}
                                        >
                                            {badge.label}
                                        </span>
                                    );
                                })()}
                                <span className="text-[10px] text-stone-400 font-mono hidden sm:inline">({activeFilteredIndex + 1}/{effectiveDemos.length})</span>
                                <ChevronDown className={`h-3.5 w-3.5 text-stone-400 transition-transform shrink-0 ${showTemplateMenu ? 'rotate-180' : ''}`} />
                            </button>

                            {/* Botón Flecha Siguiente */}
                            <Link
                                to={`/i/${nextDemo.slug}?t=token-preview&category=${activeCategory}`}
                                className="flex items-center justify-center gap-1 px-2 sm:px-2.5 py-2 sm:py-2 min-h-[44px] sm:min-h-0 rounded-full text-xs font-semibold text-stone-200 hover:text-white hover:bg-white/10 transition-colors no-underline shrink-0"
                                title={`Siguiente ejemplo de ${currentCategoryObj?.name}: ${nextDemo.name}`}
                            >
                                <span className="hidden md:inline">Siguiente</span>
                                <ChevronRight className="h-4 w-4 shrink-0" />
                            </Link>

                            <div className="hidden sm:block h-4 w-px bg-white/20 mx-0.5 sm:mx-1 shrink-0" />

                            {/* Botón Galería de Ejemplos (Desktop) */}
                            <Link 
                                to={`/ejemplos${activeCategory !== 'todas' ? `?category=${activeCategory}` : ''}`} 
                                title="Ver galería completa de ejemplos" 
                                className="no-underline hidden sm:flex items-center justify-center p-2 rounded-full text-stone-300 hover:text-white hover:bg-white/10 transition-all shrink-0"
                            >
                                <LayoutGrid className="h-4 w-4" />
                            </Link>

                            {/* Botón Inicio (Desktop) */}
                            <Link 
                                to="/" 
                                title="Ir a inicio" 
                                className="no-underline hidden sm:flex items-center justify-center p-2 rounded-full text-stone-300 hover:text-white hover:bg-white/10 transition-all shrink-0"
                            >
                                <Home className="h-4 w-4" />
                            </Link>
                        </div>

                        {/* Fila inferior móvil: Catálogo + Inicio + CTA principal (En desktop: solo CTA en línea) */}
                        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                            <Link 
                                to={`/ejemplos${activeCategory !== 'todas' ? `?category=${activeCategory}` : ''}`} 
                                title="Ver galería completa de ejemplos" 
                                aria-label="Ver catálogo de plantillas"
                                className="no-underline sm:hidden flex items-center justify-center w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 text-stone-200 hover:text-white border border-white/10 transition-all shrink-0 active:scale-95"
                            >
                                <LayoutGrid className="h-4 w-4" />
                            </Link>

                            <Link 
                                to="/" 
                                title="Ir a inicio" 
                                aria-label="Ir a inicio"
                                className="no-underline sm:hidden flex items-center justify-center w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 text-stone-200 hover:text-white border border-white/10 transition-all shrink-0 active:scale-95"
                            >
                                <Home className="h-4 w-4" />
                            </Link>

                            {/* Botón Principal: Usar esta plantilla */}
                            <Link 
                                to={buildCreateUrl(cfg.theme || currentDemo.id || 'classic', event?.event_type || currentDemo.category || (activeCategory !== 'todas' ? activeCategory : '') || 'wedding')} 
                                onClick={() => {
                                    const eventCategoria = event?.event_type || currentDemo.category || (activeCategory !== 'todas' ? activeCategory : '') || 'wedding';
                                    const eventSlug = slug || event?.slug || '';
                                    if (typeof window !== 'undefined' && (window as any).fbq) {
                                        (window as any).fbq('trackCustom', 'ClicMarcaAgua', {
                                            categoria: eventCategoria,
                                            slug: eventSlug
                                        });
                                    }
                                    trackEvent('ClicMarcaAgua', {
                                        categoria: eventCategoria,
                                        slug: eventSlug,
                                        item_name: cfg.theme || currentDemo.id || 'classic'
                                    });
                                }}
                                className="flex-1 sm:flex-initial sm:w-auto min-h-[44px] px-4 sm:px-5 py-2.5 sm:py-2 rounded-xl sm:rounded-full text-xs sm:text-sm font-bold bg-[#DF3B94] hover:bg-[#C52A7C] text-white shadow-lg flex items-center justify-center gap-1.5 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer whitespace-nowrap no-underline shrink-0"
                            >
                                <span className="sm:hidden">Usar esta plantilla</span>
                                <span className="hidden sm:inline">Quiero esta plantilla</span>
                                <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
                            </Link>
                        </div>
                    </div>

                    {/* Menú Lateral / Drawer para Seleccionar el Modelo a Ver */}
                    {showTemplateMenu && (
                        <div className="fixed inset-0 z-[1000] flex justify-end animate-in fade-in duration-200">
                            {/* Backdrop oscurecido */}
                            <div 
                                className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
                                onClick={() => setShowTemplateMenu(false)}
                            />

                            {/* Panel Drawer lateral */}
                            <div className="relative w-full max-w-md bg-stone-900 text-white h-full shadow-2xl flex flex-col z-10 border-l border-white/10 overflow-hidden animate-in slide-in-from-right duration-300">
                                {/* Header del Drawer */}
                                <div className="p-5 border-b border-white/10 flex items-center justify-between bg-stone-950/70">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <Palette className="h-4 w-4 text-[#DF3B94]" />
                                            <h3 className="font-bold text-sm sm:text-base tracking-wide text-white">Modelos Disponibles</h3>
                                        </div>
                                        <p className="text-[11px] text-stone-400 mt-0.5">{effectiveDemos.length} plantillas en {currentCategoryObj?.name}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowTemplateMenu(false)}
                                        className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-white/10 transition-all"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                {/* Barra de Tabs de Categorías en el Drawer */}
                                <div className="px-4 py-3 border-b border-white/10 bg-stone-950/50 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                                    {DEMO_CATEGORIES.map(cat => {
                                        const isSel = activeCategory === cat.id;
                                        const count = cat.id === 'todas'
                                            ? CANONICAL_TEMPLATES.length
                                            : CANONICAL_TEMPLATES.filter(t => t.category === cat.id || (t.categories && t.categories.includes(cat.id))).length;
                                        return (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() => handleSelectCategory(cat.id)}
                                                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                                                    isSel
                                                        ? 'bg-[#DF3B94] text-white shadow-md'
                                                        : 'bg-stone-800/80 hover:bg-stone-800 text-stone-300 border border-white/5'
                                                }`}
                                            >
                                                <span>{cat.emoji}</span>
                                                <span>{cat.name}</span>
                                                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSel ? 'bg-black/20 text-white' : 'bg-stone-700 text-stone-400'}`}>
                                                    {count}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Lista de Plantillas con Scroll */}
                                <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                                    {effectiveDemos.map((tpl, idx) => {
                                        const isCurrent = tpl.slug === slug || tpl.id === cfg.theme;
                                        return (
                                            <Link
                                                key={tpl.id}
                                                to={`/i/${tpl.slug}?t=token-preview&category=${activeCategory}`}
                                                onClick={() => setShowTemplateMenu(false)}
                                                className={`flex items-center gap-3.5 p-3 rounded-2xl border transition-all no-underline ${
                                                    isCurrent 
                                                        ? 'bg-[#DF3B94]/15 border-[#DF3B94] shadow-md ring-1 ring-[#DF3B94]/40' 
                                                        : 'bg-stone-800/60 hover:bg-stone-800 border-white/5 hover:border-white/20'
                                                }`}
                                            >
                                                <div className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-white/10">
                                                    <img src={tpl.thumbnail} alt={tpl.name} className="w-full h-full object-cover" />
                                                    <div className="absolute inset-0 bg-black/20" />
                                                    <span className="absolute bottom-1 right-1 text-xs">{tpl.icon}</span>
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between gap-1.5">
                                                        <h4 className={`text-xs font-bold truncate ${isCurrent ? 'text-[#DF3B94]' : 'text-white'}`}>
                                                            {tpl.name}
                                                        </h4>
                                                        <div className="flex items-center gap-1 shrink-0">
                                                            {(() => {
                                                                const badge = planCatalogBadge(tpl.plan);
                                                                return (
                                                                    <span className={`px-2 py-0.5 rounded-full text-[9px] uppercase tracking-wider font-bold border leading-tight ${badge.classes}`}>
                                                                        {badge.label}
                                                                    </span>
                                                                );
                                                            })()}
                                                            <span className="text-[9px] font-mono text-stone-400 bg-black/40 px-1.5 py-0.5 rounded">
                                                                #{idx + 1}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <p className="text-[10px] text-stone-400 mt-0.5 truncate">{tpl.categoryLabel}</p>
                                                    
                                                    {isCurrent ? (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 mt-1">
                                                            <CheckCircle2 className="h-3 w-3" /> Viendo ahora
                                                        </span>
                                                    ) : (
                                                        <span className="text-[10px] text-stone-400 hover:text-stone-200 mt-1 block">
                                                            Ver ejemplo en vivo →
                                                        </span>
                                                    )}
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>

                                {/* Footer del Drawer */}
                                <div className="p-4 border-t border-white/10 bg-stone-950/70 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <Link 
                                            to="/" 
                                            onClick={() => setShowTemplateMenu(false)}
                                            className="text-xs text-stone-400 hover:text-white transition-colors flex items-center gap-1.5 no-underline"
                                            title="Ir al inicio"
                                        >
                                            <Home className="h-3.5 w-3.5" />
                                            <span>Inicio</span>
                                        </Link>
                                        <span className="text-stone-600">•</span>
                                        <Link 
                                            to="/ejemplos" 
                                            onClick={() => setShowTemplateMenu(false)}
                                            className="text-xs text-stone-400 hover:text-white transition-colors flex items-center gap-1.5 no-underline"
                                            title="Ver galería completa"
                                        >
                                            <LayoutGrid className="h-3.5 w-3.5" />
                                            <span>Ver Galería</span>
                                        </Link>
                                    </div>
                                    <Link
                                        to={buildCreateUrl(cfg.theme || currentDemo.id || 'classic', event?.event_type || currentDemo.category || (activeCategory !== 'todas' ? activeCategory : '') || 'wedding')}
                                        onClick={() => {
                                            setShowTemplateMenu(false);
                                            const eventCategoria = event?.event_type || currentDemo.category || (activeCategory !== 'todas' ? activeCategory : '') || 'wedding';
                                            const eventSlug = slug || event?.slug || '';
                                            if (typeof window !== 'undefined' && (window as any).fbq) {
                                                (window as any).fbq('trackCustom', 'ClicMarcaAgua', {
                                                    categoria: eventCategoria,
                                                    slug: eventSlug
                                                });
                                            }
                                            trackEvent('ClicMarcaAgua', {
                                                categoria: eventCategoria,
                                                slug: eventSlug,
                                                item_name: cfg.theme || currentDemo.id || 'classic'
                                            });
                                        }}
                                        className="px-4 py-2 rounded-xl text-xs font-bold bg-[#DF3B94] hover:bg-[#C52A7C] text-white shadow-md transition-all active:scale-95 no-underline"
                                    >
                                        Comenzar con {currentDemo.name}
                                    </Link>
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Parallax de la plantilla (solo plantillas que lo declaran en lib/parallax.ts) */}
            <ParallaxLayers theme={planTier !== 'clasico' || isDemo || isAdminMode || event?.is_published === false ? cfg.theme : null} />

            {/* PRE-RENDER Intro (Sobre Digital Animado a pantalla completa / Pantalla de Entrada) */}
            <AnimatePresence mode="wait">
            {(cfg.theme !== 'dulce-espera' && !STORY_THEMES.includes(cfg.theme) && (cfg.show_envelope !== false && cfg.showEnvelope !== false) && (isPremium || cfg.showEnvelope === true || cfg.show_envelope === true)) && !envelopeOpened ? (
                conciergeVideoAllowed && (cfg.envelope_video_url || cfg.envelopeVideoUrl) ? (
                    <VideoEnvelopeIntro key="envelope-screen" cfg={cfg} onOpen={() => setEnvelopeOpened(true)} />
                ) :
                <EnvelopeIntro
                    key="envelope-screen"
                    event={event}
                    guest={guest}
                    cfg={cfg}
                    onOpen={() => setEnvelopeOpened(true)}
                    accentColor={_accentColor}
                    primaryColor={userCfg.primary_color || userCfg.primaryColor || _buttonColor}
                    cardBgColor={cardBg}
                    sectionBgColor={sectionBg}
                    sectionBgAltColor={sectionBgAlt}
                    textPrimaryColor={textPrimary}
                    textSecondaryColor={textSecondary}
                />
            ) : (
                <motion.div
                    key="invitation-page-body"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full"
                >
                    {/* Floating Device Viewport & Template Selector Bar (Admin / Preview Mode) */}
                    {isAdminMode && (
                        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[60] bg-white/95 backdrop-blur-md px-2.5 sm:px-3 py-1.5 rounded-2xl shadow-2xl border border-stone-200/90 flex items-center gap-1.5 sm:gap-2 animate-in fade-in slide-in-from-top duration-300 max-w-[96vw]">
                            {/* Botón Volver al Dashboard */}
                            <button
                                type="button"
                                onClick={() => {
                                    if (event?.id) {
                                        navigate(`/dashboard/events/${event.id}`);
                                    } else if (user) {
                                        navigate('/dashboard/events');
                                    } else {
                                        navigate('/');
                                    }
                                }}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-stone-800 bg-stone-100/80 hover:bg-stone-200/90 border border-stone-200/60 transition-all shrink-0 active:scale-95 shadow-2xs"
                                title="Volver al panel del evento"
                            >
                                <ArrowLeft className="h-4 w-4 text-stone-700 shrink-0" />
                                <span className="text-xs font-bold hidden sm:inline">Volver al Panel</span>
                                <span className="text-xs font-bold sm:hidden">Panel</span>
                            </button>

                            <div className="h-4 w-[1px] bg-stone-200 shrink-0" />

                            {/* Device Viewport Selector (Desktop only) */}
                            <div className="hidden md:flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => setDeviceView('mobile')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                        deviceView === 'mobile'
                                            ? 'bg-[#1B2E1D] text-white shadow-md'
                                            : 'text-stone-500 hover:text-stone-800 hover:bg-stone-100'
                                    }`}
                                >
                                    <Smartphone className="h-3.5 w-3.5" />
                                    <span>Móvil</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDeviceView('desktop')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                        deviceView === 'desktop'
                                            ? 'bg-[#1B2E1D] text-white shadow-md'
                                            : 'text-stone-500 hover:text-stone-800 hover:bg-stone-100'
                                    }`}
                                >
                                    <Monitor className="h-3.5 w-3.5" />
                                    <span>Desktop</span>
                                </button>
                            </div>

                            <div className="hidden md:block h-4 w-[1px] bg-stone-200 shrink-0" />

                            {/* Selector de Plantilla */}
                            <div className="flex items-center gap-1 sm:gap-1.5 pl-0.5 min-w-0">
                                <Palette className="h-3.5 w-3.5 text-[#DF3B94] shrink-0" />
                                <select
                                    value={cfg.theme || 'classic'}
                                    onChange={(e) => {
                                        if (e.target.value === '__show_all__') {
                                            setShowAllThemes(true);
                                            return;
                                        }
                                        if (e.target.value === '__show_category__') {
                                            setShowAllThemes(false);
                                            return;
                                        }
                                        handleUpdateFeature('theme', e.target.value);
                                    }}
                                    className="bg-transparent text-xs font-bold text-[#1B2E1D] outline-none cursor-pointer hover:text-[#DF3B94] border-none py-1 pr-1 max-w-[105px] xs:max-w-[150px] sm:max-w-[190px] truncate"
                                    title={`Plantillas para ${categoryLabel}`}
                                >
                                    <optgroup label={`Plantillas para ${categoryLabel} (${categoryTemplates.length})`}>
                                        {categoryTemplates.map(tpl => (
                                            <option key={tpl.id} value={tpl.id}>
                                                {tpl.icon} {tpl.name}
                                            </option>
                                        ))}
                                    </optgroup>
                                    {!showAllThemes && otherTemplates.length > 0 && (
                                        <option value="__show_all__">
                                            🌐 Ver todas (+{otherTemplates.length})...
                                        </option>
                                    )}
                                    {showAllThemes && otherTemplates.length > 0 && (
                                        <>
                                            <optgroup label={`Otras Categorías (${otherTemplates.length})`}>
                                                {otherTemplates.map(tpl => (
                                                    <option key={tpl.id} value={tpl.id}>
                                                        {tpl.icon} {tpl.name} ({tpl.categoryLabel})
                                                    </option>
                                                ))}
                                            </optgroup>
                                            <option value="__show_category__">
                                                Mostrar solo {categoryLabel}
                                            </option>
                                        </>
                                    )}
                                </select>
                            </div>

                            <div className="h-4 w-[1px] bg-stone-200 shrink-0" />

                            {/* Botón Selector de Paletas de Color */}
                            <button 
                                type="button"
                                onClick={() => setIsColorPickerOpen(true)}
                                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#1B2E1D] hover:bg-stone-100 transition-all shrink-0 active:scale-95"
                                title="Paletas de Color"
                            >
                                <span className="text-sm shrink-0 leading-none">🎨</span>
                                <span className="text-[11px] sm:text-xs">Colores</span>
                            </button>

                            <div className="h-4 w-[1px] bg-stone-200 shrink-0" />

                            {/* Botón Editor de Secciones / Configuración */}
                            <button 
                                type="button"
                                onClick={() => setIsAdminOpen(true)} 
                                className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#1B2E1D] hover:bg-stone-100 transition-all shrink-0 active:scale-95"
                                title="Configuración y Secciones"
                            >
                                <Settings className="h-4 w-4 text-[#1B2E1D] spin-slow shrink-0" />
                                <span className="hidden sm:inline">Secciones</span>
                            </button>
                        </div>
                    )}

                    {/* MODULAR LAYOUT RENDERER */}
                    <div className={isAdminMode && deviceView === 'mobile' ? "w-full md:max-w-[430px] md:mx-auto md:my-16 md:rounded-[3rem] md:shadow-2xl md:border-[12px] md:border-stone-900 overflow-hidden relative bg-[var(--section-bg)] transition-all md:ring-1 md:ring-stone-900/10" : "w-full transition-all"}>
                        <div className={`invitation-content ${isAdminMode && deviceView === 'mobile' ? 'is-mobile-preview' : ''}`}>
                            {sectionQueue.filter(s => s.id !== 'footer').map((section) => {
                                const renderer = SECTION_COMPONENTS[section.id];
                                const content = renderer ? renderer() : null;
                                if (!content) return null;

                                const sectionDef = SECTION_REGISTRY.find(s => s.id === section.id);
                                const sectionLabel = sectionDef?.label || 'Sección';

                                return (
                                    <ScrollReveal
                                        key={section.id}
                                        yOffset={section.id === 'hero' ? 0 : 80}
                                        delay={section.id === 'hero' ? 0.05 : 0}
                                        className="relative group/section"
                                    >
                                        {isAdminMode && (
                                            <div className={`absolute ${section.id === 'hero' ? 'top-16 left-4 sm:top-6 sm:left-6' : 'top-4 right-4 sm:top-6 sm:right-6'} z-30 pointer-events-auto`}>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setEditingSection(section.id);
                                                    }}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-stone-50 text-stone-700 hover:text-stone-900 rounded-lg border border-stone-200 hover:border-stone-300 shadow-sm hover:shadow transition-all text-xs font-medium normal-case tracking-normal cursor-pointer"
                                                    title={`Editar ${sectionLabel}`}
                                                >
                                                    <Edit2 className="h-3.5 w-3.5 text-stone-400" />
                                                    <span>Editar</span>
                                                </button>
                                            </div>
                                        )}
                                        {content}
                                    </ScrollReveal>
                                );
                            })}
                            {/* Si la mesa interactiva está visible pero el layout del evento no incluía el slot 'gifts', mostrarla antes del footer */}
                            {publicRegistry?.registry?.is_visible && !sectionQueue.some(s => s.id === 'gifts') && (
                                <PublicGiftRegistrySection
                                    data={publicRegistry}
                                    defaultGuestName={guest?.name}
                                    guestToken={guestToken}
                                    isPreviewMode={isRegistryPreviewMode}
                                    sectionStyle={invertedPanelStyle}
                                    onRefresh={refreshPublicRegistry}
                                />
                            )}
                            {/* El footer SIEMPRE y sin excepción va al final absoluto de la página */}
                            {renderFooter()}
                        </div>
                    </div>

                    {/* Admin Controls */}
                    {isAdminMode && (
                        <>
                            {isAdminOpen && (
                                <div className="fixed inset-0 z-[70] flex justify-end">
                                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsAdminOpen(false)} />
                                    <div className="relative w-full max-w-sm bg-white h-full shadow-2xl p-6 sm:p-8 flex flex-col overflow-y-auto animate-in slide-in-from-right duration-300">
                                        <div className="flex items-center justify-between mb-6">
                                            <div className="flex items-center gap-3">
                                                <div className="p-3 bg-[#1B2E1D] rounded-xl text-white"><Activity className="h-5 w-5" /></div>
                                                <div><h3 className="text-lg font-serif text-[#1B2E1D]">Configuración</h3><p className="text-[10px] text-stone-500 uppercase tracking-widest font-bold">Admin Panel</p></div>
                                            </div>
                                            <button onClick={() => setIsAdminOpen(false)} className="p-3 hover:bg-stone-100 rounded-full transition-colors"><X className="h-6 w-6 text-stone-400" /></button>
                                        </div>

                                        {/* Botón Volver al Dashboard */}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsAdminOpen(false);
                                                if (event?.id) {
                                                    navigate(`/dashboard/events/${event.id}`);
                                                } else if (user) {
                                                    navigate('/dashboard/events');
                                                } else {
                                                    navigate('/');
                                                }
                                            }}
                                            className="w-full mb-6 flex items-center justify-center gap-2 py-3 px-4 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold rounded-2xl text-xs transition-colors shadow-sm"
                                        >
                                            <ArrowLeft className="h-4 w-4" />
                                            <span>Volver al Panel del Evento</span>
                                        </button>

                                        {/* Cambiador de Plantilla Card */}
                                        <div className="p-4 bg-gradient-to-r from-emerald-50/80 via-stone-50 to-white rounded-2xl border border-emerald-200/80 mb-4 flex flex-col gap-3 shadow-sm">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="p-2.5 bg-[#1B2E1D] text-white rounded-xl shadow-sm">
                                                        <Palette className="h-4 w-4" />
                                                    </div>
                                                    <div>
                                                        <h4 className="text-xs font-bold text-[#1B2E1D]">Estilo de Plantilla</h4>
                                                        <p className="text-[10px] text-stone-400">Cambia el diseño en vivo</p>
                                                    </div>
                                                </div>
                                            </div>
                                            <select
                                                value={cfg.theme || 'classic'}
                                                onChange={(e) => {
                                                    if (e.target.value === '__show_all__') {
                                                        setShowAllThemes(true);
                                                        return;
                                                    }
                                                    if (e.target.value === '__show_category__') {
                                                        setShowAllThemes(false);
                                                        return;
                                                    }
                                                    handleUpdateFeature('theme', e.target.value);
                                                }}
                                                className="w-full bg-white px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs font-bold text-[#1B2E1D] outline-none cursor-pointer focus:border-[#DF3B94]"
                                            >
                                                <optgroup label={`Plantillas para ${categoryLabel} (${categoryTemplates.length})`}>
                                                    {categoryTemplates.map(tpl => (
                                                        <option key={tpl.id} value={tpl.id}>
                                                            {tpl.icon} {tpl.name}
                                                        </option>
                                                    ))}
                                                </optgroup>
                                                {!showAllThemes && otherTemplates.length > 0 && (
                                                    <option value="__show_all__">
                                                        🌐 Ver todas las plantillas (+{otherTemplates.length})...
                                                    </option>
                                                )}
                                                {showAllThemes && otherTemplates.length > 0 && (
                                                    <>
                                                        <optgroup label={`Otras Categorías (${otherTemplates.length})`}>
                                                            {otherTemplates.map(tpl => (
                                                                <option key={tpl.id} value={tpl.id}>
                                                                    {tpl.icon} {tpl.name} ({tpl.categoryLabel})
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                        <option value="__show_category__">
                                                            Mostrar solo {categoryLabel}
                                                        </option>
                                                    </>
                                                )}
                                            </select>
                                        </div>

                                        {/* Sobre Digital Toggle Switch Card */}
                                        <div className="p-4 bg-gradient-to-r from-pink-50/70 via-purple-50/40 to-white rounded-2xl border border-pink-200/80 mb-6 flex items-center justify-between shadow-sm">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2.5 bg-[#DF3B94] text-white rounded-xl shadow-md shadow-pink-500/20">
                                                    <Mail className="h-4 w-4" />
                                                </div>
                                                <div>
                                                    <h4 className="text-xs font-bold text-[#1B2E1D]">Sobre Digital</h4>
                                                    <p className="text-[10px] text-stone-400">Pantalla con botón "Abrir Invitación"</p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    const isCurrentlyActive = (cfg.show_envelope !== false && cfg.showEnvelope !== false);
                                                    handleUpdateFeature('showEnvelope', !isCurrentlyActive);
                                                }}
                                                className={`p-2 px-3 rounded-xl transition-all flex items-center gap-1.5 font-bold text-xs ${
                                                    (cfg.show_envelope !== false && cfg.showEnvelope !== false)
                                                        ? 'bg-emerald-500 text-white shadow-sm'
                                                        : 'bg-stone-200 text-stone-600'
                                                }`}
                                                title={(cfg.show_envelope !== false && cfg.showEnvelope !== false) ? "Ocultar Sobre Digital" : "Mostrar Sobre Digital"}
                                            >
                                                {(cfg.show_envelope !== false && cfg.showEnvelope !== false) ? (
                                                    <>
                                                        <Eye className="h-3.5 w-3.5" />
                                                        <span className="text-[10px]">Activo</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <EyeOff className="h-3.5 w-3.5" />
                                                        <span className="text-[10px]">Oculto</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>

                                        <div className="space-y-4">
                                            <h4 className="text-[10px] uppercase font-black tracking-[0.2em] text-stone-400 mb-4">Secciones del Layout</h4>

                                            {/* Mensaje de Bienvenida (Fijo inmediatamente después de portada) */}
                                            {(() => {
                                                const guestWelcomeDef = SECTION_REGISTRY.find(s => s.id === 'guest_welcome');
                                                if (!guestWelcomeDef) return null;
                                                const isActive = cfg.show_guest_welcome !== false && cfg.showGuestWelcome !== false;
                                                return (
                                                    <div 
                                                        key="guest_welcome" 
                                                        onClick={() => scrollToSection('guest_welcome')}
                                                        className="group flex items-center justify-between p-4 bg-amber-50/40 rounded-xl border border-amber-200/70 hover:bg-amber-50/80 hover:border-amber-300 transition-all cursor-pointer shadow-sm"
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-sm font-bold text-[#1B2E1D]">{guestWelcomeDef.label}</span>
                                                            <span className="text-[9px] uppercase font-bold tracking-wider text-amber-700 bg-amber-100/90 px-2 py-0.5 rounded-md border border-amber-300/40">Fijo</span>
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            <button 
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setEditingSection('guest_welcome');
                                                                }}
                                                                className="p-2 rounded-lg transition-colors text-stone-400 hover:bg-white hover:text-[#1B2E1D]"
                                                                title={`Editar ${guestWelcomeDef.label}`}
                                                            >
                                                                <Edit2 className="h-4 w-4" />
                                                            </button>
                                                            <button 
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleUpdateFeature('showGuestWelcome', !isActive);
                                                                }}
                                                                className={`ml-1 p-2 rounded-lg transition-colors ${isActive ? 'text-emerald-500 bg-emerald-50' : 'text-stone-400 bg-stone-100'}`}
                                                                title={isActive ? "Ocultar Sección" : "Mostrar Sección"}
                                                            >
                                                                {isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })()}

                                            {/* Demás secciones reordenables */}
                                            {buildFullPlanQueue(planTier, effectiveEventCategory, cfg.theme).filter(sec => !sec.fixed).sort((a, b) => {
                                                const indexA = savedOrder.indexOf(a.id);
                                                const indexB = savedOrder.indexOf(b.id);
                                                if (indexA === -1 && indexB === -1) return 0;
                                                if (indexA === -1) return 1;
                                                if (indexB === -1) return -1;
                                                return indexA - indexB;
                                            }).map((sec, idx, arr) => {
                                                const isActive = sec.configKey ? cfg[sec.configKey] !== false : true;
                                                return (
                                                    <div 
                                                        key={sec.id} 
                                                        onClick={() => scrollToSection(sec.id)}
                                                        className="group flex items-center justify-between p-4 bg-white rounded-xl border border-stone-200 hover:bg-stone-50 hover:border-stone-300 transition-all cursor-pointer shadow-sm"
                                                    >
                                                        <span className="text-sm font-bold text-[#1B2E1D]">{sec.label}</span>
                                                        {!sec.fixed && (
                                                            <div className="flex items-center gap-1">
                                                                <button 
                                                                    onClick={async (e) => {
                                                                        e.stopPropagation();
                                                                        if (idx === 0) return;
                                                                        const reorderableIds = arr.map((item) => item.id);
                                                                        [reorderableIds[idx - 1], reorderableIds[idx]] = [reorderableIds[idx], reorderableIds[idx - 1]];
                                                                        const newOrder: SectionId[] = ['hero', 'guest_welcome', ...reorderableIds, 'footer'];
                                                                        await handleUpdateFeature('sectionOrder', newOrder);
                                                                    }}
                                                                    disabled={idx === 0}
                                                                    className={`p-1.5 rounded-lg transition-colors ${idx === 0 ? 'text-stone-200 cursor-not-allowed' : 'text-stone-400 hover:bg-stone-200 hover:text-stone-700'}`}
                                                                    title="Mover Arriba"
                                                                >
                                                                    <ChevronUp className="h-4 w-4" />
                                                                </button>
                                                                <button 
                                                                    onClick={async (e) => {
                                                                        e.stopPropagation();
                                                                        if (idx === arr.length - 1) return;
                                                                        const reorderableIds = arr.map((item) => item.id);
                                                                        [reorderableIds[idx + 1], reorderableIds[idx]] = [reorderableIds[idx], reorderableIds[idx + 1]];
                                                                        const newOrder: SectionId[] = ['hero', 'guest_welcome', ...reorderableIds, 'footer'];
                                                                        await handleUpdateFeature('sectionOrder', newOrder);
                                                                    }}
                                                                    disabled={idx === arr.length - 1}
                                                                    className={`p-1.5 rounded-lg transition-colors ${idx === arr.length - 1 ? 'text-stone-200 cursor-not-allowed' : 'text-stone-400 hover:bg-stone-200 hover:text-stone-700'}`}
                                                                    title="Mover Abajo"
                                                                >
                                                                    <ChevronDown className="h-4 w-4" />
                                                                </button>
                                                                <button 
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setEditingSection(sec.id);
                                                                    }}
                                                                    className="ml-1 p-2 rounded-lg transition-colors text-stone-400 hover:bg-stone-100 hover:text-[#1B2E1D]"
                                                                    title={`Editar ${sec.label}`}
                                                                >
                                                                    <Edit2 className="h-4 w-4" />
                                                                </button>
                                                                <button 
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        if (sec.configKey) handleUpdateFeature(sec.configKey, !isActive);
                                                                    }}
                                                                    className={`ml-1 p-2 rounded-lg transition-colors ${isActive ? 'text-emerald-500 bg-emerald-50' : 'text-stone-400 bg-stone-100'}`}
                                                                    title={isActive ? "Ocultar Sección" : "Mostrar Sección"}
                                                                >
                                                                    {isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}

                    {/* Inline Section Editor Modal (Elevated to root level z-100) */}
                    {isAdminMode && editingSection && event && (
                        <InlineSectionEditor 
                            sectionId={editingSection}
                            event={event}
                            onClose={handleCloseSectionEditor}
                            onUpdateThemeConfig={handleUpdateFeature}
                            onUpdateEventColumn={handleUpdateEventColumn}
                        />
                    )}

                    {/* Color Palette Picker Modal / Sheet */}
                    {isAdminMode && isColorPickerOpen && event && (
                        <ColorPalettePicker
                            isOpen={isColorPickerOpen}
                            onClose={() => setIsColorPickerOpen(false)}
                            activePaletteId={cfg.color_palette_id}
                            currentThemeConfig={cfg}
                            eventType={event.event_type || effectiveEventCategory || 'boda'}
                            onSelectPalette={handleApplyPalette}
                            onResetOriginal={handleResetColorPalette}
                            onGoToDetailDesign={() => {
                                if (event.id && !event.id.toString().startsWith('demo-')) {
                                    navigate(`/dashboard/design/${event.id}?section=palette`);
                                } else {
                                    setIsAdminOpen(true);
                                }
                            }}
                        />
                    )}

                    {/* Plus Ones Modal */}
                    {showPlusOnesModal && typeof document !== 'undefined' && createPortal(
                        <div 
                            className={`theme-${themeName} fixed inset-0 z-[9999] flex items-center justify-center p-6 animate-in fade-in duration-300`}
                            style={{ ...globalStyles, position: 'fixed', inset: 0, zIndex: 9999 }}
                        >
                            <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setShowPlusOnesModal(false)} />
                            <div 
                                className="relative w-full max-w-sm rounded-[2.5rem] p-8 md:p-10 shadow-2xl animate-in zoom-in duration-500 border border-[var(--card-border,#e5e7eb)]"
                                style={{ backgroundColor: cardBg || '#ffffff' }}
                            >
                                <div className="text-center mb-6">
                                    <UsersIcon className="h-10 w-10 mx-auto mb-3 text-[#BD7474]" />
                                    <h3 className="text-2xl font-serif text-[var(--text-primary,#111827)]">Acompañantes</h3>
                                    {guest && guest.max_plus_ones > 0 && (
                                        <p className="text-xs text-[var(--text-secondary,#6b7280)] mt-1">
                                            Máximo {guest.max_plus_ones} acompañante{guest.max_plus_ones > 1 ? 's' : ''} adicional{guest.max_plus_ones > 1 ? 'es' : ''} (Total: {guest.max_plus_ones + 1} pases)
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-4">
                                    {/* Contador Adultos */}
                                    <div 
                                        className="flex items-center justify-between p-4 md:p-5 rounded-2xl border border-[var(--border-color,#e5e7eb)]"
                                        style={{ backgroundColor: sectionBgAlt || '#f9fafb' }}
                                    >
                                        <div>
                                            <p className="text-xs uppercase font-bold tracking-widest text-[var(--text-secondary,#6b7280)]">Adultos</p>
                                            <p className="text-[10px] text-slate-400">Papás / Acompañantes</p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <button 
                                                type="button"
                                                onClick={() => setAdultsCount(Math.max(0, adultsCount - 1))} 
                                                className="h-10 w-10 rounded-xl border border-[var(--border-color,#e5e7eb)] text-lg font-bold flex items-center justify-center hover:bg-slate-100 transition-colors cursor-pointer text-[var(--text-primary,#111827)]"
                                                style={{ backgroundColor: sectionBg || '#ffffff' }}
                                            >-</button>
                                            <span className="text-xl font-bold w-6 text-center text-[var(--text-primary,#111827)]">{adultsCount}</span>
                                            <button 
                                                type="button"
                                                onClick={() => {
                                                    if (guest && guest.max_plus_ones > 0 && (adultsCount + kidsCount) >= guest.max_plus_ones) return;
                                                    setAdultsCount(adultsCount + 1);
                                                }} 
                                                disabled={Boolean(guest && guest.max_plus_ones > 0 && (adultsCount + kidsCount) >= guest.max_plus_ones)}
                                                className="h-10 w-10 rounded-xl border border-[var(--border-color,#e5e7eb)] text-lg font-bold flex items-center justify-center hover:bg-slate-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-[var(--text-primary,#111827)]"
                                                style={{ backgroundColor: sectionBg || '#ffffff' }}
                                            >+</button>
                                        </div>
                                    </div>

                                    {/* Contador Niños */}
                                    <div 
                                        className="flex items-center justify-between p-4 md:p-5 rounded-2xl border border-[var(--border-color,#e5e7eb)]"
                                        style={{ backgroundColor: sectionBgAlt || '#f9fafb' }}
                                    >
                                        <div>
                                            <p className="text-xs uppercase font-bold tracking-widest text-[var(--text-secondary,#6b7280)]">Niños</p>
                                            <p className="text-[10px] text-slate-400">Hermanitos / Menores</p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <button 
                                                type="button"
                                                onClick={() => setKidsCount(Math.max(0, kidsCount - 1))} 
                                                className="h-10 w-10 rounded-xl border border-[var(--border-color,#e5e7eb)] text-lg font-bold flex items-center justify-center hover:bg-slate-100 transition-colors cursor-pointer text-[var(--text-primary,#111827)]"
                                                style={{ backgroundColor: sectionBg || '#ffffff' }}
                                            >-</button>
                                            <span className="text-xl font-bold w-6 text-center text-[var(--text-primary,#111827)]">{kidsCount}</span>
                                            <button 
                                                type="button"
                                                onClick={() => {
                                                    if (guest && guest.max_plus_ones > 0 && (adultsCount + kidsCount) >= guest.max_plus_ones) return;
                                                    setKidsCount(kidsCount + 1);
                                                }} 
                                                disabled={Boolean(guest && guest.max_plus_ones > 0 && (adultsCount + kidsCount) >= guest.max_plus_ones)}
                                                className="h-10 w-10 rounded-xl border border-[var(--border-color,#e5e7eb)] text-lg font-bold flex items-center justify-center hover:bg-slate-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-[var(--text-primary,#111827)]"
                                                style={{ backgroundColor: sectionBg || '#ffffff' }}
                                            >+</button>
                                        </div>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => setShowPlusOnesModal(false)} 
                                    className="w-full mt-6 py-4 rounded-2xl text-xs uppercase font-black tracking-widest shadow-lg hover:opacity-95 transition-opacity cursor-pointer text-[var(--button-contrast,#ffffff)]"
                                    style={{ background: buttonColor, color: buttonContrast }}
                                >
                                    Confirmar
                                </button>
                            </div>
                        </div>,
                        document.body
                    )}
                </motion.div>
            )}
            </AnimatePresence>

            {/* Reproductor de música de fondo (para temas generales, evitando doble reproducción en dulce-espera que tiene su propio audio nativo) */}
            {cfg.theme !== 'dulce-espera' && (
                <InvitationMusicPlayer
                    musicUrl={
                        // Gating: disponible en Pro, Premium y Concierge (o modo demo / admin)
                        (planTier !== 'clasico' || isDemo || isAdminMode)
                            ? (userCfg.music_url ?? userCfg.musicUrl)
                            : null
                    }
                    accentColor={_buttonColor || '#1B2E1D'}
                />
            )}
        </div>
        </TemplateTextsProvider>
    );
}
