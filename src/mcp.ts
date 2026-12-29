// Cliente MCP mínimo sobre HTTP: JSON-RPC, con respuestas en JSON o en eventos (SSE).
// El servidor rechazó la acción (no es un fallo de red): se puede reintentar sin riesgo de duplicar.
export class ErrorHerramienta extends Error {}

export interface Herramienta {
  name: string;
  inputSchema: unknown;
}

export async function conectar(url: string, autorizacion: string) {
  let sesion: string | null = null;
  let id = 0;

  async function enviar(method: string, params?: object, notificacion = false) {
    const peticion = { jsonrpc: "2.0", method, params, ...(!notificacion && { id: ++id }) };
    const respuesta = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: autorizacion,
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        ...(sesion && { "Mcp-Session-Id": sesion }),
      },
      body: JSON.stringify(peticion),
    });
    sesion = respuesta.headers.get("Mcp-Session-Id") ?? sesion;
    const texto = await respuesta.text();
    if (!respuesta.ok) throw new Error(`Error ${respuesta.status}: ${texto.slice(0, 300)}`);
    if (notificacion) return undefined;

    const mensajes = respuesta.headers.get("Content-Type")?.includes("text/event-stream")
      ? texto.split("\n").filter((l) => l.startsWith("data:")).map((l) => JSON.parse(l.slice(5)))
      : [JSON.parse(texto)];
    const mensaje = mensajes.find((m) => m.id === peticion.id);
    if (!mensaje) throw new Error("El servidor no respondió a la petición.");
    if (mensaje.error) throw new Error(mensaje.error.message);
    return mensaje.result;
  }

  await enviar("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "acta", version: "0.1.0" },
  });
  await enviar("notifications/initialized", undefined, true);

  return {
    async herramientas(): Promise<Herramienta[]> {
      const todas: Herramienta[] = [];
      let cursor: string | undefined;
      do {
        const pagina = await enviar("tools/list", cursor ? { cursor } : {});
        todas.push(...pagina.tools);
        cursor = pagina.nextCursor;
      } while (cursor);
      return todas;
    },
    async llamar(name: string, args: object = {}): Promise<string> {
      const resultado = await enviar("tools/call", { name, arguments: args });
      const texto = (resultado.content ?? []).map((c: { text?: string }) => c.text ?? "").join("\n");
      if (resultado.isError) throw new ErrorHerramienta(texto.slice(0, 300));
      return texto;
    },
  };
}
