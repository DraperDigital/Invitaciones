import { useMemo, useState } from 'react';
import { Plus, Trash2, Upload, Loader2, RotateCcw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getTemplateTexts } from '../lib/templateTexts';
import { TEMPLATE_FIELDS } from '../lib/templateFields';

/**
 * Bloque del editor de portada con TODO lo propio de la plantilla:
 *  - "Datos de esta plantilla": ligas, paletas, listas y archivos (TEMPLATE_FIELDS).
 *  - "Textos de esta plantilla": cada texto visible de la portada (registrado por <T>/useT).
 * El padre guarda `values` (claves de theme_config) y `texts` (theme_config.texts[tema]).
 */

interface Props {
    theme: string;
    eventId?: string;
    values: Record<string, any>;
    onValues: (v: Record<string, any>) => void;
    texts: Record<string, string>;
    onTexts: (t: Record<string, string>) => void;
}

const inputCls = 'w-full bg-white px-2.5 py-1.5 rounded-lg text-xs border border-stone-200 text-stone-800';
const labelCls = 'text-[9px] uppercase font-bold text-stone-500';

export default function TemplateContentEditor({ theme, eventId, values, onValues, texts, onTexts }: Props) {
    const fields = TEMPLATE_FIELDS[theme] || [];
    const list = useMemo(() => getTemplateTexts(), [theme]);
    const [uploading, setUploading] = useState<string | null>(null);
    const [q, setQ] = useState('');
    const set = (k: string, v: any) => onValues({ ...values, [k]: v });

    const upload = async (key: string, file: File) => {
        if (!eventId) return;
        setUploading(key);
        try {
            const ext = file.name.split('.').pop() || 'bin';
            const path = `events/${eventId}/${key}-${Date.now()}.${ext}`;
            const { error } = await supabase.storage.from('event-images').upload(path, file, { upsert: true, contentType: file.type });
            if (error) throw error;
            set(key, supabase.storage.from('event-images').getPublicUrl(path).data.publicUrl);
        } finally { setUploading(null); }
    };

    const shown = list.filter((t) => !q || t.label.toLowerCase().includes(q.toLowerCase()) || (texts[t.key] || '').toLowerCase().includes(q.toLowerCase()));

    return (
        <div className="space-y-4">
            {fields.length > 0 && (
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50 space-y-3">
                    <p className="text-[10px] uppercase font-black tracking-widest text-stone-700">Datos de esta plantilla</p>
                    {fields.map((f) => (
                        <div key={f.key} className="space-y-1">
                            <label className={labelCls}>{f.label}</label>
                            {f.type === 'textarea' && <textarea rows={3} value={values[f.key] || ''} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} className={inputCls} />}
                            {(f.type === 'text' || f.type === 'url') && <input type={f.type === 'url' ? 'url' : 'text'} value={values[f.key] || ''} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} className={inputCls} />}
                            {f.type === 'color' && (
                                <div className="flex items-center gap-2">
                                    <input type="color" value={values[f.key] || '#000000'} onChange={(e) => set(f.key, e.target.value)} className="h-9 w-9 rounded-full border border-stone-200 cursor-pointer" />
                                    <input value={values[f.key] || ''} placeholder="Color de la plantilla" onChange={(e) => set(f.key, e.target.value)} className={inputCls} />
                                    {values[f.key] && <button type="button" onClick={() => set(f.key, '')} className="text-[11px] text-stone-500 hover:text-red-500 whitespace-nowrap">Original</button>}
                                </div>
                            )}
                            {f.type === 'colors' && (
                                <div className="flex flex-wrap items-center gap-2">
                                    {(values[f.key] || []).map((c: string, i: number) => (
                                        <div key={i} className="flex items-center gap-1">
                                            <input type="color" value={c} onChange={(e) => { const a = [...(values[f.key] || [])]; a[i] = e.target.value; set(f.key, a); }} className="h-8 w-8 rounded-full border border-stone-200 cursor-pointer" />
                                            <button type="button" onClick={() => set(f.key, (values[f.key] || []).filter((_: string, j: number) => j !== i))} className="text-stone-400 hover:text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
                                        </div>
                                    ))}
                                    {(values[f.key] || []).length < 8 && <button type="button" onClick={() => set(f.key, [...(values[f.key] || []), '#C9A86A'])} className="flex items-center gap-1 text-[11px] font-bold text-[#DF3B94]"><Plus className="h-3.5 w-3.5" />Color</button>}
                                </div>
                            )}
                            {f.type === 'faq' && (
                                <div className="space-y-2">
                                    {(values[f.key] || []).map((it: any, i: number) => (
                                        <div key={i} className="p-2 rounded-xl bg-white border border-stone-200 space-y-1">
                                            <div className="flex gap-1">
                                                <input value={it.q || ''} placeholder="Pregunta" onChange={(e) => { const a = [...values[f.key]]; a[i] = { ...a[i], q: e.target.value }; set(f.key, a); }} className={inputCls} />
                                                <button type="button" onClick={() => set(f.key, values[f.key].filter((_: any, j: number) => j !== i))} className="px-1 text-stone-400 hover:text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
                                            </div>
                                            <textarea rows={2} value={it.a || ''} placeholder="Respuesta" onChange={(e) => { const a = [...values[f.key]]; a[i] = { ...a[i], a: e.target.value }; set(f.key, a); }} className={inputCls} />
                                        </div>
                                    ))}
                                    <button type="button" onClick={() => set(f.key, [...(values[f.key] || []), { q: '', a: '' }])} className="flex items-center gap-1 text-[11px] font-bold text-[#DF3B94]"><Plus className="h-3.5 w-3.5" />Agregar pregunta</button>
                                </div>
                            )}
                            {(f.type === 'image' || f.type === 'video') && (
                                <div className="flex items-center gap-2">
                                    {values[f.key] && (f.type === 'image' ? <img src={values[f.key]} alt="" className="h-12 w-12 rounded-lg object-cover border border-stone-200" /> : <video src={values[f.key]} className="h-12 w-20 rounded-lg object-cover border border-stone-200" muted />)}
                                    <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-[11px] font-bold text-stone-700 cursor-pointer">
                                        {uploading === f.key ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                                        {values[f.key] ? 'Cambiar' : 'Subir'}
                                        <input type="file" accept={f.type === 'image' ? 'image/*' : 'video/mp4,video/webm,video/quicktime'} className="hidden" onChange={(e) => e.target.files?.[0] && upload(f.key, e.target.files[0])} />
                                    </label>
                                    {values[f.key] && <button type="button" onClick={() => set(f.key, '')} className="text-[11px] text-stone-500 hover:text-red-500">Quitar</button>}
                                </div>
                            )}
                            {f.help && <p className="text-[10px] text-stone-400">{f.help}</p>}
                        </div>
                    ))}
                </div>
            )}

            {list.length > 0 && (
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <div>
                            <p className="text-[10px] uppercase font-black tracking-widest text-stone-700">Textos de esta plantilla</p>
                            <p className="text-[10px] text-stone-400">Cambia cualquier texto de la portada. Déjalo vacío para ocultarlo.</p>
                        </div>
                        {list.length > 8 && <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" className="w-24 bg-white px-2 py-1 rounded-lg text-[11px] border border-stone-200" />}
                    </div>
                    {shown.map((t) => {
                        const changed = Object.prototype.hasOwnProperty.call(texts, t.key);
                        const long = t.label.length > 60 || t.label.includes('\n');
                        return (
                            <div key={t.key} className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <label className={labelCls}>{t.label.length > 48 ? t.label.slice(0, 48) + '…' : t.label}</label>
                                    {changed && <button type="button" onClick={() => { const n = { ...texts }; delete n[t.key]; onTexts(n); }} className="flex items-center gap-1 text-[10px] text-stone-400 hover:text-stone-700"><RotateCcw className="h-3 w-3" />Original</button>}
                                </div>
                                {long
                                    ? <textarea rows={3} value={changed ? texts[t.key] : t.label} onChange={(e) => onTexts({ ...texts, [t.key]: e.target.value })} className={inputCls} />
                                    : <input value={changed ? texts[t.key] : t.label} onChange={(e) => onTexts({ ...texts, [t.key]: e.target.value })} className={inputCls} />}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
