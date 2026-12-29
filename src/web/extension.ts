import type { OrdenPanel, RespuestaPanel } from "../tipos.js";

// Fijo gracias a la "key" del manifiesto. No se toma de la dirección: por aquí viaja la contraseña
// al iniciar sesión, y un enlace manipulado podría apuntar a otra extensión.
const EXTENSION = "cdhhlcajmiebohnlpclaijfkbefnlefk";

export async function pedirExtension<T>(orden: OrdenPanel): Promise<T> {
  let respuesta: RespuestaPanel<T>;
  try {
    respuesta = await chrome.runtime.sendMessage(EXTENSION, orden);
  } catch {
    throw new Error("Instala o recarga la extensión Talkscript en este navegador.");
  }
  if (!respuesta?.ok) throw new Error(respuesta?.error ?? "La extensión no respondió. Recárgala y vuelve a abrir el panel.");
  return respuesta.datos;
}
