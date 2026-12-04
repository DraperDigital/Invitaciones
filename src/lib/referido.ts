// Link de referido de afiliados: invitto.com.mx/?ref=CODIGO
//
// - Se guarda el PRIMER código con el que llegó la persona (el primero gana) durante 90 días.
// - En cuanto la persona tiene sesión, se registra en su cuenta (invitto.registrar_referido) para que
//   la comisión cuente aunque pague después o desde otro dispositivo.
// - Al pagar, el código viaja al checkout (create-checkout-session lo guarda en el pago).
// Nunca rompe nada: si el almacenamiento o la red fallan, simplemente no hay referido.

/** Lo único que se usa del cliente de Supabase (sirve con cualquier esquema). */
interface ClienteRpc {
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ error: unknown }>;
}

const CLAVE = 'invitto_ref';
const DIAS = 90;
const FORMATO = /^[A-Z0-9_-]{3,40}$/;

interface RefGuardado {
  code: string;
  ts: number;
}

function leer(): RefGuardado | null {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) || 'null') as RefGuardado | null;
    if (!v || typeof v.code !== 'string' || typeof v.ts !== 'number') return null;
    if (Date.now() - v.ts > DIAS * 864e5) {
      localStorage.removeItem(CLAVE);
      return null;
    }
    return v;
  } catch {
    return null;
  }
}

/** Llamar una vez al cargar la app: si la URL trae ?ref=, lo guarda (solo si no había uno vigente). */
export function capturarReferido(): void {
  try {
    const crudo = new URLSearchParams(window.location.search).get('ref');
    if (!crudo) return;
    const code = crudo.trim().toUpperCase();
    if (!FORMATO.test(code) || leer()) return;
    localStorage.setItem(CLAVE, JSON.stringify({ code, ts: Date.now() } satisfies RefGuardado));
  } catch {
    // Almacenamiento bloqueado: sin referido
  }
}

/** El código de referido vigente, para mandarlo al checkout. */
export function referidoActual(): string | undefined {
  return leer()?.code;
}

/** Con sesión iniciada: deja registrado en la cuenta quién trajo a la persona (una sola vez por usuario). */
export async function registrarReferidoEnCuenta(supabase: ClienteRpc, userId: string): Promise<void> {
  const ref = leer();
  if (!ref || !userId) return;
  const marca = `invitto_ref_ok_${userId}`;
  try {
    if (localStorage.getItem(marca)) return;
  } catch {
    return;
  }
  try {
    const { error } = await supabase.rpc('registrar_referido', { ref: ref.code });
    if (!error) localStorage.setItem(marca, '1');
  } catch {
    // Se reintenta en la siguiente sesión
  }
}
