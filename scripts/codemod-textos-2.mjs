// Segunda pasada: textos dentro de expresiones (etiquetas de cuenta regresiva, ternarios, valores por defecto).
import ts from 'typescript';
import fs from 'node:fs';
import { slug, isAdminOnly } from './lib-plantillas.mjs';

const SKIP_ATTR = new Set(['className', 'style', 'key', 'href', 'src', 'type', 'id', 'role', 'target', 'rel', 'viewBox', 'fill', 'stroke', 'd', 'alt', 'aria-label', 'title', 'loading']);
const ADMIN_TXT = /^(Haz clic|Cambiar|Editar|Subir)/i;
const looksText = (t) => /[A-Za-zÁÉÍÓÚáéíóúñÑ]{3,}/.test(t) && !/^#|^url\(|^https?:|^\/|['"]?,\s*(serif|cursive|sans-serif)|^[a-z0-9_.:/#%-]+$|^[EdMyHhms '.,·|-]+$|var\(|rgba?\(|px|deg\b|linear-gradient|cubic-bezier/.test(t) && !/^[a-z-]+( [a-z0-9:/.\[\]#%-]+)+$/.test(t);
const report = [];

const [RANGE_A, RANGE_B] = (process.env.RANGO || '0-999999').split('-').map(Number);
for (const file of process.argv.slice(2)) {
  let src = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const edits = []; const comps = new Set(); const usedKeys = new Map();
  const compOf = (n) => { let c = null; for (let p = n.parent; p; p = p.parent) { if ((ts.isFunctionDeclaration(p) && p.name && /^[A-Z]/.test(p.name.text)) || ((ts.isArrowFunction(p) || ts.isFunctionExpression(p)) && ts.isVariableDeclaration(p.parent) && /^[A-Z]/.test(p.parent.name.getText(sf)))) c = p; } return c; };
  const lineOf = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const visit = (n) => {
    if (n.kind !== ts.SyntaxKind.SourceFile && (sf.getLineAndCharacterOfPosition(n.end).line + 1 < RANGE_A || lineOf(n) > RANGE_B)) return;
    if (ts.isStringLiteral(n) && looksText(n.text) && !ADMIN_TXT.test(n.text)) {
      const p = n.parent;
      let ok = false;
      if (ts.isPropertyAssignment(p) && p.initializer === n && /^(l|label|text|title|t|txt|name|caption)$/.test(p.name.getText(sf))) ok = true;
      else if (ts.isConditionalExpression(p) && (p.whenTrue === n || p.whenFalse === n)) ok = true;
      else if (ts.isBinaryExpression(p) && p.right === n && [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(p.operatorToken.kind)) ok = true;
      else if (ts.isJsxExpression(p)) ok = true;
      if (ok) {
        for (let q = p; q; q = q.parent) if (ts.isJsxAttribute(q)) { if (SKIP_ATTR.has(q.name.getText(sf))) ok = false; break; }
        if (ok && ts.isConditionalExpression(p) && /aria|label|Pausar|Reproducir/.test(p.parent.getText(sf).slice(0, 40)) && ts.isJsxExpression(p.parent) && ts.isJsxAttribute(p.parent.parent)) ok = false;
      }
      if (ok && !isAdminOnly(n, sf)) {
        const c = compOf(n);
        if (!c) { report.push(`${file}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1} fuera de componente: ${n.text}`); }
        else {
          comps.add(c);
          let k = slug(n.text); const prev = usedKeys.get(k); if (prev && prev !== n.text) { k = k + '_2'; } usedKeys.set(k, n.text);
          edits.push([n.getStart(sf), n.getEnd(), `t(${JSON.stringify(k)}, ${JSON.stringify(n.text)})`]);
        }
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  if (!edits.length) continue;
  for (const c of comps) {
    const body = c.body;
    if (body && ts.isBlock(body)) edits.push([body.getStart(sf) + 1, body.getStart(sf) + 1, '\n    const t = useT();']);
    else if (body) { // flecha con retorno directo
      edits.push([body.getStart(sf), body.getStart(sf), '{\n    const t = useT();\n    return ']);
      edits.push([body.getEnd(), body.getEnd(), ';\n}']);
    }
  }
  edits.sort((a, b) => b[0] - a[0]);
  for (const [s, e, r] of edits) src = src.slice(0, s) + r + src.slice(e);
  if (/import \{ T \} from '\.\.\/\.\.\/lib\/templateTexts';/.test(src)) src = src.replace("import { T } from '../../lib/templateTexts';", "import { T, useT } from '../../lib/templateTexts';");
  else if (!/useT\b.*templateTexts/.test(src)) { const m = src.match(/^(import[^\n]*\n)+/m); src = src.replace(m[0], m[0] + "import { useT } from '../../lib/templateTexts';\n"); }
  fs.writeFileSync(file, src);
  console.log(`${file}: ${edits.length - comps.size} textos, ${comps.size} componentes`);
}
if (report.length) console.log(report.join('\n'));
