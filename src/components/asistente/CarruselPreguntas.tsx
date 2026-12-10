"use client";

import { useEffect, useState } from "react";

/** Segundos que tarda en pasar cada pregunta; fija la velocidad sin importar cuántas haya.
 *  14 s da un avance lento (unos 25 px por segundo en el teléfono) que se puede leer sin perseguirlo. */
const SEGUNDOS_POR_PREGUNTA = 14;
/** Desfase del brillo entre preguntas vecinas, para que no destellen todas a la vez. */
const DESFASE_BRILLO_S = 1.3;

function barajar<T>(lista: readonly T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

interface FilaProps {
  preguntas: string[];
  inversa: boolean;
  onElegir: (pregunta: string) => void;
}

/**
 * Una fila que se desplaza sin fin: la lista va dos veces seguida y la pista se
 * mueve la mitad de su ancho, así el final empalma con el principio sin salto.
 */
function Fila({ preguntas, inversa, onElegir }: FilaProps) {
  const duracion = `${Math.max(20, preguntas.length * SEGUNDOS_POR_PREGUNTA)}s`;
  return (
    <div className="carrusel-mascara overflow-hidden px-1 py-3">
      <div
        className={`carrusel-pista flex w-max gap-3 ${inversa ? "carrusel-inversa" : ""}`}
        style={{ animationDuration: duracion }}
      >
        {[0, 1].map((copia) =>
          preguntas.map((p, i) => (
            <button
              key={`${copia}-${p}`}
              type="button"
              onClick={() => onElegir(p)}
              aria-hidden={copia === 1}
              tabIndex={copia === 1 ? -1 : 0}
              style={{ animationDelay: `-${i * DESFASE_BRILLO_S}s` }}
              className="pregunta-dorada shrink-0 whitespace-nowrap rounded-full px-4 py-2.5 text-sm text-theme-secondary hover:text-theme-primary"
            >
              {p}
            </button>
          )),
        )}
      </div>
    </div>
  );
}

interface Props {
  preguntas: readonly string[];
  onElegir: (pregunta: string) => void;
}

/**
 * Preguntas de ejemplo en dos filas que circulan en sentidos opuestos.
 * El orden se baraja en cada visita. Con «reducir movimiento» activo en el
 * dispositivo, las filas quedan quietas (lo resuelve la hoja de estilos).
 */
export function CarruselPreguntas({ preguntas, onElegir }: Props) {
  // Primer render en el orden original (igual en servidor y cliente); se baraja ya montado.
  const [orden, setOrden] = useState<string[]>(() => [...preguntas]);
  useEffect(() => {
    setOrden(barajar(preguntas));
  }, [preguntas]);

  const mitad = Math.ceil(orden.length / 2);
  return (
    <div className="relative isolate w-full max-w-3xl" aria-label="Preguntas sugeridas">
      {/* Nube dorada radial detrás de las preguntas: más intensa al centro y difuminada hacia los bordes. */}
      <div aria-hidden className="nube-dorada pointer-events-none absolute -inset-x-6 -inset-y-16 -z-10" />
      <Fila preguntas={orden.slice(0, mitad)} inversa={false} onElegir={onElegir} />
      <Fila preguntas={orden.slice(mitad)} inversa onElegir={onElegir} />
    </div>
  );
}
