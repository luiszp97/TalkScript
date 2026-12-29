import { leerAjustes } from "./ajustes.js";
import { actualizarGrabacion, leerAudio, leerGrabacion } from "./db.js";
import { analizar, esperarTranscripcion, pedirTranscripcion } from "./ia.js";
import type { Analisis } from "./tipos.js";

export async function procesar(id: string, usuario?: string): Promise<void> {
  const anotar = (cambios: Partial<Analisis>) =>
    actualizarGrabacion(id, (g) => ({ ...g, analisis: { fase: "transcribiendo", ...g.analisis, ...cambios } }));
  try {
    const grabacion = await leerGrabacion(id);
    if (!grabacion) return;
    const ajustes = leerAjustes(usuario);
    let transcripcion = grabacion.analisis?.transcripcion;

    if (!transcripcion) {
      await anotar({ fase: "transcribiendo", error: undefined });
      // Guardar el identificador evita pagar dos veces si algo se interrumpe.
      let pedido = grabacion.analisis?.pedido;
      if (!pedido) {
        pedido = await pedirTranscripcion(await leerAudio(id), ajustes.assemblyai);
        await anotar({ pedido });
      }
      const salida = await esperarTranscripcion(pedido, ajustes.assemblyai);
      if ("fallo" in salida) {
        await anotar({ pedido: undefined });
        throw new Error(salida.fallo);
      }
      if (salida.length === 0) throw new Error("No se detectó voz en la grabación.");
      transcripcion = salida;
    }

    await anotar({ fase: "resumiendo", transcripcion, error: undefined });
    const resultado = await analizar(transcripcion, grabacion.idioma, grabacion.inicio, ajustes.assemblyai, ajustes.modelo);
    await actualizarGrabacion(id, (g) => ({
      ...g,
      sincronizada: false,
      analisis: { fase: "listo", transcripcion, resultado, modelo: ajustes.modelo },
    }));
  } catch (error) {
    await anotar({ fase: "error", error: (error as Error).message });
  }
}
