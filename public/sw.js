/*
 * Service worker del Portal Dirección de Energía (PWA y app EnergIA).
 *
 * Uso sin conexión (desde dic-2026). Con conexión todo sale de la red, como
 * antes; lo guardado solo se usa cuando la red falla:
 *   - /_next/static/ (archivos con huella en el nombre, inmutables), /icons/ y
 *     los mapas .geojson: caché primero.
 *   - Navegación (HTML): red primero; cada página que llega bien se guarda.
 *     Sin red se entrega la última versión guardada de esa página y, si no la
 *     hay, /offline.html. Con red NUNCA se sirve HTML guardado: así no se
 *     repite el portal en blanco por mezclar HTML viejo con recursos nuevos.
 *   - Datos GET de /api/ en JSON: red primero; cada respuesta buena se guarda
 *     con su fecha. Sin red (o con el backend caído, 5xx) se entrega la
 *     guardada y se avisa a la página la fecha, para que muestre el aviso.
 *   - Asistente, voz, salud, POST y lo que no sea JSON (PDF, Excel, Word,
 *     audio): siempre a la red, nunca se guardan.
 * Al cambiar VERSION se descartan las cachés anteriores.
 */
const VERSION = 'v3';
const CACHE_ESTATICOS = `mme-estaticos-${VERSION}`;
const CACHE_PAGINAS = `mme-paginas-${VERSION}`;
const CACHE_DATOS = `mme-datos-${VERSION}`;
const CACHES_VIGENTES = [CACHE_ESTATICOS, CACHE_PAGINAS, CACHE_DATOS];
const PAGINA_SIN_CONEXION = '/offline.html';
const PRECACHE = [PAGINA_SIN_CONEXION, '/icons/icon-192.png'];
const MAX_ESTATICOS = 800;
const MAX_PAGINAS = 60;
const MAX_DATOS = 400;
const MAX_BYTES_DATO = 8 * 1024 * 1024;
const CABECERA_GUARDADO = 'X-MME-Guardado-En';
const MENSAJE_DATOS_GUARDADOS = 'mme-datos-guardados';
const API_SIN_CACHE = ['/api/asistente', '/api/voz', '/api/health'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_ESTATICOS).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((claves) =>
        Promise.all(
          claves
            .filter((c) => c.startsWith('mme-') && !CACHES_VIGENTES.includes(c))
            .map((c) => caches.delete(c)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function esEstatico(url) {
  return (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.endsWith('.geojson')
  );
}

function esDatoGuardable(url) {
  return url.pathname.startsWith('/api/') && !API_SIN_CACHE.some((p) => url.pathname.startsWith(p));
}

/** La misma página con o sin barra final y sin parámetros de consulta. */
function clavePagina(urlTexto) {
  const url = new URL(urlTexto);
  const ruta = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
  return `${url.origin}${ruta}`;
}

async function recortar(nombreCache, maximo) {
  const cache = await caches.open(nombreCache);
  const claves = await cache.keys();
  if (claves.length <= maximo) return;
  await Promise.all(claves.slice(0, claves.length - maximo).map((k) => cache.delete(k)));
}

async function guardar(nombreCache, clave, respuesta, maximo) {
  const cache = await caches.open(nombreCache);
  await cache.put(clave, respuesta);
  await recortar(nombreCache, maximo);
}

async function cachePrimero(event) {
  const cache = await caches.open(CACHE_ESTATICOS);
  const guardado = await cache.match(event.request);
  if (guardado) return guardado;
  const respuesta = await fetch(event.request);
  if (respuesta.ok) {
    event.waitUntil(guardar(CACHE_ESTATICOS, event.request, respuesta.clone(), MAX_ESTATICOS));
  }
  return respuesta;
}

async function navegar(event) {
  const clave = clavePagina(event.request.url);
  try {
    const respuesta = await fetch(event.request);
    const esHtml = (respuesta.headers.get('content-type') || '').includes('text/html');
    if (respuesta.ok && esHtml) {
      event.waitUntil(guardar(CACHE_PAGINAS, clave, respuesta.clone(), MAX_PAGINAS));
    }
    return respuesta;
  } catch (error) {
    const pagina = await caches.match(clave, { cacheName: CACHE_PAGINAS });
    if (pagina) return pagina;
    const sinConexion = await caches.match(PAGINA_SIN_CONEXION, { cacheName: CACHE_ESTATICOS });
    return sinConexion ?? Response.error();
  }
}

async function avisarDatosGuardados(respuesta, motivo) {
  const guardadoEn = respuesta.headers.get(CABECERA_GUARDADO);
  const clientes = await self.clients.matchAll({ type: 'window' });
  clientes.forEach((cliente) => cliente.postMessage({ tipo: MENSAJE_DATOS_GUARDADOS, guardadoEn, motivo }));
}

/** motivo: 'sin-red' (la petición no salió) o 'servidor' (el backend respondió 5xx). */
async function respaldoDeDatos(event, motivo) {
  const guardado = await caches.match(event.request, { cacheName: CACHE_DATOS });
  if (guardado) event.waitUntil(avisarDatosGuardados(guardado, motivo));
  return guardado;
}

async function guardarDato(request, respuesta) {
  const cuerpo = await respuesta.blob();
  if (cuerpo.size > MAX_BYTES_DATO) return;
  const cabeceras = new Headers(respuesta.headers);
  cabeceras.set(CABECERA_GUARDADO, new Date().toISOString());
  const copia = new Response(cuerpo, { status: respuesta.status, statusText: respuesta.statusText, headers: cabeceras });
  await guardar(CACHE_DATOS, request, copia, MAX_DATOS);
}

async function datosRedPrimero(event) {
  let respuesta;
  try {
    respuesta = await fetch(event.request);
  } catch (error) {
    const guardado = await respaldoDeDatos(event, 'sin-red');
    if (guardado) return guardado;
    throw error;
  }
  if (respuesta.status >= 500) {
    const guardado = await respaldoDeDatos(event, 'servidor');
    return guardado ?? respuesta;
  }
  const esJson = (respuesta.headers.get('content-type') || '').includes('application/json');
  if (respuesta.ok && esJson) {
    event.waitUntil(guardarDato(event.request, respuesta.clone()));
  }
  return respuesta;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(navegar(event));
    return;
  }
  if (esEstatico(url)) {
    event.respondWith(cachePrimero(event));
    return;
  }
  if (esDatoGuardable(url)) {
    event.respondWith(datosRedPrimero(event));
  }
});
