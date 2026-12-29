export interface Ajustes {
  assemblyai: string;
  modelo: string;
  automatico: boolean;
}

export const MODELO_INICIAL = "claude-haiku-5-5";

// La clave vive solo en este navegador, separada por cuenta.
const clave = (usuario?: string) => `ajustes:${usuario ?? "local"}`;

export function leerAjustes(usuario?: string): Ajustes {
  const { assemblyai = "", modelo = "", automatico = true } = JSON.parse(localStorage.getItem(clave(usuario)) ?? "{}") as Partial<Ajustes>;
  // Los nombres con "/" son de OpenRouter, que ya no se usa.
  return { assemblyai, automatico, modelo: modelo && !modelo.includes("/") ? modelo : MODELO_INICIAL };
}

export function guardarAjustes(ajustes: Ajustes, usuario?: string): void {
  localStorage.setItem(clave(usuario), JSON.stringify(ajustes));
}
