/**
 * Informe Semanal de Dirección de Energía como tablero del portal.
 *
 * Los datos son el JSON que deja la tarea del viernes 07:00 (el mismo con el
 * que se arman el PDF y el correo). Las reglas de formato replican las de
 * `server/domain/services/informe_de_render.py`: si cambian allí, cambian aquí,
 * o el tablero y el PDF mostrarían la misma cifra con distinta cara.
 */

export type FormatoKpi = "pct" | "cop_corto" | "cop" | "num1" | "num";
export type Sentido = "mas_es_mejor" | "menos_es_mejor" | "neutro";
export type TipoSerie = "medidores" | "barras" | "apilada";

export interface KpiInforme {
  clave: string;
  etiqueta: string;
  valor: number | null;
  formato: FormatoKpi | string;
  unidad: string;
  detalle: string;
  sentido: Sentido | string;
  delta: number | null;
  dias_delta: number | null;
}

export interface PuntoInforme {
  etiqueta: string;
  valor: number | null;
  rol: string;
  valor_texto: string;
  nota: string;
}

export interface SerieInforme {
  clave: string;
  titulo: string;
  tipo: TipoSerie | string;
  puntos: PuntoInforme[];
  rampa: "azul" | "oro" | string;
  nota: string;
}

export interface SeccionInforme {
  clave: string;
  titulo: string;
  subtitulo: string;
  corte: string;
  kpis: KpiInforme[];
  titulo_corto: string;
  series: SerieInforme[];
  lectura: string;
  tableros: string[];
  error: string;
}

export interface DatosInforme {
  fecha: string;
  generado_en: string;
  secciones: SeccionInforme[];
}

/** Separador de miles con punto y decimal con coma, como en el PDF. */
function es(valor: number, decimales: number): string {
  const [entero, decimal] = Math.abs(valor).toFixed(decimales).split(".");
  const miles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const signo = valor < 0 ? "-" : "";
  return decimal ? `${signo}${miles},${decimal}` : `${signo}${miles}`;
}

export function formatearValor(valor: number | null, formato: string, unidad = ""): string {
  if (valor === null || Number.isNaN(valor)) return "N/D";
  const conUnidad = (texto: string) => (unidad ? `${texto} ${unidad}` : texto);
  switch (formato) {
    case "pct": {
      // Cerca de los extremos el último decimal es el dato (99,87 % ≠ 99,9 %).
      const decimales = Math.abs(valor) < 10 || Math.abs(valor) >= 99 ? 2 : 1;
      return `${es(valor, decimales)}%`;
    }
    case "cop_corto": {
      const a = Math.abs(valor);
      if (a >= 1e12) return `$${es(valor / 1e12, 2)} bill.`;
      if (a >= 1e9) return `$${es(valor / 1e9, 1)} mil M`;
      if (a >= 1e6) return `$${es(valor / 1e6, 0)} M`;
      return `$${es(valor, 0)}`;
    }
    case "cop":
      return `$${es(valor, 0)}`;
    case "num1":
      return conUnidad(es(valor, 1));
    default:
      return conUnidad(es(valor, 0));
  }
}

const SIN_CAMBIO = 1e-9;

export function tieneCambio(kpi: KpiInforme): boolean {
  return kpi.delta !== null && Math.abs(kpi.delta) > SIN_CAMBIO;
}

export type TonoDelta = "bien" | "mal" | "neutro" | "igual" | "sin";

/** El color depende del sentido del indicador, no del signo del cambio. */
export function tonoDelta(kpi: KpiInforme): TonoDelta {
  if (kpi.delta === null) return "sin";
  if (!tieneCambio(kpi)) return "igual";
  const sube = kpi.delta > 0;
  if (kpi.sentido === "mas_es_mejor") return sube ? "bien" : "mal";
  if (kpi.sentido === "menos_es_mejor") return sube ? "mal" : "bien";
  return "neutro";
}

export function ventanaDelta(dias: number | null): string {
  if (dias === null || dias === 7) return "la semana pasada";
  if (dias === 1) return "ayer";
  if (dias % 7 === 0) return `hace ${dias / 7} semanas`;
  return `hace ${dias} días`;
}

export function textoDelta(kpi: KpiInforme): string {
  if (kpi.delta === null) return "Sin histórico";
  if (!tieneCambio(kpi)) return "Sin cambio";
  const flecha = kpi.delta > 0 ? "▲" : "▼";
  return `${flecha} ${formatearValor(Math.abs(kpi.delta), kpi.formato, kpi.unidad)} vs ${ventanaDelta(kpi.dias_delta)}`;
}

/** Indicador que encabeza cada sección en el resumen (igual que la portada del PDF). */
const TITULAR: Record<string, string> = {
  presupuesto: "apropiacion",
  supervision: "contratos",
  subsidios: "saldo_pendiente",
  comunidades: "ces_implementadas",
};

export function kpiTitular(seccion: SeccionInforme): KpiInforme | null {
  if (seccion.error || seccion.kpis.length === 0) return null;
  const clave = TITULAR[seccion.clave];
  return seccion.kpis.find((k) => k.clave === clave) ?? seccion.kpis[0];
}

export function resumenInforme(datos: DatosInforme): { secciones: number; tableros: number; indicadores: number } {
  const ok = datos.secciones.filter((s) => !s.error);
  return {
    secciones: datos.secciones.length,
    tableros: ok.reduce((n, s) => n + s.tableros.length, 0),
    indicadores: ok.reduce((n, s) => n + s.kpis.length, 0),
  };
}

export function puntosValidos(serie: SerieInforme): PuntoInforme[] {
  return serie.puntos.filter((p) => p.valor !== null && !Number.isNaN(p.valor));
}

export function esDatosInforme(dato: unknown): dato is DatosInforme {
  if (typeof dato !== "object" || dato === null) return false;
  const d = dato as Partial<DatosInforme>;
  return typeof d.fecha === "string" && Array.isArray(d.secciones);
}
