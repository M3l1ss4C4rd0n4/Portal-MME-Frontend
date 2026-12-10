import { describe, expect, test } from 'vitest';
import {
  esMensajeDatosGuardados, guardadoMasAntiguo, rutasPrecarga, textoAvisoSinConexion, tocaPrecargar,
} from '../sinConexion';
import type { NavItem } from '../navegacionPortal';

const MENU = [
  { label: 'Inicio', href: '/' },
  {
    label: 'Sector', href: '/energia', children: [
      { label: 'Gestión', href: '/energia' },
      { label: 'Externo', href: 'https://portalenergetico.minenergia.gov.co/' },
      { label: 'Subsidios', href: '/subsidios', children: [{ label: 'Pagos', href: '/pagos/' }] },
    ],
  },
] as unknown as NavItem[];

describe('rutasPrecarga', () => {
  test('solo rutas internas, sin repetir y con barra final', () => {
    expect(rutasPrecarga(MENU)).toEqual(['/', '/energia/', '/subsidios/', '/pagos/']);
  });
});

describe('tocaPrecargar', () => {
  const ahora = new Date('2026-12-10T12:00:00Z');
  test('precarga la primera vez o con una fecha inválida', () => {
    expect(tocaPrecargar(null, ahora)).toBe(true);
    expect(tocaPrecargar('no-es-fecha', ahora)).toBe(true);
  });
  test('espera 12 horas entre precargas', () => {
    expect(tocaPrecargar('2026-12-10T01:00:00Z', ahora)).toBe(false);
    expect(tocaPrecargar('2026-12-09T23:59:00Z', ahora)).toBe(true);
  });
});

describe('guardadoMasAntiguo', () => {
  test('conserva la fecha más antigua e ignora las inválidas', () => {
    expect(guardadoMasAntiguo(null, '2026-12-10T10:00:00Z')).toBe('2026-12-10T10:00:00Z');
    expect(guardadoMasAntiguo('2026-12-10T10:00:00Z', '2026-12-09T10:00:00Z')).toBe('2026-12-09T10:00:00Z');
    expect(guardadoMasAntiguo('2026-12-09T10:00:00Z', '2026-12-10T10:00:00Z')).toBe('2026-12-09T10:00:00Z');
    expect(guardadoMasAntiguo('2026-12-09T10:00:00Z', null)).toBe('2026-12-09T10:00:00Z');
  });
});

describe('textoAvisoSinConexion', () => {
  test('sin conexión siempre avisa, con o sin fecha', () => {
    expect(textoAvisoSinConexion(false, null)).toBe('Sin conexión · se muestran los datos guardados en este teléfono');
    expect(textoAvisoSinConexion(false, '2026-12-10T19:05:00Z')).toMatch(/^Sin conexión · datos guardados el 10\/12\/2026/);
  });
  test('con conexión solo avisa si llegaron datos guardados', () => {
    expect(textoAvisoSinConexion(true, null)).toBeNull();
    expect(textoAvisoSinConexion(true, '2026-12-10T19:05:00Z')).toMatch(/^No se pudo actualizar/);
  });
});

describe('esMensajeDatosGuardados', () => {
  test('reconoce solo el mensaje del service worker', () => {
    expect(esMensajeDatosGuardados({ tipo: 'mme-datos-guardados', guardadoEn: null })).toBe(true);
    expect(esMensajeDatosGuardados({ tipo: 'otro' })).toBe(false);
    expect(esMensajeDatosGuardados(null)).toBe(false);
  });
});
