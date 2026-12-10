'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { esMensajeDatosGuardados, guardadoMasAntiguo, textoAvisoSinConexion } from '@/lib/sinConexion';

interface AvisoSinConexionProps {
  className?: string;
}

/**
 * Franja que advierte cuando no hay conexión o cuando la página muestra datos
 * guardados en el teléfono (con su fecha). El service worker avisa la fecha de
 * cada dato que entrega desde lo guardado.
 */
export default function AvisoSinConexion({ className = '' }: AvisoSinConexionProps) {
  const pathname = usePathname();
  const [enLinea, setEnLinea] = useState(true);
  const [guardadoEn, setGuardadoEn] = useState<string | null>(null);
  // El navegador no siempre reporta la pérdida de red: el service worker sí la ve.
  const [sinRed, setSinRed] = useState(false);

  useEffect(() => {
    setEnLinea(navigator.onLine);
    const conectado = () => {
      setEnLinea(true);
      setSinRed(false);
    };
    const desconectado = () => setEnLinea(false);
    window.addEventListener('online', conectado);
    window.addEventListener('offline', desconectado);
    return () => {
      window.removeEventListener('online', conectado);
      window.removeEventListener('offline', desconectado);
    };
  }, []);

  // Cada página nueva empieza sin advertencia hasta que llegue un dato guardado.
  useEffect(() => {
    setGuardadoEn(null);
    setSinRed(false);
  }, [pathname]);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const alRecibir = (evento: MessageEvent) => {
      const dato: unknown = evento.data;
      if (!esMensajeDatosGuardados(dato)) return;
      setGuardadoEn((previo) => guardadoMasAntiguo(previo, dato.guardadoEn));
      if (dato.motivo === 'sin-red') setSinRed(true);
    };
    navigator.serviceWorker.addEventListener('message', alRecibir);
    return () => navigator.serviceWorker.removeEventListener('message', alRecibir);
  }, []);

  const texto = textoAvisoSinConexion(enLinea && !sinRed, guardadoEn);
  if (!texto) return null;
  return (
    <div role="status" className={`bg-amber-500 px-3 py-1.5 text-center text-xs font-semibold text-black print:hidden ${className}`}>
      {texto}
    </div>
  );
}
