import { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HeartHandshake, PartyPopper, GraduationCap, Cake, Baby, Church, LayoutGrid, ArrowRight, Droplet, HelpCircle, Calendar, TreePine, Wine } from 'lucide-react';
import Seo from '../components/Seo';
import { CANONICAL_TEMPLATES, planCatalogBadge } from '../lib/themePresets';
import { STD_TEMPLATES, SAVE_THE_DATE_PRICE } from '../lib/saveTheDate';

const categories = [
    { id: 'todas', name: 'Todas', icon: LayoutGrid },
    { id: 'navidad', name: 'Posada / Navidad', icon: TreePine },
    { id: 'fin_de_ano', name: 'Fin de Año', icon: Wine },
    { id: 'save_the_date', name: 'Save the Date (10)', icon: Calendar },
    { id: 'boda', name: 'Bodas', icon: HeartHandshake },
    { id: 'xv', name: 'XV Años', icon: PartyPopper },
    { id: 'infantil', name: 'Cumpleaños Infantiles', icon: Baby },
    { id: 'cumpleanos', name: 'Cumpleaños', icon: Cake },
    { id: 'bautizo', name: 'Bautizos', icon: Droplet },
    { id: 'baby_shower', name: 'Baby Shower', icon: Baby },
    { id: 'gender_reveal', name: 'Revelación', icon: HelpCircle },
    { id: 'graduacion', name: 'Graduaciones', icon: GraduationCap },
    { id: 'comunion', name: 'Primera Comunión', icon: Church },
];

export default function ExamplesPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const categoryParam = searchParams.get('category') || 'todas';
    const [activeCategory, setActiveCategory] = useState(categoryParam);
    const { user } = useAuth();

    const filteredExamples = useMemo(() => {
        if (activeCategory === 'todas') {
            return CANONICAL_TEMPLATES;
        }
        
        return CANONICAL_TEMPLATES.filter(tpl => {
            if (tpl.category === activeCategory) return true;
            if (tpl.categories && tpl.categories.includes(activeCategory)) return true;
            return false;
        });
    }, [activeCategory]);

    const handleCategoryChange = (categoryId: string) => {
        setActiveCategory(categoryId);
        if (categoryId === 'todas') {
            searchParams.delete('category');
        } else {
            searchParams.set('category', categoryId);
        }
        setSearchParams(searchParams);
    };

    return (
        <div className="min-h-screen bg-[#F8F9FA] font-sans text-[#222B38]">
            <Seo
                title="Ejemplos de invitaciones digitales: bodas y XV"
                description="Mira ejemplos reales de invitaciones digitales para bodas, XV años, cumpleaños, bautizos y más. Estilos elegantes con RSVP integrado."
                path="/ejemplos"
            />
            {/* Header */}
            <header className="fixed top-0 w-full z-50 bg-white/85 backdrop-blur-md border-b border-slate-100 px-4 md:px-6">
                <div className="mx-auto max-w-7xl h-16 md:h-20 flex items-center justify-between">
                    <Link to="/" className="flex items-center hover:opacity-95 transition-opacity">
                        <img src="/logo.png?v=3" alt="Invitto" className="h-8 md:h-10 w-auto object-contain" />
                    </Link>
                    <nav className="hidden md:flex items-center gap-8">
                        <Link to="/ejemplos" className="text-xs uppercase font-bold tracking-widest text-[#DF3B94]">
                            Ejemplos
                        </Link>
                        <Link to="/save-the-date" className="text-xs uppercase font-bold tracking-widest text-slate-600 hover:text-[#DF3B94] transition-colors flex items-center gap-1.5">
                            Save the Date
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#DF3B94]/10 text-[#DF3B94]">Nuevo</span>
                        </Link>
                        <Link to="/planes" className="text-xs uppercase font-bold tracking-widest text-slate-600 hover:text-[#DF3B94] transition-colors">
                            Planes
                        </Link>
                        <Link to="/comparativas" className="text-xs uppercase font-bold tracking-widest text-slate-600 hover:text-[#DF3B94] transition-colors">
                            Comparativas
                        </Link>
                    </nav>
                    <div className="flex items-center gap-4">
                        <Link 
                            to={user ? "/dashboard" : "/dashboard/new"}
                            className="min-h-[44px] px-5 py-2.5 md:px-6 md:py-3 bg-[#DF3B94] hover:bg-[#C52A7C] text-white rounded-xl text-[10px] md:text-xs uppercase font-bold tracking-widest transition-all shadow-lg shadow-[#DF3B94]/20 hover:-translate-y-0.5 active:scale-95 flex items-center justify-center no-underline"
                        >
                            {user ? 'Ir al Panel' : 'Comenzar'}
                        </Link>
                    </div>
                </div>
            </header>
            <main>

            {/* Hero Section */}
            <section className="pt-32 pb-14 px-6 bg-white border-b border-slate-100 text-center">
                <div className="mx-auto max-w-3xl space-y-4">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#fdf2f8] border border-[#fbcfe8] rounded-full text-xs font-bold text-[#DF3B94]">
                        <span>Galería de Plantillas</span>
                    </div>
                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-extrabold text-[#222B38]">
                        Elige tu diseño favorito
                    </h1>
                    <p className="text-base sm:text-lg text-slate-600 font-normal max-w-xl mx-auto">
                        Explora nuestros estilos interactivos y personaliza tus fotos, música y lista de pases en minutos.
                    </p>
                </div>
            </section>

            {/* Category Filter */}
            <section className="sticky top-16 md:top-20 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100 py-4 px-6">
                <div className="mx-auto max-w-7xl">
                    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                        {categories.map((category) => {
                            const Icon = category.icon;
                            const isActive = activeCategory === category.id;
                            return (
                                <button
                                    key={category.id}
                                    onClick={() => handleCategoryChange(category.id)}
                                    className={`
                                        flex items-center gap-2 px-5 py-2.5 rounded-full border text-xs font-bold tracking-wider uppercase
                                        whitespace-nowrap transition-all flex-shrink-0
                                        ${isActive
                                            ? 'border-[#DF3B94] bg-[#DF3B94] text-white shadow-md shadow-[#DF3B94]/20'
                                            : 'border-slate-200 bg-white text-slate-700 hover:border-[#DF3B94] hover:text-[#DF3B94]'
                                        }
                                    `}
                                >
                                    <Icon className="h-4 w-4" />
                                    <span>{category.name}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Examples Grid */}
            <section className="py-12 px-6">
                <div className="mx-auto max-w-7xl">
                    {/* Banner destacado de Save the Date cuando se ven todas */}
                    {activeCategory === 'todas' && (
                        <div className="mb-10 bg-gradient-to-r from-[#F7F2EA] via-[#fdf8f4] to-[#fcf0f5] border border-amber-200/60 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xs">
                            <div className="space-y-2 text-center md:text-left">
                                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#DF3B94]/10 text-[#DF3B94] rounded-full text-xs font-bold uppercase tracking-wider">
                                    <Calendar className="h-3.5 w-3.5" />
                                    <span>Nuevo · Save the Date Digital</span>
                                </div>
                                <h3 className="text-xl sm:text-2xl font-display font-extrabold text-[#222B38]">
                                    ¿Quieres apartar la fecha antes de tu invitación formal?
                                </h3>
                                <p className="text-sm text-slate-600 max-w-xl">
                                    10 diseños de una sola pantalla con cuenta regresiva, ciudad y botón para el calendario de Google y Apple. Incluido en Premium y Concierge, o por $299 MXN en Clásica y Pro.
                                </p>
                            </div>
                            <Link
                                to="/std/demo-editorial"
                                className="min-h-[44px] px-6 py-3.5 bg-[#222B38] hover:bg-[#111827] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md inline-flex items-center gap-2 whitespace-nowrap active:scale-95 flex-shrink-0"
                            >
                                <span>Ver los 10 Save the Dates</span>
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                        </div>
                    )}

                    <div className="mb-6 flex items-center justify-between">
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">
                            {activeCategory === 'save_the_date'
                                ? `${STD_TEMPLATES.length} diseños de Save the Date disponibles`
                                : `${filteredExamples.length} ${filteredExamples.length === 1 ? 'plantilla disponible' : 'plantillas disponibles'}`}
                        </p>
                    </div>

                    {activeCategory === 'save_the_date' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                            {STD_TEMPLATES.map((t, idx) => (
                                <div key={t.id} className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between">
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-mono">
                                                Diseño #{idx + 1}
                                            </span>
                                            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#DF3B94]/10 text-[#DF3B94]">
                                                {t.bestFor}
                                            </span>
                                        </div>
                                        <h4 className="text-xl font-display font-extrabold text-[#222B38] mt-2">{t.name}</h4>
                                        <p className="text-xs text-slate-500 leading-relaxed">{t.desc}</p>
                                    </div>
                                    <div className="pt-5 mt-5 border-t border-slate-100">
                                        <Link
                                            to={`/std/demo-${t.id}`}
                                            className="w-full min-h-[44px] px-4 py-2.5 bg-[#222B38] hover:bg-[#DF3B94] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all inline-flex items-center justify-center gap-2 shadow-xs active:scale-95"
                                        >
                                            <span>Ver Demo en vivo</span>
                                            <ArrowRight className="h-4 w-4" />
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                            {filteredExamples.map((tpl) => {
                                const categoryInfo = categories.find(c => c.id === tpl.category) || categories[1];

                                return (
                                    <Link
                                        key={tpl.id}
                                        to={`/i/${tpl.slug}?t=token-preview&category=${activeCategory !== 'todas' ? activeCategory : (tpl.category || 'todas')}`}
                                        className="group"
                                    >
                                        <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden hover:shadow-2xl hover:shadow-[#DF3B94]/10 transition-all duration-300 relative flex flex-col h-full">
                                            
                                            {/* Thumbnail Area */}
                                            <div className="relative aspect-[3/4] w-full overflow-hidden bg-slate-100">
                                                <img 
                                                    src={tpl.thumbnail} 
                                                    alt={tpl.name} 
                                                    onError={(e) => {
                                                        const target = e.currentTarget as HTMLImageElement;
                                                        if (!target.dataset.fallbackTried) {
                                                            target.dataset.fallbackTried = 'true';
                                                            target.src = 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=800&auto=format&fit=crop';
                                                        }
                                                    }}
                                                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                                />
                                                
                                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                                                
                                                {/* Plan Badge */}
                                                {(() => {
                                                    const badge = planCatalogBadge(tpl.plan);
                                                    return (
                                                        <div className="absolute top-4 right-4 z-10">
                                                            <span className={`px-3 py-1 rounded-full text-[10px] uppercase tracking-widest font-bold backdrop-blur-md border ${badge.classes}`}>
                                                                {badge.label}
                                                            </span>
                                                        </div>
                                                    );
                                                })()}

                                                {/* Hover Button */}
                                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20">
                                                    <div className="px-6 py-3 bg-[#DF3B94] text-white rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-xl">
                                                        Ver Previa <ArrowRight className="h-4 w-4" />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Card Footer */}
                                            <div className="p-6 bg-white flex flex-col justify-between flex-grow">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <categoryInfo.icon className="h-3.5 w-3.5 text-[#DF3B94]" />
                                                        <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">
                                                            {tpl.categoryLabel || categoryInfo.name}
                                                        </span>
                                                    </div>
                                                    <h3 className="text-lg font-display font-bold text-[#222B38] group-hover:text-[#DF3B94] transition-colors">
                                                        {tpl.name}
                                                    </h3>
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {/* Save the Date — 10 diseños de una sola pantalla */}
            <section id="save-the-date" className="py-14 px-6 bg-[#F7F2EA] border-t border-slate-100">
                <div className="mx-auto max-w-7xl">
                    <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-3">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-[#DF3B94]">Nuevo · Save the Date</p>
                            <h2 className="mt-2 text-3xl sm:text-4xl font-display font-extrabold text-[#222B38]">Aparta la fecha antes de la invitación</h2>
                            <p className="mt-2 text-slate-500 text-sm max-w-xl">Una sola pantalla con nombres, fecha, ciudad, cuenta regresiva y botón para el calendario. Incluido en Premium y Concierge; en Clásica y Pro, ${SAVE_THE_DATE_PRICE}.</p>
                        </div>
                        <Link to="/std/demo-editorial" className="self-start md:self-auto inline-flex items-center gap-2 rounded-full bg-[#222B38] px-5 py-3 text-sm font-bold text-white">Ver los 10 diseños <ArrowRight className="h-4 w-4" /></Link>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                        {STD_TEMPLATES.map(t => (
                            <Link key={t.id} to={`/std/demo-${t.id}`} className="rounded-2xl bg-white border border-slate-200 p-4 hover:shadow-md transition-all">
                                <p className="text-sm font-bold text-[#222B38]">{t.name}</p>
                                <p className="mt-1 text-[11px] text-slate-500 leading-snug">{t.desc}</p>
                                <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-[#DF3B94]">{t.bestFor}</p>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer */}
            </main>
            <footer className="bg-[#222B38] text-white pt-16 pb-12 px-6 border-t border-white/10 mt-16">
                <div className="mx-auto max-w-7xl space-y-12">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                        <div className="lg:col-span-4 space-y-4">
                            <Link to="/" className="inline-block hover:opacity-90 transition-opacity">
                                <img src="/logo.png?v=3" alt="Invitto" className="h-8 w-auto object-contain brightness-0 invert" />
                            </Link>
                            <p className="text-xs text-slate-400 font-normal leading-relaxed">
                                Invitaciones digitales de alta gama con control de pases y confirmación inteligente para México y Latinoamérica.
                            </p>
                        </div>
                        <div className="lg:col-span-4 space-y-3">
                            <p className="text-xs font-bold uppercase tracking-widest text-white">Navegación</p>
                            <ul className="space-y-2 text-xs text-slate-400">
                                <li><Link to="/posadas" className="hover:text-white transition-colors text-[#FAC345] font-semibold">Posadas Navideñas</Link></li>
                                <li><Link to="/cena-navidad" className="hover:text-white transition-colors text-[#FAC345] font-semibold">Cena de Navidad</Link></li>
                                <li><Link to="/fin-de-ano" className="hover:text-white transition-colors text-[#FAC345] font-semibold">Fin de Año</Link></li>
                                <li><Link to="/demo" className="hover:text-white transition-colors">Demo del panel</Link></li>
                                <li><Link to="/planes" className="hover:text-white transition-colors">Planes y precios</Link></li>
                                <li><Link to="/ejemplos" className="hover:text-white transition-colors">Ejemplos</Link></li>
                                <li><Link to="/comparativas" className="hover:text-white transition-colors">Comparativas</Link></li>
                                <li><Link to="/blog" className="hover:text-white transition-colors">Blog</Link></li>
                            </ul>
                        </div>
                        <div className="lg:col-span-4 space-y-3">
                            <p className="text-xs font-bold uppercase tracking-widest text-white">Contacto</p>
                            <p className="text-xs text-slate-400">Soporte directo por WhatsApp y correo en México.</p>
                            <a href="mailto:soporte@invitto.com.mx" className="text-xs text-[#DF3B94] font-bold hover:underline">soporte@invitto.com.mx</a>
                        </div>
                    </div>
                    <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] uppercase tracking-widest text-slate-500 font-bold">
                        <p>© {new Date().getFullYear()} INVITTO.MX · TODOS LOS DERECHOS RESERVADOS</p>
                        <p>HECHO CON CARIÑO EN MÉXICO</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
