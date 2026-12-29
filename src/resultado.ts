import type { Grabacion } from "./tipos.js";

const TITULOS = {
  es: { resumen: "Resumen", puntos: "Puntos importantes", conclusiones: "Conclusiones", tareas: "Tareas", ninguno: "No se detectaron" },
  en: { resumen: "Summary", puntos: "Key points", conclusiones: "Conclusions", tareas: "Tasks", ninguno: "None detected" },
};

export interface Seccion {
  titulo: string;
  parrafo?: string;
  elementos?: string[];
}

export function secciones(g: Grabacion): Seccion[] {
  const r = g.analisis!.resultado!;
  const t = TITULOS[g.idioma];
  const conNombres = (texto: string) =>
    (r.hablantes ?? []).reduce(
      (s, h) => s.replace(new RegExp(`\\b(Hablante|Speaker) ${h.etiqueta}\\b`, "g"), () => h.nombre),
      texto,
    );
  const tareas = r.tareas.map((x) => [x.descripcion, x.responsable, x.fecha_limite].filter(Boolean).join(" · ")).map(conNombres);
  const lista = (titulo: string, elementos: string[]): Seccion =>
    elementos.length ? { titulo, elementos: elementos.map(conNombres) } : { titulo, parrafo: t.ninguno };
  return [
    { titulo: t.resumen, parrafo: conNombres(r.resumen) },
    lista(t.tareas, tareas),
    lista(t.conclusiones, r.conclusiones),
    lista(t.puntos, r.puntos),
  ];
}

export function comoTexto(g: Grabacion): string {
  const cuerpo = secciones(g).map(
    (s) => `## ${s.titulo}\n\n${s.parrafo ?? s.elementos!.map((e) => `- ${e}`).join("\n")}`,
  );
  return [`# ${g.analisis!.resultado!.titulo}`, ...cuerpo].join("\n\n") + "\n";
}
