import { sesionActual } from "../supabase.js";
import type { EstadoResumen } from "../tipos.js";
import { pedirExtension } from "./extension.js";
import { t as tr } from "../prefs.js";

function nodo<K extends keyof HTMLElementTagNameMap>(etiqueta: K, texto = "") {
  const elemento = document.createElement(etiqueta);
  elemento.textContent = texto;
  return elemento;
}

// Bloque de una reunión sin resumen: lo pide a la extensión y sigue el avance.
export function pedirResumen(id: string, alTerminar: () => void): HTMLElement {
  const caja = nodo("section");
  caja.className = "resumir";
  const boton = nodo("button", tr("Transcribir y resumir"));
  boton.className = "principal";
  boton.disabled = true;
  const estado = nodo("p", tr("Buscando la grabación…"));
  estado.setAttribute("role", "status");
  caja.append(nodo("p", tr("Esta reunión aún no tiene resumen. Se genera con el audio guardado en la extensión y se cobra en tu cuenta de AssemblyAI.")), boton, estado);
  let pedido = false;

  const consultar = async (tipo: "grabacion-estado" | "grabacion-resumir") => {
    try {
      const e = await pedirExtension<EstadoResumen>({ tipo, id, usuario: sesionActual()!.usuario });
      if (!caja.isConnected) return;
      boton.disabled = e.procesando || !e.hayAudio;
      boton.textContent = tr(e.error && !e.procesando ? "Reintentar" : "Transcribir y resumir");
      if (!e.hayAudio) estado.textContent = tr("El audio de esta reunión no está en este navegador.");
      else if (e.procesando) {
        pedido = true;
        estado.textContent = tr(e.fase === "resumiendo" ? "Resumiendo…" : "Transcribiendo… puede tardar unos minutos.");
        setTimeout(() => caja.isConnected && void consultar("grabacion-estado"), 3000);
      } else if (e.fase === "listo" && pedido) alTerminar();
      else if (e.fase === "listo") estado.textContent = tr("El resumen ya está hecho. Pulsa Actualizar.");
      else estado.textContent = tr(e.error ?? "");
    } catch (error) {
      estado.textContent = tr((error as Error).message);
      boton.disabled = false;
    }
  };

  boton.onclick = () => {
    pedido = true;
    boton.disabled = true;
    estado.textContent = tr("Enviando a la extensión…");
    void consultar("grabacion-resumir");
  };
  // La caja aún no está en la página cuando se crea.
  setTimeout(() => void consultar("grabacion-estado"));
  return caja;
}
