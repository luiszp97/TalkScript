// Envío de tareas con la API REST de Jira Cloud.
export interface CuentaJira {
  sitio: string;
  correo: string;
  token: string;
}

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

const clave = (usuario?: string) => `jira:${usuario ?? "local"}`;

export const leerCuenta = (usuario?: string): CuentaJira => ({
  sitio: "",
  correo: "",
  token: "",
  ...JSON.parse(localStorage.getItem(clave(usuario)) ?? "{}"),
});

export const guardarCuenta = (cuenta: CuentaJira, usuario?: string) =>
  localStorage.setItem(clave(usuario), JSON.stringify(cuenta));

// El token solo puede viajar a un sitio de Atlassian.
export function direccion(sitio: string): string {
  let host = "";
  try {
    host = new URL(sitio.includes("://") ? sitio : `https://${sitio}`).hostname;
  } catch {
    // Se informa abajo.
  }
  if (!host.endsWith(".atlassian.net")) throw new Error("La dirección de Jira debe ser como https://tu-sitio.atlassian.net");
  return `https://${host}`;
}

class Rechazo extends Error {
  constructor(mensaje: string, readonly campos: string[] = []) {
    super(mensaje);
  }
}

function abrir(usuario?: string) {
  const { sitio, correo, token } = leerCuenta(usuario);
  if (!sitio || !correo || !token) throw new Error("Conecta Jira en Configuración: dirección, correo y token.");
  const base = direccion(sitio);

  async function pedir<T>(ruta: string, cuerpo?: object, metodo = cuerpo ? "POST" : "GET"): Promise<T> {
    const respuesta = await fetch(`${base}/rest/api/3/${ruta}`, {
      method: metodo,
      // Sin cookies: se actúa con el token, no con la sesión abierta en el navegador.
      credentials: "omit",
      headers: {
        Authorization: `Basic ${btoa(`${correo}:${token}`)}`,
        Accept: "application/json",
        ...(cuerpo && { "Content-Type": "application/json", "X-Atlassian-Token": "no-check" }),
      },
      body: cuerpo && JSON.stringify(cuerpo),
    });
    const datos = await respuesta.json().catch(() => ({}));
    if (respuesta.ok) return datos as T;
    if (respuesta.status === 401) {
      throw new Error("Jira rechazó el correo o el token. Usa un token sin scopes, creado con ese correo.");
    }
    const detalles = [...(datos.errorMessages ?? []), ...Object.values(datos.errors ?? {})].join(" ");
    throw new Rechazo(`Jira (${respuesta.status}): ${detalles || "petición rechazada"}`, Object.keys(datos.errors ?? {}));
  }
  return { base, pedir };
}

export async function proyectos(usuario?: string): Promise<Proyecto[]> {
  const { pedir } = abrir(usuario);
  // Con credenciales malas la lista puede llegar vacía en vez de fallar: se comprueba antes quién es.
  await pedir("myself");
  const { values } = await pedir<{ values: Proyecto[] }>("project/search?maxResults=100&action=create");
  if (!values.length) throw new Error("No hay proyectos donde puedas crear tareas.");
  return values.map(({ key, name }) => ({ key, name }));
}

// Personas a las que se puede asignar una tarea en ese proyecto (o en el primero, si no se indica).
export async function miembros(proyecto: string | undefined, usuario?: string): Promise<string[]> {
  const clave = proyecto || (await proyectos(usuario))[0]!.key;
  const { pedir } = abrir(usuario);
  const personas = await pedir<{ displayName: string; accountType?: string; active?: boolean }[]>(
    `user/assignable/search?project=${encodeURIComponent(clave)}&maxResults=100`,
  );
  // Fuera las cuentas de aplicaciones y las desactivadas.
  return personas
    .filter((p) => p.active !== false && (p.accountType ?? "atlassian") === "atlassian")
    .map((p) => p.displayName)
    .sort((a, b) => a.localeCompare(b));
}

// Cambia (o quita) el responsable de una tarea que ya está en Jira.
export async function reasignar(clave: string, responsable: string | undefined, usuario?: string): Promise<void> {
  const { pedir } = abrir(usuario);
  let accountId: string | null = null;
  if (responsable) {
    const buscado = responsable.toLowerCase();
    const posibles = await pedir<{ accountId: string; displayName: string }[]>(
      `user/assignable/search?issueKey=${encodeURIComponent(clave)}&query=${encodeURIComponent(responsable)}`,
    );
    const elegido = posibles.find((p) => p.displayName.toLowerCase() === buscado) ?? (posibles.length === 1 ? posibles[0] : undefined);
    if (!elegido) throw new Error(`Se cambió aquí, pero en Jira no se encontró a ${responsable}: ${clave} queda como estaba.`);
    accountId = elegido.accountId;
  }
  await pedir(`issue/${encodeURIComponent(clave)}/assignee`, { accountId }, "PUT");
}

interface Tipo {
  id: string;
  name: string;
  subtask?: boolean;
}

const parrafos = (texto: string) => ({
  type: "doc",
  version: 1,
  content: texto
    .split("\n")
    .filter(Boolean)
    .map((linea) => ({ type: "paragraph", content: [{ type: "text", text: linea }] })),
});

export async function crear(tarea: TareaJira, proyecto: string, usuario?: string): Promise<Creada> {
  const { base, pedir } = abrir(usuario);
  const meta = await pedir<{ issueTypes?: Tipo[]; values?: Tipo[] }>(
    `issue/createmeta/${encodeURIComponent(proyecto)}/issuetypes`,
  );
  const tipos = (meta.issueTypes ?? meta.values ?? []).filter((t) => !t.subtask);
  const tipo = tipos.find((t) => /^(task|tarea)$/i.test(t.name)) ?? tipos[0];
  if (!tipo) throw new Error("Ese proyecto no permite crear tareas.");

  const perdidos: string[] = [];
  let persona: { accountId: string } | undefined;
  if (tarea.responsable) {
    const buscado = tarea.responsable.toLowerCase();
    const posibles = await pedir<{ accountId: string; displayName: string; emailAddress?: string }[]>(
      `user/assignable/search?project=${encodeURIComponent(proyecto)}&query=${encodeURIComponent(tarea.responsable)}`,
    );
    const exacto = posibles.filter((p) => [p.displayName, p.emailAddress].some((v) => v?.toLowerCase() === buscado));
    // Si el nombre encaja con varias personas, mejor no asignar que asignar mal.
    const elegido = exacto[0] ?? (posibles.length === 1 ? posibles[0] : undefined);
    if (elegido) persona = { accountId: elegido.accountId };
    else perdidos.push("sin asignar");
  }

  const fields: Record<string, unknown> = {
    project: { key: proyecto },
    issuetype: { id: tipo.id },
    summary: tarea.titulo.replace(/\s+/g, " ").slice(0, 255),
    description: parrafos(tarea.descripcion),
    ...(persona && { assignee: persona }),
    ...(tarea.fecha && { duedate: tarea.fecha }),
  };

  for (;;) {
    try {
      const { key } = await pedir<{ key: string }>("issue", { fields });
      return { clave: key, url: `${base}/browse/${key}`, aviso: perdidos.join(", ") || undefined };
    } catch (error) {
      // Si Jira no admite el responsable o la fecha, se crea sin ese dato y se avisa.
      const sobra = error instanceof Rechazo ? ["assignee", "duedate"].filter((c) => c in fields && error.campos.includes(c)) : [];
      if (!sobra.length) throw error;
      for (const campo of sobra) {
        delete fields[campo];
        perdidos.push(campo === "assignee" ? "sin asignar" : "sin fecha");
      }
    }
  }
}
