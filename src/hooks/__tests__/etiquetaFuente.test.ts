import { describe, expect, test } from 'vitest';
import { etiquetaFuente, nombreHumanoTool } from '../useAsistenteChat';

describe('etiquetaFuente', () => {
  test('convierte el texto de progreso en el nombre de la fuente', () => {
    expect(etiquetaFuente(nombreHumanoTool('resumen_departamento'))).toBe('Datos del departamento');
    expect(etiquetaFuente('Calculando riesgo de atraso de contratos')).toBe('Riesgo de atraso de contratos');
  });

  test('no muestra fuente para una herramienta desconocida', () => {
    expect(etiquetaFuente(nombreHumanoTool('herramienta_inexistente'))).toBe('');
  });

  test('no muestra fuente para un texto sin gerundio inicial o vacío', () => {
    expect(etiquetaFuente('Datos del departamento')).toBe('');
    expect(etiquetaFuente('')).toBe('');
  });
});
