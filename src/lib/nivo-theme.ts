// src/lib/nivo-theme.ts
// Temas compartidos para gráficas Nivo - evita duplicación en dashboards

export const NIVO_DARK = {
  background: "transparent" as const,
  text: { fill: "#CBD5E1", fontSize: 10 },
  tooltip: {
    container: {
      background: "#1E293B",
      border: "1px solid #334155",
      borderRadius: "8px",
      color: "#E2E8F0",
      fontSize: "12px",
    },
  },
  grid: { line: { stroke: "rgba(255,255,255,0.06)", strokeWidth: 1 } },
  axis: {
    domain: { line: { stroke: "rgba(255,255,255,0.08)" } },
    ticks: {
      line: { stroke: "transparent" },
      text: { fill: "#E2E8F0", fontSize: 10 },
    },
    legend: { text: { fill: "#94A3B8", fontSize: 10 } },
  },
};

export const NIVO_LIGHT = {
  background: "transparent" as const,
  text: { fill: "#334155", fontSize: 10 },
  tooltip: {
    container: {
      background: "#FFFFFF",
      border: "1px solid #CBD5E1",
      borderRadius: "8px",
      color: "#0F172A",
      fontSize: "12px",
    },
  },
  grid: { line: { stroke: "#E2E8F0", strokeWidth: 1 } },
  axis: {
    domain: { line: { stroke: "#CBD5E1" } },
    ticks: {
      line: { stroke: "#CBD5E1" },
      text: { fill: "#334155", fontSize: 10 },
    },
    legend: { text: { fill: "#475569", fontSize: 10 } },
  },
};

/**
 * Obtiene el tema Nivo según el modo oscuro/claro
 * @param isDark - true para modo oscuro, false para modo claro
 * @returns Tema Nivo configurado
 */
export function getNivoTheme(isDark: boolean) {
  return isDark ? NIVO_DARK : NIVO_LIGHT;
}

export type NivoTheme = ReturnType<typeof getNivoTheme>;

/**
 * Tema claro de los tableros de Comunidades Energéticas («marfil y oro»):
 * rejilla punteada, ejes en gris pizarra y tooltip blanco con borde dorado.
 * Se aplica solo a colombia-solar, comunidades, contratos-or y fenoge para no
 * alterar el tema claro del resto de tableros.
 */
export const NIVO_CE_LIGHT = {
  background: "transparent" as const,
  text: { fill: "#475569", fontSize: 11 },
  tooltip: {
    container: {
      background: "#FFFFFF",
      border: "1px solid rgba(232, 168, 56, 0.5)",
      borderRadius: "10px",
      color: "#0F172A",
      fontSize: "12px",
    },
  },
  grid: {
    line: {
      stroke: "#E2E8F0",
      strokeWidth: 1,
      strokeDasharray: "3 3",
    },
  },
  axis: {
    domain: { line: { stroke: "#CBD5E1" } },
    ticks: {
      line: { stroke: "#CBD5E1" },
      text: { fill: "#475569", fontSize: 11 },
    },
    legend: { text: { fill: "#475569", fontSize: 11 } },
  },
} as NivoTheme;

/** Tema Nivo de los tableros CE: oscuro igual que el general, claro propio. */
export function getNivoThemeCE(isDark: boolean): NivoTheme {
  return isDark ? NIVO_DARK : NIVO_CE_LIGHT;
}

/** Tema oscuro para sliders y cards del home — cuadrícula tenue, ejes blancos. */
export const NIVO_SLIDER = {
  background: "transparent" as const,
  text: { fill: "#F1F5F9", fontSize: 10 },
  tooltip: {
    container: {
      background: "#1E293B",
      border: "1px solid #334155",
      borderRadius: "8px",
      color: "#E2E8F0",
      fontSize: "12px",
    },
  },
  grid: { line: { stroke: "rgba(255,255,255,0.06)", strokeWidth: 1 } },
  axis: {
    domain: { line: { stroke: "rgba(255,255,255,0.08)" } },
    ticks: {
      line: { stroke: "transparent" },
      text: { fill: "#F1F5F9", fontSize: 9 },
    },
    legend: { text: { fill: "#94A3B8", fontSize: 9 } },
  },
};
