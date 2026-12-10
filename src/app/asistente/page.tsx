"use client";

import { CarruselPreguntas } from "@/components/asistente/CarruselPreguntas";
import { useState, useRef, useEffect, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
import {
  ArrowUpIcon, MicrophoneIcon, PaperClipIcon, SparklesIcon,
} from "@heroicons/react/24/outline";
import { useAsistenteVoz } from "@/hooks/useAsistenteVoz";
import { useTheme } from "@/providers/ThemeProvider";
import {
  useAsistenteChat,
  nombreHumanoTool,
  MIME_TYPES_PERMITIDOS,
} from "@/hooks/useAsistenteChat";
import { Burbuja } from "@/components/asistente/Burbuja";
import { SECTION_PROMPTS } from "@/lib/asistenteSecciones";
import { EVENTO_NUEVO_CHAT } from "@/lib/navegacionMovil";
import { useAlturaTeclado } from "@/hooks/useAlturaTeclado";
import {
  EVENTO_ABRIR_CHAT, EVENTO_HISTORIAL, cargarEstado, crearId, guardarConversacion, guardarEstado,
  type MensajeGuardado,
} from "@/lib/historialChats";

const ALTO_MAX_CAMPO_PX = 128;

/**
 * Preguntas del carrusel. Cada una se probó contra el asistente antes de
 * incluirla: una sugerencia que no sabe responder es peor que ninguna.
 */
const PREGUNTAS_SUGERIDAS = [
  "¿Cuántas comunidades energéticas hay en el Chocó?",
  "¿Cuáles son los contratos OR con mayor riesgo de atraso?",
  "¿Qué se reportó en el seguimiento de Comunidades Energéticas?",
  "¿Cómo está la generación eléctrica del sistema hoy?",
  "¿Cuál es el nivel actual de los embalses?",
  "¿Cómo está el precio de bolsa hoy?",
  "¿Cómo está la demanda de energía del sistema?",
  "¿Qué anomalías se han detectado en el sector?",
  "¿Cuál es la proyección de los embalses para las próximas semanas?",
  "¿Cuál es el déficit histórico de subsidios?",
  "¿Cómo va la validación de cuentas de subsidios?",
  "¿Cuál es la ejecución del presupuesto de la Dirección de Energía?",
  "¿Cuántos contratos supervisados hay por estado?",
  "¿Cómo va el avance de Colombia Solar?",
  "¿Qué proyectos de Fenoge están en seguimiento?",
  "¿Cuál es el costo unitario de la energía este mes?",
  "¿Cuáles son las noticias recientes del sector energético?",
  "¿Cuánta capacidad instalada tienen las comunidades energéticas?",
] as const;

export default function AsistentePage() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const {
    mensajes, enviando, herramientaActiva,
    archivo, errorArchivo, fileInputRef,
    seleccionarArchivo, setArchivo,
    enviar, regenerar, enviarFeedback, reiniciar, cargar,
  } = useAsistenteChat();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const campoRef = useRef<HTMLTextAreaElement>(null);
  const voz = useAsistenteVoz();
  const alturaTeclado = useAlturaTeclado();
  // Conversación en curso dentro del historial guardado en este dispositivo.
  const conversacionId = useRef<string | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [mensajes, alturaTeclado]);

  // «Nuevo chat» de la barra superior y del cajón móvil.
  const nuevoChat = useCallback(() => {
    conversacionId.current = null;
    reiniciar();
  }, [reiniciar]);
  useEffect(() => {
    window.addEventListener(EVENTO_NUEVO_CHAT, nuevoChat);
    return () => window.removeEventListener(EVENTO_NUEVO_CHAT, nuevoChat);
  }, [nuevoChat]);

  // Abrir un chat del historial (desde el cajón, o con ?chat=<id> al llegar desde otra página).
  const abrirGuardado = useCallback((id: string) => {
    const guardado = cargarEstado().conversaciones.find((c) => c.id === id);
    if (!guardado) return;
    conversacionId.current = guardado.id;
    cargar(guardado.mensajes);
  }, [cargar]);
  useEffect(() => {
    const alAbrir = (e: Event) => abrirGuardado(String((e as CustomEvent).detail));
    window.addEventListener(EVENTO_ABRIR_CHAT, alAbrir);
    const id = new URLSearchParams(window.location.search).get("chat");
    if (id) {
      abrirGuardado(id);
      window.history.replaceState(null, "", window.location.pathname);
    }
    return () => window.removeEventListener(EVENTO_ABRIR_CHAT, alAbrir);
  }, [abrirGuardado]);

  // Guarda la conversación en el historial al terminar cada respuesta.
  useEffect(() => {
    if (enviando || !mensajes.some((m) => m.role === "user")) return;
    const id = conversacionId.current ?? (conversacionId.current = crearId());
    const guardables: MensajeGuardado[] = mensajes.map((m) => ({
      role: m.role, content: m.content, nombreArchivo: m.nombreArchivo,
      toolsUsadas: m.toolsUsadas, turnoId: m.turnoId, feedbackDado: m.feedbackDado,
    }));
    guardarEstado(guardarConversacion(cargarEstado(), { id, mensajes: guardables }, Date.now()));
    window.dispatchEvent(new Event(EVENTO_HISTORIAL));
  }, [mensajes, enviando]);

  const ajustarAlto = useCallback(() => {
    const campo = campoRef.current;
    if (!campo) return;
    campo.style.height = "auto";
    campo.style.height = `${Math.min(campo.scrollHeight, ALTO_MAX_CAMPO_PX)}px`;
  }, []);

  const enviarTexto = useCallback(
    async (texto: string) => {
      setInput("");
      requestAnimationFrame(ajustarAlto);
      await enviar(texto);
    },
    [enviar, ajustarAlto]
  );

  return (
    <div
      className="h-dvh flex bg-theme-primary pt-[var(--topbar-h)] md:pt-24"
      style={alturaTeclado ? { paddingBottom: alturaTeclado } : undefined}
    >
      {/* ── Barra lateral permanente — mismos accesos a secciones que el drawer del
          portal, siempre visibles para aprovechar el ancho disponible en esta página ── */}
      <aside className="hidden lg:flex w-72 shrink-0 flex-col gap-2 border-r border-theme-card px-4 py-6 overflow-y-auto">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-theme-muted px-1 mb-1">
          Secciones del portal
        </p>
        {SECTION_PROMPTS.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => enviarTexto(s.prompt)}
            disabled={enviando}
            className="flex items-start gap-2.5 text-left px-3 py-2.5 rounded-xl bg-theme-secondary border border-theme-card hover:border-amber-500/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <s.icon className="w-4 h-4 text-gold shrink-0 mt-0.5" />
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-theme-primary leading-tight">{s.label}</span>
              <span className="block text-[10px] text-theme-muted leading-snug mt-0.5">{s.description}</span>
            </span>
          </button>
        ))}
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
      <div ref={scrollRef} className="flex flex-1 flex-col overflow-y-auto px-4 sm:px-6 lg:px-8">
        {/* Sin mensajes, la bienvenida queda centrada en el alto disponible (my-auto). */}
        <div className={`mx-auto w-full max-w-3xl shrink-0 space-y-4 py-6 ${mensajes.length === 0 ? "my-auto" : ""}`}>
          {mensajes.length === 0 && (
            <div className="flex flex-col items-center px-1 py-4 text-center md:py-10">
              <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[var(--color-gold)] to-[var(--color-gold-light)] shadow-lg">
                <SparklesIcon className="h-7 w-7 text-[#2A2826]" />
              </div>
              <h1 className="mb-2 text-2xl font-semibold text-theme-primary">¿En qué puedo ayudarle?</h1>
              <p className="mb-8 max-w-sm text-sm leading-relaxed text-theme-muted">
                EnergIA, el asistente de la Dirección de Energía. Consulte datos reales de comunidades
                energéticas, contratos, subsidios y sector eléctrico.
              </p>
              <CarruselPreguntas preguntas={PREGUNTAS_SUGERIDAS} onElegir={enviarTexto} />
            </div>
          )}

          <AnimatePresence initial={false}>
            {mensajes.map((m, i) => (
              <Burbuja
                key={i}
                mensaje={m}
                isDark={isDark}
                mostrarFeedback={
                  m.role === "assistant" && !!m.content && (i < mensajes.length - 1 || !enviando)
                }
                onFeedback={(util) => enviarFeedback(i, util)}
                onRegenerar={() => regenerar(i)}
              />
            ))}
          </AnimatePresence>

          {herramientaActiva && (
            <div className="flex items-center gap-1.5 text-xs text-gold pl-1 animate-pulse-gold">
              <span>✨</span>
              <span>{nombreHumanoTool(herramientaActiva)}</span>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-theme-card bg-theme-primary px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 md:py-4 lg:px-8">
        <div className="max-w-3xl mx-auto">
          {(archivo || errorArchivo) && (
            <div className="mb-2 flex items-center gap-2">
              {archivo && (
                <div className="inline-flex items-center gap-2 text-xs bg-dash-chip border border-theme-card rounded-lg px-3 py-1.5">
                  <span className="inline-flex items-center gap-1 text-theme-secondary"><PaperClipIcon className="h-4 w-4" />{archivo.nombre}</span>
                  <button
                    type="button"
                    onClick={() => setArchivo(null)}
                    className="text-theme-muted hover:text-theme-primary"
                    aria-label="Quitar archivo"
                  >
                    ✕
                  </button>
                </div>
              )}
              {errorArchivo && <span className="text-xs text-red-400">{errorArchivo}</span>}
            </div>
          )}

          {voz.error && <div className="mb-2 text-xs text-red-400">{voz.error}</div>}

          {voz.estado !== "inactivo" ? (
            <div className="flex items-center justify-between gap-4 bg-dash-chip border border-amber-500/30 rounded-xl px-4 py-3">
              <div className="flex items-center gap-3">
                <span
                  className={`w-3 h-3 rounded-full ${
                    voz.estado === "respondiendo" ? "bg-amber-500 animate-pulse" : "bg-green-500 animate-pulse"
                  }`}
                />
                <span className="text-sm text-theme-primary">
                  {voz.estado === "conectando" && "Conectando…"}
                  {voz.estado === "escuchando" && "Escuchando…"}
                  {voz.estado === "respondiendo" && "Respondiendo…"}
                </span>
              </div>
              <button
                type="button"
                onClick={voz.detener}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 transition-colors"
              >
                Colgar
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                enviarTexto(input);
              }}
              className="flex items-end gap-1 bg-dash-chip border border-theme-card rounded-3xl pl-1.5 pr-1.5 py-1.5 shadow-sm focus-within:border-amber-500/50 transition-colors"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={MIME_TYPES_PERMITIDOS.join(",")}
                className="hidden"
                onChange={(e) => seleccionarArchivo(e.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={enviando}
                title="Adjuntar imagen o PDF"
                className="shrink-0 h-11 w-11 md:h-9 md:w-9 flex items-center justify-center rounded-full text-theme-secondary hover:bg-theme-hover disabled:opacity-40 transition-colors"
                aria-label="Adjuntar imagen o PDF"
              >
                <PaperClipIcon className="h-5 w-5" />
              </button>
              <textarea
                ref={campoRef}
                value={input}
                onChange={(e) => { setInput(e.target.value); ajustarAlto(); }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    enviarTexto(input);
                  }
                }}
                onPaste={(e) => {
                  const item = Array.from(e.clipboardData.items).find((it) =>
                    it.type.startsWith("image/")
                  );
                  if (!item) return;
                  e.preventDefault();
                  seleccionarArchivo(item.getAsFile());
                }}
                placeholder="Pregunte aquí…"
                rows={1}
                disabled={enviando}
                className="flex-1 resize-none bg-transparent border-none px-2 py-2.5 text-base md:py-1.5 md:text-sm text-theme-primary placeholder:text-theme-muted focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={voz.iniciar}
                disabled={enviando}
                title="Hablar con el asistente"
                className="shrink-0 h-11 w-11 md:h-9 md:w-9 flex items-center justify-center rounded-full text-theme-secondary hover:bg-theme-hover disabled:opacity-40 transition-colors"
                aria-label="Hablar con el asistente"
              >
                <MicrophoneIcon className="h-5 w-5" />
              </button>
              <button
                type="submit"
                disabled={enviando || (!input.trim() && !archivo)}
                className="shrink-0 h-11 w-11 md:h-9 md:w-9 flex items-center justify-center rounded-full bg-amber-500 text-black hover:bg-amber-400 disabled:opacity-30 transition-colors"
                aria-label="Enviar"
              >
                {enviando ? <span aria-hidden="true">…</span> : <ArrowUpIcon className="h-5 w-5" />}
              </button>
            </form>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
