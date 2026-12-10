/**
 * Uso sin conexión de la app EnergIA y del portal instalado.
 * El service worker (`public/sw.js`) guarda páginas y datos; aquí viven las
 * reglas puras que usan la precarga y el aviso. Los nombres del mensaje deben
 * coincidir con los de `sw.js`.
 */
import type { NavItem } from './navegacionPortal';
import { normalizarRuta } from './navegacionMovil';

export const MENSAJE_DATOS_GUARDADOS = 'mme-datos-guardados';
export const CLAVE_ULTIMA_PRECARGA = 'mme-precarga-ultima';
/** Cada cuánto se vuelven a descargar todos los tableros con la app abierta. */
export const HORAS_ENTRE_PRECARGAS = 12;

export type MotivoRespaldo = 'sin-red' | 'servidor';

export interface MensajeDatosGuardados {
  tipo: typeof MENSAJE_DATOS_GUARDADOS;
  guardadoEn: string | null;
  motivo?: MotivoRespaldo;
}

export function esMensajeDatosGuardados(dato: unknown): dato is MensajeDatosGuardados {
  return (
    typeof dato === 'object' &&
    dato !== null &&
    (dato as { tipo?: unknown }).tipo === MENSAJE_DATOS_GUARDADOS
  );
}

/** Rutas internas del menú, sin repetir y con barra final (así no hay redirección). */
export function rutasPrecarga(items: readonly NavItem[]): string[] {
  const rutas = new Set<string>();
  const recorrer = (nodos: readonly { href: string; children?: readonly { href: string }[] }[]) => {
    for (const nodo of nodos) {
      if (nodo.href.startsWith('/')) {
        const ruta = normalizarRuta(nodo.href);
        rutas.add(ruta === '/' ? '/' : `${ruta}/`);
      }
      if (nodo.children) recorrer(nodo.children);
    }
  };
  recorrer(items);
  return [...rutas];
}

export function tocaPrecargar(ultima: string | null, ahora: Date): boolean {
  if (!ultima) return true;
  const anterior = Date.parse(ultima);
  if (Number.isNaN(anterior)) return true;
  return ahora.getTime() - anterior >= HORAS_ENTRE_PRECARGAS * 60 * 60 * 1000;
}

/** De dos fechas de guardado se conserva la más antigua: es la que hay que advertir. */
export function guardadoMasAntiguo(actual: string | null, nuevo: string | null): string | null {
  if (!nuevo || Number.isNaN(Date.parse(nuevo))) return actual;
  if (!actual) return nuevo;
  return Date.parse(nuevo) < Date.parse(actual) ? nuevo : actual;
}

export function textoAvisoSinConexion(enLinea: boolean, guardadoEn: string | null): string | null {
  const fecha = guardadoEn && !Number.isNaN(Date.parse(guardadoEn))
    ? new Date(guardadoEn).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
    : null;
  if (!enLinea) {
    return fecha ? `Sin conexión · datos del ${fecha}` : 'Sin conexión · datos guardados en este teléfono';
  }
  return fecha ? `No se pudo actualizar · datos del ${fecha}` : null;
}
