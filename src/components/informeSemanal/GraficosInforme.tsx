"use client";

import { puntosValidos, type PuntoInforme, type SerieInforme } from "@/lib/informeSemanal";

/** Rampas del PDF (validadas para claro y oscuro); el índice sale del rol «paso-N». */
const RAMPAS: Record<"claro" | "oscuro", Record<string, readonly string[]>> = {
  claro: {
    azul: ["#1e3a8a", "#1d4ed8", "#3b82f6", "#60a5fa"],
    oro: ["#78350f", "#b45309", "#d97706", "#f59e0b"],
  },
  oscuro: {
    azul: ["#1e40af", "#2563eb", "#3b82f6", "#60a5fa"],
    oro: ["#b45309", "#d97706", "#f59e0b", "#fbbf24"],
  },
};
const ESTADOS: Record<string, string> = {
  bien: "#10B981", alerta: "#F59E0B", critico: "#EF4444", neutro: "#94A3B8",
};

function colorPunto(rol: string, rampa: string, oscuro: boolean): string {
  if (ESTADOS[rol]) return ESTADOS[rol];
  const paso = rol.startsWith("paso-") ? Number(rol.split("-")[1]) : 0;
  const escala = RAMPAS[oscuro ? "oscuro" : "claro"][rampa] ?? RAMPAS.claro.azul;
  return escala[Math.max(0, Math.min(3, Number.isNaN(paso) ? 0 : paso))];
}

const ANCHO_ARCO = 10;

function Medidor({ punto, color, pista }: { punto: PuntoInforme; color: string; pista: string }) {
  const valor = Math.max(0, Math.min(100, punto.valor ?? 0));
  const radio = 42;
  const circunferencia = 2 * Math.PI * radio;
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <svg viewBox="0 0 100 100" className="h-24 w-24" role="img" aria-label={`${punto.etiqueta}: ${punto.valor_texto}`}>
        <circle cx="50" cy="50" r={radio} fill="none" strokeWidth={ANCHO_ARCO} stroke={pista} />
        <circle
          cx="50" cy="50" r={radio} fill="none" stroke={color} strokeWidth={ANCHO_ARCO} strokeLinecap="round"
          strokeDasharray={`${(valor / 100) * circunferencia} ${circunferencia}`}
          transform="rotate(-90 50 50)"
        />
        <text x="50" y="55" textAnchor="middle" className="fill-current text-[15px] font-bold">{punto.valor_texto}</text>
      </svg>
      <span className="text-xs text-theme-secondary">{punto.etiqueta}</span>
    </div>
  );
}

function BarrasHorizontales({ puntos, rampa, oscuro }: { puntos: PuntoInforme[]; rampa: string; oscuro: boolean }) {
  const maximo = Math.max(...puntos.map((p) => p.valor ?? 0), 1);
  return (
    <ul className="space-y-2">
      {puntos.map((p) => (
        <li key={p.etiqueta}>
          <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
            <span className="text-theme-secondary">{p.etiqueta}</span>
            <span className="font-semibold text-theme-primary tabular-nums">{p.valor_texto}</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-theme-tertiary">
            <div
              className="h-full rounded-full"
              style={{ width: `${((p.valor ?? 0) / maximo) * 100}%`, backgroundColor: colorPunto(p.rol, rampa, oscuro) }}
            />
          </div>
          {p.nota && <p className="mt-0.5 text-[11px] text-theme-muted">{p.nota}</p>}
        </li>
      ))}
    </ul>
  );
}

function BarraApilada({ puntos, rampa, oscuro }: { puntos: PuntoInforme[]; rampa: string; oscuro: boolean }) {
  const total = puntos.reduce((n, p) => n + (p.valor ?? 0), 0) || 1;
  return (
    <div>
      <div className="flex h-4 w-full overflow-hidden rounded-full">
        {puntos.map((p) => (
          <div
            key={p.etiqueta}
            title={`${p.etiqueta}: ${p.valor_texto}`}
            style={{ width: `${((p.valor ?? 0) / total) * 100}%`, backgroundColor: colorPunto(p.rol, rampa, oscuro) }}
          />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {puntos.map((p) => (
          <li key={p.etiqueta} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: colorPunto(p.rol, rampa, oscuro) }} />
            <span className="text-theme-secondary">{p.etiqueta}</span>
            <span className="font-semibold text-theme-primary tabular-nums">{p.valor_texto}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function GraficoSerie({ serie, oscuro }: { serie: SerieInforme; oscuro: boolean }) {
  const puntos = puntosValidos(serie);
  if (puntos.length === 0) return null;

  let cuerpo: React.ReactNode;
  if (serie.tipo === "medidores") {
    cuerpo = (
      <div className="flex flex-wrap justify-around gap-3 text-theme-primary">
        {puntos.map((p) => (
          <Medidor key={p.etiqueta} punto={p} color={colorPunto(p.rol, serie.rampa, oscuro)} pista={oscuro ? "#1E293B" : "#E6EBF2"} />
        ))}
      </div>
    );
  } else if (serie.tipo === "apilada") {
    cuerpo = <BarraApilada puntos={puntos} rampa={serie.rampa} oscuro={oscuro} />;
  } else {
    cuerpo = <BarrasHorizontales puntos={puntos} rampa={serie.rampa} oscuro={oscuro} />;
  }

  return (
    <div className="rounded-xl border border-theme-primary bg-theme-primary p-4">
      <h4 className="mb-3 text-sm font-semibold text-theme-primary">{serie.titulo}</h4>
      {cuerpo}
      {serie.nota && <p className="mt-3 text-xs text-theme-muted">{serie.nota}</p>}
    </div>
  );
}
