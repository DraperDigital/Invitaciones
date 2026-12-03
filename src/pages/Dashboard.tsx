import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Calendar, MapPin, Loader2, Clock, Trash2, X, AlertTriangle, Palette } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Event } from '../types/database.types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { MOCK_EVENTS } from '../lib/mockData';
import { getPlatformContext } from '../utils/context';
import { getEventPlanBadge } from '../utils/planBadges';
import { DEFAULT_EVENT_COVER, formatEventTypeLabel, getEventCardCover } from '../utils/eventCover';
import { claimPendingDraftForUser, hasPendingDraft } from '../lib/pendingDraft';
import { DEMO_RESET_EVENT, getDemoState } from '../lib/demoAccount';

export default function Dashboard() {
    const { user, isDemoMode } = useAuth();
    const toast = useToast();
    const { isCorporate } = getPlatformContext();
    const [events, setEvents] = useState<Event[]>([]);
    const [loading, setLoading] = useState(true);

    // Delete Modal State
    const [deleteModal, setDeleteModal] = useState<{ eventId: string; eventTitle: string } | null>(null);
    const [deleteError, setDeleteError] = useState('');
    const [deleteLoading, setDeleteLoading] = useState(false);

    const openDeleteModal = (eventId: string, eventTitle: string) => {
        setDeleteModal({ eventId, eventTitle });
        setDeleteError('');
    };

    const closeDeleteModal = () => {
        setDeleteModal(null);
        setDeleteError('');
    };

    const handleDelete = async () => {
        if (!deleteModal || !user?.id) return;
        if (isDemoMode) {
            toast.info('En modo demo el evento base no se borra. Usa "Reiniciar demo" arriba para volver al estado inicial.');
            closeDeleteModal();
            return;
        }
        setDeleteLoading(true);
        setDeleteError('');

        try {
            await supabase.from('rsvps').delete().eq('event_id', deleteModal.eventId);
            await supabase.from('guests').delete().eq('event_id', deleteModal.eventId);
            await supabase.from('event_tables').delete().eq('event_id', deleteModal.eventId);

            const { error } = await supabase
                .from('events')
                .delete()
                .eq('id', deleteModal.eventId)
                .eq('user_id', user.id);
            
            if (error) {
                setDeleteError('Error en la base de datos: ' + error.message);
            } else {
                setEvents(prev => prev.filter(e => e.id !== deleteModal.eventId));
                toast.success('Invitación eliminada correctamente');
                closeDeleteModal();
            }
        } catch (err: any) {
            setDeleteError('Error inesperado: ' + err.message);
        } finally {
            setDeleteLoading(false);
        }
    };

    useEffect(() => {
        if (isDemoMode) {
            const loadDemoEvents = () => {
                setEvents([getDemoState().event]);
                setLoading(false);
            };
            loadDemoEvents();
            window.addEventListener(DEMO_RESET_EVENT, loadDemoEvents);
            return () => window.removeEventListener(DEMO_RESET_EVENT, loadDemoEvents);
        }

        if (!user) return;

        const fetchEvents = async () => {
            if (!import.meta.env.VITE_SUPABASE_URL) {
                setEvents(MOCK_EVENTS);
                setLoading(false);
                return;
            }

            if (hasPendingDraft()) {
                try {
                    const claimed = await claimPendingDraftForUser(user.id);
                    if (claimed) {
                        toast.success('¡Guardamos el borrador que estabas diseñando!');
                    }
                } catch (claimErr: any) {
                    console.warn('[Dashboard] could not claim pending draft:', claimErr);
                }
            }

            const { data, error } = await supabase
                .from('events')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Error fetching events:', error);
            } else {
                setEvents(data || []);
            }
            setLoading(false);
        };

        fetchEvents();
    }, [user, isDemoMode]);

    if (loading) {
        return (
            <div className="flex h-64 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
            </div>
        );
    }

    return (
        <div className="space-y-10 font-sans text-[#222B38]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-1">
                    <h1 className="text-3xl md:text-4xl font-display font-extrabold text-[#222B38]">
                        {isCorporate ? 'Eventos Corporativos' : 'Mis Invitaciones'}
                    </h1>
                    <p className="text-sm text-slate-500 font-normal">
                        {isCorporate ? 'Administra tus cumbres y eventos B2B.' : 'Administra y edita todos tus eventos desde un solo lugar.'}
                    </p>
                </div>
                <Link 
                    to="/dashboard/new"
                    className={`min-h-[44px] px-6 py-3.5 ${
                        isCorporate ? 'bg-[#2563EB] hover:bg-[#1D4ED8]' : 'bg-[#DF3B94] hover:bg-[#C52A7C]'
                    } text-white rounded-2xl text-xs uppercase font-bold tracking-wider transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2 no-underline`}
                >
                    <Plus className="h-4 w-4" />
                    <span>{isCorporate ? 'Crear Evento B2B' : 'Crear Nuevo Evento'}</span>
                </Link>
            </div>

            {events.length === 0 ? (
                <div className="bg-white border border-slate-100 rounded-3xl p-10 md:p-16 text-center shadow-sm space-y-6">
                    <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
                        <Calendar className="h-8 w-8 text-slate-400" />
                    </div>
                    <h3 className="text-2xl font-display font-extrabold text-[#222B38]">No tienes eventos aún</h3>
                    <p className="text-slate-500 font-normal text-sm max-w-sm mx-auto">
                        Comienza creando tu primer evento digital para gestionar invitaciones y asistencias.
                    </p>
                    <div>
                        <Link 
                            to="/dashboard/new"
                            className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs uppercase font-bold tracking-wider transition-all no-underline"
                        >
                            <Plus className="inline h-4 w-4 mr-2" /> Crear Evento
                        </Link>
                    </div>
                </div>
            ) : (
                <div id="events-grid" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {events.map((event) => {
                        const plan = getEventPlanBadge(event.theme_config);
                        return (
                            <div key={event.id} className="group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-100 justify-between">
                                <div className="h-44 w-full bg-slate-100 relative overflow-hidden">
                                    <img
                                        src={getEventCardCover(event.theme_config)}
                                        onError={(e) => {
                                            const img = e.currentTarget;
                                            if (!img.src.endsWith(DEFAULT_EVENT_COVER)) {
                                                img.src = DEFAULT_EVENT_COVER;
                                            }
                                        }}
                                        alt={event.title}
                                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                                    />
                                    <div className="absolute top-4 left-4">
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider backdrop-blur-md shadow-sm flex items-center gap-1.5 ${plan.classes}`}>
                                            <span>{plan.icon}</span>
                                            <span>{plan.label}</span>
                                        </span>
                                    </div>
                                    <div className="absolute top-4 right-4 flex items-center gap-2">
                                        <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-mono font-bold tracking-wider uppercase backdrop-blur-md border ${
                                            event.is_published ? 'bg-emerald-50/90 text-emerald-700 border-emerald-200' : 'bg-slate-100/90 text-slate-600 border-slate-200'
                                        }`}>
                                            {event.is_published ? 'Publicado' : 'Borrador'}
                                        </span>
                                    </div>
                                </div>

                            <div className="flex-1 p-6 space-y-4">
                                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${
                                    isCorporate ? 'text-[#2563EB]' : 'text-[#DF3B94]'
                                }`}>
                                    {formatEventTypeLabel(event.event_type)}
                                </span>
                                <h3 className="text-xl font-display font-extrabold text-[#222B38] leading-tight">
                                    <Link to={`/dashboard/events/${event.id}`} className="hover:underline">
                                        {event.title}
                                    </Link>
                                </h3>

                                <div className="space-y-2 text-xs text-slate-500 pt-2 border-t border-slate-100">
                                    <div className="flex items-center gap-2">
                                        <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                                        <span>{format(new Date(event.date_time), 'PPP', { locale: es })}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                                        <span>{format(new Date(event.date_time), 'p', { locale: es })} hrs</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                                        <span className="truncate">{event.venue_name || 'Ubicación pendiente'}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                                <Link 
                                    to={`/dashboard/events/${event.id}`} 
                                    className="flex-1 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-center text-xs font-bold uppercase tracking-wider hover:bg-slate-100 transition-all"
                                >
                                    Gestionar
                                </Link>
                                <Link 
                                    to={isDemoMode ? `/i/${event.slug}?t=token-preview` : `/i/${event.slug || event.id}?edit=1`} 
                                    className="py-2.5 px-3 bg-[#DF3B94]/10 border border-[#DF3B94]/20 text-[#DF3B94] rounded-xl text-center text-xs font-bold uppercase tracking-wider hover:bg-[#DF3B94] hover:text-white transition-all flex items-center gap-1.5"
                                    title={isDemoMode ? 'Ver invitación interactiva' : 'Personalizar y editar diseño en vivo'}
                                >
                                    <Palette className="h-4 w-4" />
                                    <span>{isDemoMode ? 'Ver previa' : 'Editar'}</span>
                                </Link>
                                <button
                                    onClick={() => openDeleteModal(event.id, event.title)}
                                    className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                                    title="Eliminar evento"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    );
                })}
                </div>
            )}

            {/* Delete Modal */}
            {deleteModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 space-y-6">
                        <div className="flex justify-between items-start">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center">
                                    <AlertTriangle className="h-5 w-5" />
                                </div>
                                <h3 className="text-xl font-display font-extrabold text-[#222B38]">Confirmar Eliminación</h3>
                            </div>
                            <button onClick={closeDeleteModal} className="p-1 text-slate-400 hover:text-slate-900">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <p className="text-sm text-slate-600 leading-relaxed">
                            Esta acción eliminará permanentemente la invitación <strong className="text-[#222B38]">"{deleteModal.eventTitle}"</strong>, sus pases, itinerarios y datos de confirmación RSVP.
                        </p>

                        {deleteError && (
                            <p className="text-xs text-rose-600 font-bold bg-rose-50 p-3 rounded-xl border border-rose-100">{deleteError}</p>
                        )}

                        <div className="flex gap-3 pt-2">
                            <button
                                onClick={closeDeleteModal}
                                className="flex-1 py-3.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleDelete}
                                disabled={deleteLoading}
                                className="flex-1 py-3.5 bg-rose-600 text-white hover:bg-rose-700 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 shadow-md"
                            >
                                {deleteLoading ? 'Eliminando...' : 'Sí, Eliminar'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
