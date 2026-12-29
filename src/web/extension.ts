import type { OrdenPanel, RespuestaPanel } from "../tipos.js";

// El enlace "Abrir panel" de la extensión añade su identificador a la dirección.
const recibido = new URLSearchParams(location.hash.slice(1)).get("ext");
if (recibido) localStorage.setItem("extension", recibido);

export async function pedirExtension<T>(orden: OrdenPanel): Promise<T> {
  const id = localStorage.getItem("extension");
  if (!id || !globalThis.chrome?.runtime?.sendMessage) {
    throw new Error("Abre este panel desde el enlace de la extensión Talkscript, en el mismo navegador.");
  }
  const respuesta: RespuestaPanel<T> = await chrome.runtime.sendMessage(id, orden);
  if (!respuesta?.ok) throw new Error(respuesta?.error ?? "La extensión no respondió. Recárgala y vuelve a abrir el panel.");
  return respuesta.datos;
}
