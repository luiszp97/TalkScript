// Alternativa por el servidor MCP de Atlassian, hoy sin usar: con token de API solo concedía Loom.
// Para retomarla, añadir https://mcp.atlassian.com/* a host_permissions.
import { conectar, ErrorHerramienta } from "./mcp.js";

export interface CuentaJira {
  correo: string;
  token: string;
}

const URL_MCP = "https://mcp.atlassian.com/v2/mcp?tools=all";
const clave = (usuario?: string) => `jira:${usuario ?? "local"}`;

export const leerCuenta = (usuario?: string): CuentaJira =>
  JSON.parse(localStorage.getItem(clave(usuario)) ?? '{"correo":"","token":""}');

export const guardarCuenta = (cuenta: CuentaJira, usuario?: string) =>
  localStorage.setItem(clave(usuario), JSON.stringify(cuenta));

export interface Proyecto {
  key: string;
  name: string;
}

export interface TareaJira {
  titulo: string;
  descripcion: string;
  responsable?: string;
  fecha?: string;
}

export interface Creada {
  clave: string;
  url: string;
  aviso?: string;
}

// La forma exacta de cada respuesta no está documentada: se buscan los objetos en cualquier nivel.
function objetos(dato: unknown): Record<string, unknown>[] {
  if (Array.isArray(dato)) return dato.flatMap(objetos);
  if (!dato || typeof dato !== "object") return [];
  return [dato as Record<string, unknown>, ...Object.values(dato).flatMap(objetos)];
}

const leer = (texto: string) => {
  try {
    return objetos(JSON.parse(texto));
  } catch {
    return [];
  }
};

async function abrir(usuario?: string) {
  const { correo, token } = leerCuenta(usuario);
  if (!correo || !token) throw new Error("Conecta Jira en la extensión, en «Conexión con Jira».");
  const cliente = await conectar(URL_MCP, `Basic ${btoa(`${correo}:${token}`)}`);
  const sitios = leer(await cliente.llamar("getAccessibleAtlassianResources")).filter((o) => o.cloudId);
  const sitio = sitios.find((s) => JSON.stringify(s.products ?? "").includes("jira")) ?? sitios[0];
  if (!sitio) throw new Error("El token no da acceso a ningún sitio de Atlassian.");
  const productos = (Array.isArray(sitio.products) ? sitio.products : []).map((p: { id?: string }) => p.id).join(", ");
  return { cliente, cloudId: String(sitio.cloudId), url: String(sitio.url), productos };
}

export async function proyectos(usuario?: string): Promise<Proyecto[]> {
  const { cliente, cloudId, url, productos } = await abrir(usuario);
  const respuesta = await cliente
    .llamar("listJiraProjects", { cloudId, action: "create", maxResults: 100 })
    .catch((error: Error) => {
      if (!error.message.includes("explicitly granted")) throw error;
      throw new Error(
        `Tu token no tiene acceso a Jira en ${url} (productos que ve: ${productos || "ninguno"}). ` +
          "Añade Jira a ese sitio en admin.atlassian.com y crea un token nuevo.",
      );
    });
  const lista = leer(respuesta)
    .filter((o) => typeof o.key === "string" && typeof o.name === "string")
    .map((o) => ({ key: String(o.key), name: String(o.name) }));
  if (!lista.length) throw new Error(`No hay proyectos donde crear tareas. Respuesta de Jira: ${respuesta.slice(0, 200)}`);
  return lista;
}

export async function crear(tarea: TareaJira, proyecto: string, usuario?: string): Promise<Creada> {
  const { cliente, cloudId, url } = await abrir(usuario);
  const tipos = leer(await cliente.llamar("listJiraProjectIssueTypesMetadata", { cloudId, projectIdOrKey: proyecto }))
    .filter((o) => typeof o.name === "string" && o.subtask !== true && o.id);
  const tipo = tipos.find((t) => /^(task|tarea)$/i.test(String(t.name))) ?? tipos[0];

  const base = {
    cloudId,
    projectKey: proyecto,
    issueType: tipo ? String(tipo.name) : "Task",
    summary: tarea.titulo.replace(/\s+/g, " ").slice(0, 255),
    description: tarea.descripcion,
  };
  const persona = tarea.responsable ? { assignee: { name: tarea.responsable } } : {};
  const fecha = tarea.fecha ? { fields: [{ id: "duedate", value: tarea.fecha }] } : {};
  // Si Jira rechaza el responsable o la fecha, se crea la tarea sin ese dato y se avisa.
  const intentos = [
    { args: { ...base, ...persona, ...fecha } },
    { args: { ...base, ...fecha }, aviso: "sin asignar" },
    { args: base, aviso: "sin asignar ni fecha" },
  ];
  let rechazo: unknown;
  for (const { args, aviso } of intentos) {
    try {
      const respuesta = await cliente.llamar("createJiraIssue", args);
      const claves = [...leer(respuesta).map((o) => String(o.key)), ...(respuesta.match(/[A-Z][A-Z0-9_]*-\d+/g) ?? [])];
      const clave = claves.find((c) => c.startsWith(`${proyecto}-`));
      if (!clave) throw new Error(`Jira respondió algo inesperado; revisa el proyecto antes de reintentar. ${respuesta.slice(0, 200)}`);
      const perdido = aviso && (tarea.responsable || tarea.fecha) ? aviso : undefined;
      return { clave, url: `${url}/browse/${clave}`, aviso: perdido };
    } catch (error) {
      if (!(error instanceof ErrorHerramienta)) throw error;
      rechazo = error;
    }
  }
  throw rechazo;
}
