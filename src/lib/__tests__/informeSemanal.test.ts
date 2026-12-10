import { describe, expect, test } from "vitest";
import {
  esDatosInforme, formatearValor, kpiTitular, resumenInforme, textoDelta, tonoDelta, ventanaDelta,
  type KpiInforme, type SeccionInforme,
} from "../informeSemanal";

const kpi = (parcial: Partial<KpiInforme>): KpiInforme => ({
  clave: "k", etiqueta: "K", valor: 1, formato: "num", unidad: "", detalle: "",
  sentido: "neutro", delta: 0, dias_delta: 7, ...parcial,
});

const seccion = (parcial: Partial<SeccionInforme>): SeccionInforme => ({
  clave: "s", titulo: "S", subtitulo: "", corte: "", kpis: [], titulo_corto: "",
  series: [], lectura: "", tableros: [], error: "", ...parcial,
});

describe("formatearValor (mismas reglas que el PDF)", () => {
  test("billones, miles de millones y millones", () => {
    expect(formatearValor(7207021650458, "cop_corto")).toBe("$7,21 bill.");
    expect(formatearValor(268894557486.09, "cop_corto")).toBe("$268,9 mil M");
    expect(formatearValor(22435686643, "cop_corto")).toBe("$22,4 mil M");
    expect(formatearValor(5_400_000, "cop_corto")).toBe("$5 M");
  });
  test("porcentajes: dos decimales cerca de los extremos", () => {
    expect(formatearValor(99.93, "pct")).toBe("99,93%");
    expect(formatearValor(4.37, "pct")).toBe("4,37%");
    expect(formatearValor(70.773, "pct")).toBe("70,8%");
  });
  test("números con miles y unidad", () => {
    expect(formatearValor(9557133, "num")).toBe("9.557.133");
    expect(formatearValor(44570.345, "num1", "kWp")).toBe("44.570,3 kWp");
    expect(formatearValor(null, "num")).toBe("N/D");
  });
});

describe("variación semanal", () => {
  test("el color sigue el sentido del indicador", () => {
    expect(tonoDelta(kpi({ delta: 5, sentido: "mas_es_mejor" }))).toBe("bien");
    expect(tonoDelta(kpi({ delta: 5, sentido: "menos_es_mejor" }))).toBe("mal");
    expect(tonoDelta(kpi({ delta: 0 }))).toBe("igual");
    expect(tonoDelta(kpi({ delta: null }))).toBe("sin");
  });
  test("texto y ventana de comparación", () => {
    expect(ventanaDelta(7)).toBe("la semana pasada");
    expect(ventanaDelta(14)).toBe("hace 2 semanas");
    expect(textoDelta(kpi({ delta: -3, formato: "num" }))).toBe("▼ 3 vs la semana pasada");
    expect(textoDelta(kpi({ delta: 0 }))).toBe("Sin cambio");
  });
});

describe("resumen y titulares", () => {
  test("toma el indicador titular de la sección o el primero", () => {
    const s = seccion({ clave: "subsidios", kpis: [kpi({ clave: "pagado" }), kpi({ clave: "saldo_pendiente" })] });
    expect(kpiTitular(s)?.clave).toBe("saldo_pendiente");
    expect(kpiTitular(seccion({ clave: "otra", kpis: [kpi({ clave: "a" })] }))?.clave).toBe("a");
    expect(kpiTitular(seccion({ error: "caída", kpis: [kpi({})] }))).toBeNull();
  });
  test("cuenta tableros e indicadores solo de secciones sanas", () => {
    const datos = {
      fecha: "viernes", generado_en: "",
      secciones: [
        seccion({ tableros: ["a", "b"], kpis: [kpi({}), kpi({})] }),
        seccion({ error: "x", tableros: ["c"], kpis: [kpi({})] }),
      ],
    };
    expect(resumenInforme(datos)).toEqual({ secciones: 2, tableros: 2, indicadores: 2 });
    expect(esDatosInforme(datos)).toBe(true);
    expect(esDatosInforme({ fecha: 1 })).toBe(false);
  });
});
