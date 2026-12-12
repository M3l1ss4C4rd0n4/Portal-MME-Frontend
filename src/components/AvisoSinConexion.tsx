'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { esMensajeDatosGuardados, guardadoMasAntiguo, textoAvisoSinConexion } from '@/lib/sinConexion';

interface AvisoSinConexionProps {
  className?: string;
  /** En la barra móvil: reserva su alto para que no tape el inicio de la página. */
  reservarAlto?: boolean;
}

const CLASE_RESERVA = 'mme-aviso-sin-conexion';

function suscribirConexion(alCambiar: () => void) {
  window.addEventListener('online', alCambiar);
  window.addEventListener('offline', alCambiar);
  return () => {
    window.removeEventListener('online', alCambiar);
    window.removeEventListener('offline', alCambiar);
  };
}

function leerConexion() {
  return navigator.onLine;
}

function leerConexionEnServidor() {
  return true;
}

function Aviso({ className = '', reservarAlto = false }: AvisoSinConexionProps) {
  // El navegador no siempre reporta la pérdida de red: el service worker sí la ve.
  const enLinea = useSyncExternalStore(suscribirConexion, leerConexion, leerConexionEnServidor);
  const [guardadoEn, setGuardadoEn] = useState<string | null>(null);
  const [sinRed, setSinRed] = useState(false);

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

  // Al recuperar la conexión se olvida la marca que dejó el service worker.
  useEffect(() => {
    const alConectar = () => setSinRed(false);
    window.addEventListener('online', alConectar);
    return () => window.removeEventListener('online', alConectar);
  }, []);

  const texto = textoAvisoSinConexion(enLinea && !sinRed, guardadoEn);

  useEffect(() => {
    if (!reservarAlto) return;
    document.documentElement.classList.toggle(CLASE_RESERVA, Boolean(texto));
    return () => document.documentElement.classList.remove(CLASE_RESERVA);
  }, [reservarAlto, texto]);

  if (!texto) return null;
  return (
    <div role="status" className={`h-7 truncate whitespace-nowrap bg-amber-500 px-3 text-center text-xs font-semibold leading-7 text-black print:hidden ${className}`}>
      {texto}
    </div>
  );
}

export default function AvisoSinConexion(props: AvisoSinConexionProps) {
  const pathname = usePathname();
  // Cada página nueva empieza sin advertencia: la clave remonta el aviso y
  // reinicia su estado, en vez de limpiarlo con un efecto.
  return <Aviso key={pathname} {...props} />;
}
