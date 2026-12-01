// Utilidades compartidas por la auditoría y el codemod de textos de plantillas.
import ts from 'typescript';

export const slug = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/&amp;/g, 'y').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 42) || 'texto';

const ADMIN_RE = /onEditHero|isAdmin|isEditing|editMode|onEdit\b|onEditPhoto|onChangePhoto/;

/** ¿Está este nodo dentro de un control que solo ve el organizador (botones de editar)? */
export function isAdminOnly(n, sf) {
  for (let p = n.parent; p; p = p.parent) {
    if (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && ADMIN_RE.test(p.left.getText(sf))) return true;
    if (ts.isConditionalExpression(p) && ADMIN_RE.test(p.condition.getText(sf))) return true;
    if ((ts.isJsxElement(p) || ts.isJsxSelfClosingElement(p))) {
      const open = ts.isJsxElement(p) ? p.openingElement : p;
      if (open.attributes.properties.some((a) => ts.isJsxAttribute(a) && a.initializer && ADMIN_RE.test(a.initializer.getText(sf)) && /^on[A-Z]/.test(a.name.getText(sf)))) return true;
    }
  }
  return false;
}

export function insideT(n) {
  for (let p = n.parent; p; p = p.parent) {
    if (ts.isJsxElement(p) && p.openingElement.tagName.getText() === 'T') return true;
  }
  return false;
}

/** Texto visible "real": tiene letras y no es sólo símbolos o entidades. */
export const isGuestText = (t) => /[A-Za-zÁÉÍÓÚáéíóúÑñ]{2,}/.test(t.replace(/&[a-z]+;/g, ''));
