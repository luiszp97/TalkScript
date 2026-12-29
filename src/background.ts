import { PANEL_URL } from "./config.js";
import type { Estado, Mensaje, OrdenPanel } from "./tipos.js";

const inactiva: Estado = { fase: "inactiva", duracionMs: 0 };

// La insignia recuerda que se está grabando aunque la ventana esté cerrada.
function marcar({ fase }: Estado): void {
  void chrome.action.setBadgeText({ text: { inactiva: "", grabando: "REC", pausada: "II" }[fase] });
  void chrome.action.setBadgeBackgroundColor({ color: "#c0392b" });
}

const abrirFondo = () =>
  chrome.offscreen.createDocument({
    url: "offscreen.html",
    reasons: [chrome.offscreen.Reason.USER_MEDIA],
    justification: "Grabar la reunión y procesar su audio",
  });

async function reenviar(mensaje: Mensaje): Promise<Estado> {
  if (!(await chrome.offscreen.hasDocument())) {
    if (mensaje.tipo !== "iniciar" && mensaje.tipo !== "procesar") return inactiva;
    await abrirFondo();
  }
  if (mensaje.tipo === "iniciar") {
    try {
      // Sin indicar pestaña se captura la activa, autorizada al abrir la ventana.
      mensaje.streamId = await chrome.tabCapture.getMediaStreamId({});
    } catch {
      return { ...inactiva, error: "Abre la ventana de Talkscript desde la pestaña de la reunión y vuelve a grabar." };
    }
  }
  const estado: Estado = await chrome.runtime.sendMessage({ ...mensaje, destino: "offscreen" });
  if (estado.sinPermiso) await chrome.tabs.create({ url: "permiso.html" });
  return estado;
}

chrome.runtime.onMessage.addListener((mensaje: Mensaje, _remitente, responder) => {
  if (mensaje.destino !== "background") return;
  if (mensaje.tipo === "detenida") {
    marcar(inactiva);
    return;
  }
  reenviar(mensaje)
    .catch((error: Error) => ({ ...inactiva, error: error.message }))
    .then((estado) => {
      marcar(estado);
      responder(estado);
    });
  return true;
});

// Solo se atiende al panel. Las claves nunca salen de la extensión.
chrome.runtime.onMessageExternal.addListener((orden: OrdenPanel, remitente, responder) => {
  if (!PANEL_URL || remitente.origin !== new URL(PANEL_URL).origin) return;
  if (!/^(config|jira|grabacion|sesion)-/.test(orden.tipo)) return;
  void (async () => {
    if (!(await chrome.offscreen.hasDocument())) await abrirFondo();
    return chrome.runtime.sendMessage({ ...orden, destino: "offscreen" });
  })().then(responder, (error: Error) => responder({ ok: false, error: error.message }));
  return true;
});
