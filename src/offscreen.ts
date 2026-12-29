import { leerAjustes } from "./ajustes.js";
import { Grabadora } from "./grabadora.js";
import { atenderPanel } from "./externo.js";
import { leerGrabacion } from "./db.js";
import { procesar } from "./procesar.js";
import { sincronizar } from "./sincronizar.js";
import { entrar, hayCuentas, salir, sesionActual } from "./supabase.js";
import type { Estado, EstadoResumen, Idioma, Mensaje, OrdenPanel } from "./tipos.js";

let grabadora: Grabadora | undefined;
let iniciando = false;
const procesando = new Set<string>();

function estado(): Estado {
  if (!grabadora) return { fase: "inactiva", duracionMs: 0, procesando: [...procesando] };
  return {
    procesando: [...procesando],
    fase: grabadora.pausada ? "pausada" : "grabando",
    id: grabadora.grabacion.id,
    duracionMs: grabadora.duracionMs,
    error: grabadora.error,
  };
}

async function iniciar(streamId: string, idioma: Idioma, usuario?: string): Promise<void> {
  if (grabadora || iniciando) return;
  iniciando = true;
  let pestana: MediaStream | undefined;
  let microfono: MediaStream | undefined;
  try {
    pestana = await navigator.mediaDevices.getUserMedia({
      audio: { mandatory: { chromeMediaSource: "tab", chromeMediaSourceId: streamId } },
    } as MediaStreamConstraints);
    microfono = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    });
    grabadora = await Grabadora.iniciar(pestana, microfono, idioma, usuario);
    // La pista termina si se cierra la pestaña de la reunión.
    pestana.getAudioTracks()[0].onended = () => void finalizar();
  } catch (error) {
    [pestana, microfono].forEach((s) => s?.getTracks().forEach((pista) => pista.stop()));
    throw error;
  } finally {
    iniciando = false;
  }
}

async function finalizar(): Promise<void> {
  const actual = grabadora;
  if (!actual) return;
  await actual.finalizar();
  grabadora = undefined;
  void chrome.runtime.sendMessage({ tipo: "detenida", destino: "background" });

  const { id, usuario } = actual.grabacion;
  const ajustes = leerAjustes(usuario);
  if (ajustes.automatico && ajustes.assemblyai) lanzar(id, usuario);
  else void subir(usuario);
}

// Si falla, la ventana lo reintenta y muestra el error al abrirse.
async function subir(usuario?: string): Promise<void> {
  if (hayCuentas && usuario) await sincronizar(usuario, grabadora?.grabacion.id).catch(() => {});
}

// No se espera: la ventana consulta el avance.
function lanzar(id: string, usuario?: string): void {
  if (procesando.has(id)) return;
  procesando.add(id);
  void procesar(id, usuario)
    .then(() => subir(usuario))
    .finally(() => procesando.delete(id));
}

async function atender(mensaje: Mensaje): Promise<Estado> {
  if (mensaje.tipo === "iniciar") await iniciar(mensaje.streamId!, mensaje.idioma, mensaje.usuario);
  if (mensaje.tipo === "pausar") grabadora?.pausar();
  if (mensaje.tipo === "reanudar") grabadora?.reanudar();
  if (mensaje.tipo === "finalizar") await finalizar();
  if (mensaje.tipo === "procesar") lanzar(mensaje.id, mensaje.usuario);
  return estado();
}

// Resumir desde el panel: el audio está aquí, así que el trabajo se hace en la extensión.
async function resumen(orden: Extract<OrdenPanel, { tipo: `grabacion-${string}` }>): Promise<EstadoResumen> {
  // El resultado se sube con la sesión de la extensión: tiene que ser la misma cuenta.
  if (sesionActual()?.usuario !== orden.usuario) throw new Error("Entra en la extensión con la misma cuenta del panel.");
  const guardada = await leerGrabacion(orden.id);
  const grabacion = guardada && (!guardada.usuario || guardada.usuario === orden.usuario) ? guardada : undefined;
  if (orden.tipo === "grabacion-resumir") {
    if (!grabacion) throw new Error("El audio de esta reunión no está en este navegador.");
    if (grabadora?.grabacion.id === orden.id) throw new Error("Esta reunión aún se está grabando.");
    if (!leerAjustes(orden.usuario).assemblyai) throw new Error("Guarda tu clave de AssemblyAI en Configuración.");
    lanzar(orden.id, orden.usuario);
  }
  return {
    hayAudio: Boolean(grabacion),
    procesando: procesando.has(orden.id),
    fase: grabacion?.analisis?.fase,
    error: grabacion?.analisis?.error,
  };
}

// Entrar o salir en el panel hace lo mismo aquí, con una sesión propia de la extensión.
async function sesion(orden: Extract<OrdenPanel, { tipo: `sesion-${string}` }>): Promise<void> {
  if (orden.tipo === "sesion-entrar") await entrar(orden.email, orden.password);
  else if (sesionActual()?.usuario === orden.usuario) salir();
}

function atenderOrden(orden: OrdenPanel): Promise<unknown> {
  if (orden.tipo === "sesion-entrar" || orden.tipo === "sesion-salir") return sesion(orden);
  if (orden.tipo === "grabacion-estado" || orden.tipo === "grabacion-resumir") return resumen(orden);
  return atenderPanel(orden);
}

const esDelPanel = (m: Mensaje | OrdenPanel): m is OrdenPanel => /^(config|jira|grabacion|sesion)-/.test(m.tipo);

chrome.runtime.onMessage.addListener((mensaje: (Mensaje | OrdenPanel) & { destino: string }, _remitente, responder) => {
  if (mensaje.destino !== "offscreen") return;
  if (esDelPanel(mensaje)) {
    atenderOrden(mensaje).then(
      (datos) => responder({ ok: true, datos }),
      (error: Error) => responder({ ok: false, error: error.message }),
    );
    return true;
  }
  atender(mensaje as Mensaje).then(responder, (error: Error) =>
    responder({ ...estado(), error: error.message, sinPermiso: error.name === "NotAllowedError" }),
  );
  return true;
});
