export type Idioma = "es" | "en";

export interface Intervencion {
  hablante: string;
  inicioMs: number;
  finMs?: number;
  texto: string;
}

export interface Resultado {
  titulo: string;
  resumen: string;
  hablantes?: { etiqueta: string; nombre: string }[];
  puntos: string[];
  conclusiones: string[];
  tareas: { descripcion: string; responsable: string | null; fecha_limite: string | null; cita?: string }[];
}

export interface Analisis {
  fase: "transcribiendo" | "resumiendo" | "listo" | "error";
  error?: string;
  pedido?: string;
  transcripcion?: Intervencion[];
  resultado?: Resultado;
  modelo?: string;
}

export interface Grabacion {
  id: string;
  inicio: number;
  idioma: Idioma;
  duracionMs: number;
  finalizada: boolean;
  usuario?: string;
  sincronizada?: boolean;
  analisis?: Analisis;
}

export interface Estado {
  fase: "inactiva" | "grabando" | "pausada";
  id?: string;
  duracionMs: number;
  error?: string;
  sinPermiso?: boolean;
  procesando?: string[];
}

export type Orden =
  | { tipo: "estado" }
  | { tipo: "iniciar"; idioma: Idioma; usuario?: string; streamId?: string }
  | { tipo: "pausar" }
  | { tipo: "reanudar" }
  | { tipo: "finalizar" }
  | { tipo: "detenida" }
  | { tipo: "procesar"; id: string; usuario?: string };

// Lo que el panel web pide a la extensión.
export type OrdenPanel = { usuario: string } & (
  | { tipo: "sesion-entrar"; email: string; password: string }
  | { tipo: "sesion-salir" }
  | { tipo: "config-leer" }
  | { tipo: "grabacion-estado"; id: string }
  | { tipo: "grabacion-resumir"; id: string }
  | { tipo: "config-ia"; clave: string | null; modelo: string; automatico: boolean }
  | { tipo: "config-jira"; sitio: string; correo: string; token: string | null }
  | { tipo: "jira-proyectos" }
  | { tipo: "jira-miembros"; proyecto?: string }
  | { tipo: "jira-asignar"; clave: string; responsable?: string }
  | { tipo: "jira-crear"; proyecto: string; tarea: import("./jira.js").TareaJira }
);

export interface Configuracion {
  tieneClave: boolean;
  modelo: string;
  automatico: boolean;
  jiraSitio: string;
  jiraCorreo: string;
  tieneToken: boolean;
}

export type RespuestaPanel<T = unknown> = { ok: true; datos: T } | { ok: false; error: string };

export type Mensaje = Orden & { destino: "background" | "offscreen" };

// Lo que la extensión sabe de una grabación; el audio no sale de ella.
export interface EstadoResumen {
  hayAudio: boolean;
  procesando: boolean;
  fase?: Analisis["fase"];
  error?: string;
}
