"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { SeccionInforme } from "@/components/informeSemanal/SeccionInforme";
import { TextoAjustado } from "@/components/ui/TextoAjustado";
import { useTheme } from "@/providers/ThemeProvider";
import {
  esDatosInforme, formatearValor, kpiTitular, resumenInforme, type DatosInforme,
} from "@/lib/informeSemanal";

/**
 * Informe Semanal de Dirección de Energía, dibujado como tablero del portal.
 *
 * Los datos son los del JSON que deja la tarea del viernes 07:00, el mismo con
 * el que se arman el PDF y el correo, así que las cifras coinciden con ellos.
 * Antes se incrustaba el HTML del correo en un marco: duplicaba el encabezado y
 * no seguía el tema del portal.
 */
export default function InformeDireccionEnergiaPage() {
  const { resolvedTheme } = useTheme();
  const oscuro = resolvedTheme === "dark";
  const [datos, setDatos] = useState<DatosInforme | null>(null);
  const [fechaArchivo, setFechaArchivo] = useState("");
  const [esDeHoy, setEsDeHoy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [soloCambios, setSoloCambios] = useState(false);

  useEffect(() => {
    let vigente = true;
    fetch("/api/informe-direccion-energia?formato=json", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const cuerpo: unknown = await r.json();
        if (!esDatosInforme(cuerpo)) throw new Error("Respuesta sin el formato esperado");
        if (!vigente) return;
        setDatos(cuerpo);
        setFechaArchivo(r.headers.get("X-Informe-Fecha") ?? "");
        setEsDeHoy(r.headers.get("X-Informe-Es-De-Hoy") === "true");
      })
      .catch((e: unknown) => vigente && setError(e instanceof Error ? e.message : "Error desconocido"));
    return () => {
      vigente = false;
    };
  }, []);

  const resumen = datos ? resumenInforme(datos) : null;

  const acciones = (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-pressed={soloCambios}
        onClick={() => setSoloCambios((v) => !v)}
        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 max-sm:min-h-[44px] text-sm font-semibold transition-colors ${
          soloCambios
            ? "border-gold bg-gold/15 text-gold"
            : "border-theme-primary bg-theme-secondary text-theme-secondary hover:border-gold hover:text-gold"
        }`}
      >
        {soloCambios ? "Viendo solo cambios" : "Solo lo que cambió"}
      </button>
      <a
        href="/api/informe-direccion-energia?formato=pdf"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-lg border border-theme-primary bg-theme-secondary px-3 py-2 max-sm:min-h-[44px] text-sm font-semibold text-theme-secondary transition-colors hover:border-gold hover:text-gold"
      >
        Descargar PDF
      </a>
    </div>
  );

  return (
    <DashboardLayout
      title="Informe Semanal de Dirección de Energía"
      subtitle="Indicadores clave de Presupuesto, Supervisión, Subsidios y Comunidades Energéticas"
      headerActions={acciones}
    >
      {error && (
        // Respaldo: si los datos no llegan (p. ej. backend sin reiniciar), se muestra
        // el informe en su formato anterior, para que el tablero nunca quede vacío.
        <iframe
          src="/api/informe-direccion-energia"
          title="Informe Semanal de Dirección de Energía"
          className="h-[2400px] w-full rounded-xl border border-theme-primary bg-theme-secondary"
        />
      )}

      {!datos && !error && (
        <div className="h-64 animate-pulse rounded-2xl border border-theme-primary bg-theme-secondary" aria-label="Cargando informe" />
      )}

      {datos && resumen && (
        <div className="space-y-5">
          <div className="rounded-xl border border-theme-primary bg-theme-secondary px-4 py-3 text-sm text-theme-secondary">
            Informe del <strong className="text-theme-primary">{datos.fecha}</strong>
            {fechaArchivo && !esDeHoy && " (el más reciente)"} · {resumen.secciones} secciones · {resumen.tableros} tableros ·{" "}
            {resumen.indicadores} indicadores. Se genera los viernes a las 7:00 a.m. y se envía por correo y Telegram a las 8:00 a.m.
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {datos.secciones.map((s) => {
              const kpi = kpiTitular(s);
              if (!kpi) return null;
              return (
                <a
                  key={s.clave}
                  href={`#sec-${s.clave}`}
                  className="min-w-0 rounded-xl border border-theme-primary border-l-4 border-l-gold bg-theme-secondary p-3 transition-colors hover:border-gold"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-theme-muted">{s.titulo_corto || s.titulo}</div>
                  <TextoAjustado className="mt-1 text-xl font-bold text-theme-primary tabular-nums">
                    {formatearValor(kpi.valor, kpi.formato, kpi.unidad)}
                  </TextoAjustado>
                  <div className="mt-0.5 text-xs text-theme-secondary">{kpi.etiqueta}{kpi.detalle ? ` · ${kpi.detalle}` : ""}</div>
                </a>
              );
            })}
          </div>

          {datos.secciones.map((s, i) => (
            <SeccionInforme key={s.clave} seccion={s} indice={i + 1} soloCambios={soloCambios} oscuro={oscuro} />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
