import { api } from "../supabase.js";

export interface Participante {
  id: string;
  etiqueta: string;
  nombre: string | null;
}

export interface Tarea {
  id: string;
  descripcion: string;
  responsable: string | null;
  fecha_limite: string | null;
  estado: "pendiente" | "hecha";
  confirmada: boolean;
  jira_clave?: string | null;
  jira_url?: string | null;
  cita?: string | null;
}

export interface Reunion {
  id: string;
  inicio: string;
  idioma: "es" | "en";
  duracion_ms: number;
  titulo: string | null;
  resumen: string | null;
  puntos: string[];
  conclusiones: string[];
  transcripcion: { hablante: string; inicioMs: number; finMs?: number; texto: string }[] | null;
  participantes: Participante[];
  tareas: Tarea[];
}

export async function cargarReuniones(): Promise<Reunion[]> {
  const respuesta = await api("reuniones?select=*,participantes(*),tareas(*)&order=inicio.desc");
  const reuniones: Reunion[] = await respuesta.json();
  for (const r of reuniones) r.participantes.sort((a, b) => a.etiqueta.localeCompare(b.etiqueta));
  return reuniones;
}

const cambiar = (ruta: string, cuerpo: object) => api(ruta, { method: "PATCH", body: JSON.stringify(cuerpo) });

export const marcarTarea = (id: string, estado: Tarea["estado"]) => cambiar(`tareas?id=eq.${id}`, { estado });
export type CambiosTarea = Partial<Pick<Tarea, "descripcion" | "responsable" | "fecha_limite">>;

export const editarTarea = (id: string, cambios: CambiosTarea) => cambiar(`tareas?id=eq.${id}`, cambios);
export const descartarTarea = (id: string) => api(`tareas?id=eq.${id}`, { method: "DELETE" });
export const confirmarTareas = (ids: string[]) => cambiar(`tareas?id=in.(${ids.join(",")})`, { confirmada: true });

export async function crearTarea(reunion: string, descripcion: string): Promise<Tarea> {
  const respuesta = await api("tareas", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ reunion_id: reunion, descripcion }),
  });
  return (await respuesta.json())[0];
}

// Guardar "Hablante A" en vez del nombre hace que un cambio de nombre se refleje en sus tareas.
export const comoEtiqueta = (r: Reunion, persona: string) => {
  const participante = r.participantes.find((p) => p.nombre === persona);
  return participante ? `Hablante ${participante.etiqueta}` : persona;
};

export const anotarJira = (id: string, jira_clave: string, jira_url: string) => cambiar(`tareas?id=eq.${id}`, { jira_clave, jira_url });
export const nombrar = (id: string, nombre: string | null) => cambiar(`participantes?id=eq.${id}`, { nombre });
export const borrar = (id: string) => api(`reuniones?id=eq.${id}`, { method: "DELETE" });

export const nombreDe = (r: Reunion, etiqueta: string) =>
  r.participantes.find((p) => p.etiqueta === etiqueta)?.nombre || `Hablante ${etiqueta}`;

// El análisis menciona "Hablante A": se muestra con el nombre que se le haya puesto.
export const conNombres = (r: Reunion, texto: string) =>
  r.participantes.reduce(
    (t, p) => (p.nombre ? t.replace(new RegExp(`\\b(Hablante|Speaker) ${p.etiqueta}\\b`, "g"), () => p.nombre!) : t),
    texto,
  );

export function participacion(r: Reunion) {
  const turnos = r.transcripcion ?? [];
  // Las transcripciones antiguas no traen el final de cada turno: se reparte por palabras.
  const conTiempo = turnos.length > 0 && turnos.every((t) => t.finMs !== undefined);
  const filas = r.participantes.map((p) => {
    const suyos = turnos.filter((t) => t.hablante === p.etiqueta);
    const palabras = suyos.reduce((n, t) => n + t.texto.split(/\s+/).filter(Boolean).length, 0);
    const ms = conTiempo ? suyos.reduce((n, t) => n + t.finMs! - t.inicioMs, 0) : 0;
    return { participante: p, intervenciones: suyos.length, palabras, ms };
  });
  const total = filas.reduce((n, f) => n + (conTiempo ? f.ms : f.palabras), 0) || 1;
  return { conTiempo, filas: filas.map((f) => ({ ...f, parte: (conTiempo ? f.ms : f.palabras) / total })) };
}

const simple = (texto: string) => texto.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// Solo se muestra una cita que de verdad esté en la transcripción; de ahí sale también el minuto.
export function origen(r: Reunion, t: Tarea): { cita: string; inicioMs: number } | undefined {
  const buscada = simple(t.cita ?? "");
  if (buscada.length < 8) return undefined;
  const turno = r.transcripcion?.find((i) => simple(i.texto).includes(buscada));
  return turno && { cita: t.cita!.trim(), inicioMs: turno.inicioMs };
}
