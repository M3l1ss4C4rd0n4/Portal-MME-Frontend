"use client";

import { TextoAjustado } from "@/components/ui/TextoAjustado";
import {
  formatearValor, textoDelta, tieneCambio, tonoDelta,
  type KpiInforme, type SeccionInforme as Seccion, type TonoDelta,
} from "@/lib/informeSemanal";
import { GraficoSerie } from "./GraficosInforme";

const CLASE_TONO: Record<TonoDelta, string> = {
  bien: "text-emerald-500",
  mal: "text-red-500",
  neutro: "text-sky-500",
  igual: "text-theme-muted",
  sin: "text-theme-muted",
};

function TarjetaKpi({ kpi }: { kpi: KpiInforme }) {
  return (
    <article className="min-w-0 rounded-xl border border-theme-primary bg-theme-primary p-3">
      <h4 className="text-xs font-medium text-theme-secondary">{kpi.etiqueta}</h4>
      <TextoAjustado className="mt-1 text-xl font-bold text-theme-primary tabular-nums">
        {formatearValor(kpi.valor, kpi.formato)}
        {kpi.unidad && <span className="ml-1 text-sm font-semibold text-theme-secondary">{kpi.unidad}</span>}
      </TextoAjustado>
      <p className={`mt-1 text-xs font-medium ${CLASE_TONO[tonoDelta(kpi)]}`}>{textoDelta(kpi)}</p>
      {kpi.detalle && <p className="mt-0.5 text-xs text-theme-muted">{kpi.detalle}</p>}
    </article>
  );
}

interface Props {
  seccion: Seccion;
  indice: number;
  soloCambios: boolean;
  oscuro: boolean;
}

export function SeccionInforme({ seccion, indice, soloCambios, oscuro }: Props) {
  if (seccion.error) {
    return (
      <section id={`sec-${seccion.clave}`} className="scroll-mt-24 rounded-2xl border border-red-500/40 bg-theme-secondary p-5">
        <h2 className="text-lg font-bold text-theme-primary">{seccion.titulo}</h2>
        <p className="mt-2 text-sm text-theme-secondary">
          No se pudo evaluar esta sección: la fuente no respondió. Aquí no hay dato, que no es lo mismo que un dato en cero.
        </p>
      </section>
    );
  }

  const kpis = soloCambios ? seccion.kpis.filter(tieneCambio) : seccion.kpis;

  return (
    <section id={`sec-${seccion.clave}`} className="scroll-mt-24 rounded-2xl border border-theme-primary bg-theme-secondary p-4 sm:p-5">
      <header className="flex flex-wrap items-start gap-3">
        <span className="rounded-lg bg-gold/15 px-2 py-1 text-sm font-bold text-gold tabular-nums">
          {String(indice).padStart(2, "0")}
        </span>
        {/* Ancho mínimo: en el teléfono la fecha de corte baja a su propia línea en vez de apretar el título. */}
        <div className="min-w-[12rem] flex-1">
          <h2 className="text-lg font-bold text-theme-primary">{seccion.titulo}</h2>
          {seccion.subtitulo && <p className="text-sm text-theme-secondary">{seccion.subtitulo}</p>}
        </div>
        {seccion.corte && (
          <span className="rounded-full border border-theme-primary px-2.5 py-1 text-xs text-theme-muted">Corte {seccion.corte}</span>
        )}
      </header>

      {seccion.lectura && <p className="mt-3 text-sm leading-relaxed text-theme-secondary">{seccion.lectura}</p>}

      {kpis.length > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {kpis.map((k) => <TarjetaKpi key={k.clave} kpi={k} />)}
        </div>
      ) : (
        <p className="mt-4 text-sm text-theme-muted">Ningún indicador de esta sección cambió frente a la semana anterior.</p>
      )}

      {!soloCambios && seccion.series.length > 0 && (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {seccion.series.map((s) => <GraficoSerie key={s.clave} serie={s} oscuro={oscuro} />)}
        </div>
      )}

      {seccion.tableros.length > 0 && (
        <p className="mt-4 text-xs text-theme-muted">
          Resume {seccion.tableros.length} {seccion.tableros.length > 1 ? "tableros" : "tablero"}: {seccion.tableros.join(" · ")}
        </p>
      )}
    </section>
  );
}
