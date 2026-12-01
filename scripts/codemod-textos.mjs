// Envuelve cada texto visible de las plantillas en <T k="...">. Uso único: node scripts/codemod-textos.mjs archivo...
import ts from 'typescript';
import fs from 'node:fs';
import { slug, isAdminOnly, insideT, isGuestText } from './lib-plantillas.mjs';

const [RANGE_A, RANGE_B] = (process.env.RANGO || '0-999999').split('-').map(Number);
for (const file of process.argv.slice(2)) {
  let src = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const edits = []; const keyOf = new Map(); const used = new Map();
  const lineOf = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const visit = (n) => {
    if (n.kind !== ts.SyntaxKind.SourceFile && (sf.getLineAndCharacterOfPosition(n.end).line + 1 < RANGE_A || lineOf(n) > RANGE_B)) return;
    if (ts.isJsxText(n) && !n.containsOnlyTriviaWhiteSpaces) {
      const raw = n.getText(sf);
      const core = raw.trim();
      if (isGuestText(core) && !isAdminOnly(n, sf) && !insideT(n)) {
        const norm = core.replace(/\s+/g, ' ');
        let k = keyOf.get(norm);
        if (!k) { k = slug(norm); const c = used.get(k) || 0; used.set(k, c + 1); if (c) k = `${k}_${c + 1}`; keyOf.set(norm, k); }
        const lead = raw.slice(0, raw.indexOf(core)); const trail = raw.slice(raw.indexOf(core) + core.length);
        edits.push([n.getStart(sf), n.getEnd(), `${lead}<T k="${k}">${core}</T>${trail}`]);
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  if (!edits.length) continue;
  edits.sort((a, b) => b[0] - a[0]);
  for (const [s, e, r] of edits) src = src.slice(0, s) + r + src.slice(e);
  if (!/from '\.\.\/\.\.\/lib\/templateTexts'/.test(src)) {
    const m = src.match(/^(import[^\n]*\n)+/m);
    const imp = "import { T } from '../../lib/templateTexts';\n";
    src = m ? src.replace(m[0], m[0] + imp) : imp + src;
  }
  fs.writeFileSync(file, src);
  console.log(`${file}: ${edits.length} textos envueltos`);
}
