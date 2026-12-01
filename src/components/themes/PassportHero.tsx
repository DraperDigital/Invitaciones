import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Plane, Edit2 } from 'lucide-react';
import { getHeroImageStyle } from '../../lib/heroImagePosition';
import { T } from '../../lib/templateTexts';

interface Props {
    event: any;
    cfg: any;
    countdown: any;
    labels: any;
    heroImageUrl: string | null;
    scrollToSection: (id: string) => void;
    onEditHero?: () => void;
}

export default function PassportHero({ event, cfg, countdown, heroImageUrl, scrollToSection, onEditHero }: Props) {
    const primaryColor = cfg.primaryColor || cfg.primary_color || '#006B7D'; // Deep ocean blue
    const eventDate = new Date(event.date_time);

    return (
        <div className="relative min-h-screen bg-[#F0F4F8] flex items-center justify-center p-3 sm:p-6 overflow-hidden">
            {/* Background Map Texture */}
            <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(#006B7D 1px, transparent 1px)', backgroundSize: '20px 20px' }} />

            <div className="relative z-10 w-full max-w-sm sm:max-w-xl md:max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row border border-[#006B7D]/10 theme-passport-card">
                {/* Boarding Pass Left - Image */}
                <div 
                    onClick={onEditHero}
                    className={`w-full md:w-2/5 h-44 sm:h-64 md:h-auto min-h-[160px] relative theme-passport-image group/pass ${
                        onEditHero ? 'cursor-pointer' : ''
                    }`}
                    title={onEditHero ? "Haz clic para cambiar foto de portada" : undefined}
                >
                    {heroImageUrl ? (
                        <img src={heroImageUrl} alt="" className="absolute inset-0 w-full h-full object-cover group-hover/pass:scale-105 transition-transform duration-500" style={getHeroImageStyle(cfg)} />
                    ) : (
                        <div className="absolute inset-0 bg-[#E1E8ED]" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end p-4 sm:p-6">
                        <h2 className="text-white text-xl sm:text-2xl md:text-3xl font-serif leading-tight break-normal">
                            {event.title}
                        </h2>
                    </div>
                    {onEditHero && (
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/pass:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1.5 z-20">
                            <Edit2 className="h-4 w-4" />
                            <span>Cambiar Foto</span>
                        </div>
                    )}
                </div>

                {/* Boarding Pass Right - Info */}
                <div className="w-full md:w-3/5 p-5 sm:p-8 md:p-12 relative bg-[url('https://www.transparenttextures.com/patterns/cream-paper.png')] theme-passport-info">
                    {/* Perforation Line */}
                    <div className="hidden md:block absolute left-0 top-4 bottom-4 w-px border-l-2 border-dashed border-stone-300" />
                    
                    <div className="flex justify-between items-center mb-5 sm:mb-8 pb-3 sm:pb-4 border-b-2 border-stone-200">
                        <p className="text-[9px] sm:text-[10px] tracking-[0.2em] font-bold text-stone-400 uppercase"><T k="boarding_pass">Boarding Pass</T></p>
                        <Plane className="h-5 w-5 sm:h-6 sm:w-6 text-stone-300 transform rotate-45" />
                        <p className="text-[9px] sm:text-[10px] tracking-[0.2em] font-bold text-stone-400 uppercase"><T k="first_class">First Class</T></p>
                    </div>

                    <div className="space-y-4 sm:space-y-8">
                        <div className="grid grid-cols-2 gap-3 sm:gap-8">
                            <div className="min-w-0">
                                <p className="text-[9px] uppercase font-bold text-stone-400 mb-0.5 sm:mb-1"><T k="destination">Destination</T></p>
                                <p className="text-sm sm:text-xl font-serif text-[#006B7D] truncate" title={event.venue_name}>{event.venue_name}</p>
                            </div>
                            <div className="min-w-0">
                                <p className="text-[9px] uppercase font-bold text-stone-400 mb-0.5 sm:mb-1"><T k="date">Date</T></p>
                                <p className="text-sm sm:text-xl font-serif text-[#006B7D] whitespace-nowrap">{format(eventDate, "dd MMM yyyy", { locale: es })}</p>
                            </div>
                        </div>

                        <div>
                            <p className="text-[9px] uppercase font-bold text-stone-400 mb-0.5 sm:mb-1"><T k="passenger">Passenger</T></p>
                            <p className="text-lg sm:text-2xl font-serif text-[#006B7D]"><T k="you_re_invited">You're Invited!</T></p>
                        </div>

                        <div className="pt-4 sm:pt-8 border-t-2 border-stone-200 flex justify-between items-center gap-3">
                            <div className="flex gap-3 sm:gap-6">
                                <div className="text-center">
                                    <p className="text-xl sm:text-2xl font-black text-stone-800">{countdown.days.toString().padStart(2, '0')}</p>
                                    <p className="text-[8px] uppercase font-bold text-stone-400"><T k="days">Days</T></p>
                                </div>
                                <div className="text-center">
                                    <p className="text-xl sm:text-2xl font-black text-stone-800">{countdown.hours.toString().padStart(2, '0')}</p>
                                    <p className="text-[8px] uppercase font-bold text-stone-400"><T k="hrs">Hrs</T></p>
                                </div>
                            </div>
                            
                            <button onClick={() => scrollToSection('rsvp')} className="px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl text-white font-bold text-xs uppercase tracking-widest hover:shadow-lg transition-all" style={{ backgroundColor: primaryColor }}>
                                <T k="rsvp">RSVP</T>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
