import { actualizarGrabacion, listarGrabaciones } from "./db.js";
import { sesionActual, subirReunion } from "./supabase.js";

// La ventana y el proceso de fondo pueden sincronizar a la vez: el candado evita tareas duplicadas.
export async function sincronizar(usuario: string, enCurso?: string): Promise<void> {
  await navigator.locks.request("acta-sincronizar", async () => {
    if (sesionActual()?.usuario !== usuario) return;
    const pendientes = (await listarGrabaciones()).filter(
      (g) => !g.sincronizada && g.id !== enCurso && (!g.usuario || g.usuario === usuario),
    );
    for (const g of pendientes) {
      await subirReunion(g);
      await actualizarGrabacion(g.id, (actual) => ({
        ...actual,
        usuario,
        // Si mientras tanto cambió el análisis, queda pendiente de subir otra vez.
        sincronizada: actual.analisis?.fase === g.analisis?.fase,
      }));
    }
  });
}
