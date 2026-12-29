import { SUPABASE_CLAVE, SUPABASE_URL } from "./config.js";
import type { Grabacion } from "./tipos.js";

export interface Sesion {
  usuario: string;
  email: string;
  token: string;
  refresco: string;
  caduca: number;
}

interface RespuestaAuth {
  access_token?: string;
  refresh_token: string;
  expires_in: number;
  user: { id: string; email: string };
}

export const hayCuentas = Boolean(SUPABASE_URL && SUPABASE_CLAVE);
const CLAVE_SESION = "sesion";

export function sesionActual(): Sesion | undefined {
  const texto = localStorage.getItem(CLAVE_SESION);
  return texto ? (JSON.parse(texto) as Sesion) : undefined;
}

export function salir(): void {
  localStorage.removeItem(CLAVE_SESION);
}

async function pedir(ruta: string, opciones: RequestInit & { token?: string }): Promise<Response> {
  const respuesta = await fetch(`${SUPABASE_URL}${ruta}`, {
    ...opciones,
    headers: {
      apikey: SUPABASE_CLAVE,
      "Content-Type": "application/json",
      ...(opciones.token && { Authorization: `Bearer ${opciones.token}` }),
      ...opciones.headers,
    },
  });
  if (!respuesta.ok) {
    const cuerpo = await respuesta.json().catch(() => ({}));
    throw new Error(cuerpo.msg ?? cuerpo.error_description ?? cuerpo.message ?? `Error ${respuesta.status}`);
  }
  return respuesta;
}

function recordar(datos: RespuestaAuth): Sesion {
  const sesion: Sesion = {
    usuario: datos.user.id,
    email: datos.user.email,
    token: datos.access_token!,
    refresco: datos.refresh_token,
    caduca: Date.now() + datos.expires_in * 1000,
  };
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  return sesion;
}

export async function entrar(email: string, password: string): Promise<Sesion> {
  const respuesta = await pedir("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return recordar(await respuesta.json());
}

// Devuelve undefined si Supabase pide confirmar el correo antes de entrar.
export async function registrar(email: string, password: string): Promise<Sesion | undefined> {
  const respuesta = await pedir("/auth/v1/signup", { method: "POST", body: JSON.stringify({ email, password }) });
  const datos: RespuestaAuth = await respuesta.json();
  return datos.access_token ? recordar(datos) : undefined;
}

async function tokenVigente(): Promise<string> {
  const sesion = sesionActual();
  if (!sesion) throw new Error("Inicia sesión de nuevo.");
  if (sesion.caduca - Date.now() > 60_000) return sesion.token;
  const respuesta = await pedir("/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    body: JSON.stringify({ refresh_token: sesion.refresco }),
  });
  return recordar(await respuesta.json()).token;
}

const fechaValida = (f: string | null) =>
  f && /^\d{4}-\d{2}-\d{2}$/.test(f) && new Date(`${f}T00:00Z`).toJSON()?.startsWith(f) ? f : null;

async function insertar(tabla: string, cuerpo: object, token: string, fusionar = false): Promise<void> {
  await pedir(`/rest/v1/${tabla}`, {
    method: "POST",
    token,
    headers: fusionar ? { Prefer: "resolution=merge-duplicates" } : {},
    body: JSON.stringify(cuerpo),
  });
}

export async function api(ruta: string, opciones: RequestInit = {}): Promise<Response> {
  return pedir(`/rest/v1/${ruta}`, { ...opciones, token: await tokenVigente() });
}

// El audio no se sube: solo los datos de la reunión.
export async function subirReunion(g: Grabacion): Promise<void> {
  const token = await tokenVigente();
  const { resultado, transcripcion, modelo } = g.analisis ?? {};
  await insertar(
    "reuniones",
    {
      id: g.id,
      inicio: new Date(g.inicio).toISOString(),
      idioma: g.idioma,
      duracion_ms: Math.round(g.duracionMs),
      finalizada: g.finalizada,
      ...(resultado && {
        titulo: resultado.titulo,
        modelo,
        resumen: resultado.resumen,
        conclusiones: resultado.conclusiones,
        puntos: resultado.puntos,
        transcripcion,
      }),
    },
    token,
    true,
  );
  if (!resultado) return;

  for (const tabla of ["participantes", "tareas"]) {
    await pedir(`/rest/v1/${tabla}?reunion_id=eq.${encodeURIComponent(g.id)}`, { method: "DELETE", token });
  }
  const hablantes = [...new Set(transcripcion?.map((i) => i.hablante))];
  if (hablantes.length) {
    await insertar("participantes", hablantes.map((etiqueta) => ({
      reunion_id: g.id,
      etiqueta,
      nombre: resultado.hablantes?.find((h) => h.etiqueta === etiqueta)?.nombre ?? null,
    })), token);
  }
  if (resultado.tareas.length) {
    const tareas = resultado.tareas.map((t) => ({
      reunion_id: g.id,
      descripcion: t.descripcion,
      responsable: t.responsable,
      fecha_limite: fechaValida(t.fecha_limite),
    }));
    // La columna de la cita llega con supabase/004_cita.sql; sin ella se guarda el resto.
    const conCita = tareas.map((t, i) => ({ ...t, cita: resultado.tareas[i]!.cita || null }));
    await insertar("tareas", conCita, token).catch((error: Error) => {
      if (!/cita/.test(error.message)) throw error;
      return insertar("tareas", tareas, token);
    });
  }
}

export async function borrarReunion(id: string): Promise<void> {
  await pedir(`/rest/v1/reuniones?id=eq.${encodeURIComponent(id)}`, { method: "DELETE", token: await tokenVigente() });
}
