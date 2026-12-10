'use client';

import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { visibleNavItems } from '@/lib/navegacionPortal';
import { CLAVE_ULTIMA_PRECARGA, rutasPrecarga, tocaPrecargar } from '@/lib/sinConexion';

const ESPERA_INICIAL_MS = 8000;
const ESPERA_DATOS_MS = 8000;
const TIEMPO_MAXIMO_PAGINA_MS = 30000;

function esAppInstalada(): boolean {
  const iosInstalado = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Capacitor.isNativePlatform() || iosInstalado || window.matchMedia('(display-mode: standalone)').matches;
}

/** Abre una página en un marco oculto para que el service worker guarde su HTML, recursos y datos. */
function visitar(ruta: string): Promise<void> {
  return new Promise((resolver) => {
    const marco = document.createElement('iframe');
    marco.src = ruta;
    marco.title = 'Precarga sin conexión';
    marco.tabIndex = -1;
    marco.setAttribute('aria-hidden', 'true');
    marco.style.cssText = 'position:fixed;left:-10000px;top:0;width:390px;height:844px;border:0;opacity:0;pointer-events:none;';
    let terminado = false;
    const terminar = () => {
      if (terminado) return;
      terminado = true;
      clearTimeout(limite);
      marco.remove();
      resolver();
    };
    const limite = setTimeout(terminar, TIEMPO_MAXIMO_PAGINA_MS);
    marco.addEventListener('load', () => setTimeout(terminar, ESPERA_DATOS_MS));
    document.body.appendChild(marco);
  });
}

/**
 * En la app instalada (Android o iPhone) descarga en segundo plano todos los
 * tableros del menú, como mucho cada 12 horas, para poder verlos sin conexión.
 * En el navegador de escritorio no hace nada: allí solo se guarda lo visitado.
 */
export default function PrecargaSinConexion() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || window.self !== window.top) return;
    if (!('serviceWorker' in navigator) || !esAppInstalada()) return;
    const conexion = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conexion?.saveData) return;

    let cancelado = false;
    const temporizador = setTimeout(async () => {
      if (!navigator.onLine || !tocaPrecargar(localStorage.getItem(CLAVE_ULTIMA_PRECARGA), new Date())) return;
      await navigator.serviceWorker.ready;
      for (const ruta of rutasPrecarga(visibleNavItems)) {
        if (cancelado || !navigator.onLine) return;
        await visitar(ruta);
      }
      if (!cancelado) localStorage.setItem(CLAVE_ULTIMA_PRECARGA, new Date().toISOString());
    }, ESPERA_INICIAL_MS);
    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, []);

  return null;
}
