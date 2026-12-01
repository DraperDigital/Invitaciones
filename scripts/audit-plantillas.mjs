// Revisor de plantillas editables.
//
// Revisa los componentes que ve el invitado (portadas de plantilla, secciones de la invitación,
// sobre de apertura) y falla si encuentra:
//   1. un texto visible escrito fijo en el código (no envuelto en <T k="…"> ni en t('…','…'));
//   2. un dato de configuración (cfg.algo) que el editor no deja cambiar.
//
// Uso:  node scripts/audit-plantillas.mjs          → resumen
//       node scripts/audit-plantillas.mjs --check  → sale con error si hay pendientes (lo usa el build)
//       node scripts/audit-plantillas.mjs --list   → detalle de cada pendiente
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isAdminOnly, insideT, isGuestText } from './lib-plantillas.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (f) => path.relative(ROOT, f);
const CFG_NAMES = new Set(['cfg', 'config', 'themeConfig', 'tc', 'theme_config']);

/* Qué se revisa: portadas de plantilla + archivos/rangos que ve el invitado */
const THEMES = path.join(ROOT, 'src/components/themes');
const GUEST_FILES = [
  ...fs.readdirSync(THEMES).filter((f) => f.endsWith('Hero.tsx')).map((f) => ({ file: path.join(THEMES, f) })),
  ...['src/components/EnvelopeIntro.tsx', 'src/components/concierge/VideoCoverHero.tsx', 'src/components/concierge/VideoEnvelopeIntro.tsx', 'src/components/invitation/PhotoGallery.tsx', 'src/components/invitation/InvitationMusicPlayer.tsx'].map((f) => ({ file: path.join(ROOT, f) })),
  { file: path.join(ROOT, 'src/pages/InvitationPage.tsx'), from: 'const renderGuestWelcome = () =>', to: '    return (\n        <TemplateTextsProvider' },
];

/* Textos que se quedan fijos a propósito (marca y avisos del sistema) */
const ALLOWED_TEXT = [/Invitto/, /Creado con amor/, /derechos reservados/i, /^Vista previa/, /código QR se genera/];
/* Datos que no necesitan campo: técnicos, alias viejos, portadas de video Concierge (las pone el equipo) o que el editor general ya cubre con otro nombre */
const IGNORED_KEYS = new Set(['heroVideoPoster', 'hero_video_poster', 'envelopeVideoPoster', 'envelope_video_poster', 'gift_registry', 'giftRegistry', 'misa_icon', 'venue_icon', 'theme', 'plan', 'plan_tier', 'isPremium', 'texts', 'photoGallery', 'hashtag', 'playlist', 'galleryImages', 'gallery', 'musicUrl', 'heroImage', 'decorativeImage', 'childName']);

function editorKeys() {
  const keys = new Set();
  const files = ['src/components/InlineSectionEditor.tsx', 'src/pages/EventWizard.tsx', 'src/pages/DesignEditor.tsx', 'src/lib/heroPhotoSlots.ts', 'src/components/TemplateContentEditor.tsx'];
  for (const f of files) {
    const sf = ts.createSourceFile(f, fs.readFileSync(path.join(ROOT, f), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const v = (n) => {
      if (ts.isPropertyAssignment(n) || ts.isShorthandPropertyAssignment(n)) keys.add(n.name.getText(sf).replace(/['"]/g, ''));
      if (ts.isStringLiteral(n)) keys.add(n.text);
      if (ts.isPropertyAccessExpression(n)) keys.add(n.name.getText(sf));
      ts.forEachChild(n, v);
    };
    v(sf);
  }
  const tf = fs.readFileSync(path.join(ROOT, 'src/lib/templateFields.ts'), 'utf8');
  for (const m of tf.matchAll(/key: '([^']+)'/g)) keys.add(m[1]);
  return keys;
}

export function auditFile(file, from, to) {
  const src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const a = from ? src.indexOf(from) : 0; const b = to ? src.indexOf(to) : src.length;
  const inRange = (n) => n.getStart(sf) >= a && n.getEnd() <= b;
  const keys = new Set(); const texts = [];
  const line = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const visit = (n) => {
    if (n.getEnd() < a || n.pos > b) return;
    if (inRange(n) && (ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n))) {
      const base = n.expression.getText(sf).replace(/\?$/, '');
      if (CFG_NAMES.has(base)) {
        const k = ts.isPropertyAccessExpression(n) ? n.name.getText(sf) : (ts.isStringLiteral(n.argumentExpression) ? n.argumentExpression.text : null);
        if (k) keys.add(k);
      }
    }
    if (inRange(n) && ts.isJsxText(n) && !n.containsOnlyTriviaWhiteSpaces) {
      const t = n.getText(sf).replace(/\s+/g, ' ').trim();
      if (isGuestText(t) && !insideT(n) && !isAdminOnly(n, sf) && !ALLOWED_TEXT.some((r) => r.test(t))) texts.push({ line: line(n), text: t });
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return { file: rel(file), keys: [...keys].sort(), texts };
}

export function runAudit() {
  const ed = editorKeys();
  return GUEST_FILES.map(({ file, from, to }) => {
    const r = auditFile(file, from, to);
    return { ...r, missingKeys: r.keys.filter((k) => !ed.has(k) && !IGNORED_KEYS.has(k)) };
  });
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const res = runAudit();
  const bad = res.filter((r) => r.texts.length || r.missingKeys.length);
  if (process.argv.includes('--list') || process.argv.includes('--check')) {
    for (const r of bad) {
      console.log(`\n${r.file}`);
      for (const t of r.texts) console.log(`  línea ${t.line}: texto fijo "${t.text.slice(0, 70)}"`);
      for (const k of r.missingKeys) console.log(`  dato sin campo en el editor: ${k}`);
    }
  }
  const nT = bad.reduce((s, r) => s + r.texts.length, 0); const nK = bad.reduce((s, r) => s + r.missingKeys.length, 0);
  console.log(`\nPlantillas revisadas: ${res.length}. Textos fijos: ${nT}. Datos sin campo: ${nK}.`);
  if (process.argv.includes('--check') && (nT || nK)) {
    console.error('✗ Hay elementos de plantilla que el editor no puede cambiar. Envuélvelos en <T k="…"> / t(\'…\',\'…\') o agrégalos a src/lib/templateFields.ts.');
    process.exit(1);
  }
}
