import { sesionActual } from "../supabase.js";
import type { Creada, Proyecto } from "../jira.js";
import { anotarJira, conNombres, type Reunion, type Tarea } from "./datos.js";
import { pedirExtension } from "./extension.js";
import { locale, t as tr } from "../prefs.js";

let proyectos: Proyecto[] | undefined;
let enviando = false;

function nodo<K extends keyof HTMLElementTagNameMap>(etiqueta: K, texto = "") {
  const elemento = document.createElement(etiqueta);
  elemento.textContent = texto;
  return elemento;
}

async function enviarTarea(r: Reunion, t: Tarea, proyecto: string): Promise<string> {
  const persona = t.responsable ? conNombres(r, t.responsable) : "";
  const creada = await pedirExtension<Creada>({
    tipo: "jira-crear",
    usuario: sesionActual()!.usuario,
    proyecto,
    tarea: {
      titulo: conNombres(r, t.descripcion),
      descripcion: `Reunión: ${r.titulo ?? ""} (${new Date(r.inicio).toLocaleDateString(locale())})\n\nResponsable: ${persona || "sin indicar"}`,
      // Sin nombre real no hay a quién buscar en Jira.
      responsable: /^(Hablante|Speaker) [A-Z]+$/.test(persona) ? undefined : persona || undefined,
      fecha: t.fecha_limite ?? undefined,
    },
  });
  await anotarJira(t.id, creada.clave, creada.url);
  t.jira_clave = creada.clave;
  t.jira_url = creada.url;
  return creada.aviso ? `${creada.clave} (${creada.aviso.split(", ").map((a) => tr(a)).join(", ")})` : creada.clave;
}

export function envioJira(r: Reunion, repintar: () => void): HTMLElement {
  const caja = nodo("div");
  caja.className = "jira";
  const estado = nodo("p");
  estado.setAttribute("role", "status");
  // Solo sale hacia Jira lo que una persona ha confirmado.
  const pendientes = r.tareas.filter((t) => t.confirmada && !t.jira_clave);
  const enviadas = r.tareas.filter((t) => t.jira_url);
  if (enviadas.length) {
    const linea = nodo("p", `${tr("En Jira:")} `);
    for (const t of enviadas) {
      const enlace = nodo("a", t.jira_clave!);
      enlace.href = t.jira_url!;
      enlace.target = "_blank";
      enlace.rel = "noreferrer";
      linea.append(enlace, " ");
    }
    caja.append(linea);
  }
  if (!pendientes.length) return caja;
  if (pendientes.some((t) => t.jira_clave === undefined)) {
    caja.append(nodo("p", tr("Para enviar a Jira, ejecuta supabase/003_jira.sql en Supabase y pulsa Actualizar.")));
    return caja;
  }

  if (!proyectos) {
    const cargar = nodo("button", tr("Enviar a Jira…"));
    // Con todo confirmado, enviar es el siguiente paso.
    if (r.tareas.every((t) => t.confirmada)) cargar.className = "principal";
    cargar.onclick = async () => {
      cargar.disabled = true;
      estado.textContent = tr("Consultando Jira…");
      try {
        proyectos = await pedirExtension<Proyecto[]>({ tipo: "jira-proyectos", usuario: sesionActual()!.usuario });
        repintar();
      } catch (error) {
        estado.textContent = tr((error as Error).message);
        cargar.disabled = false;
      }
    };
    caja.append(cargar, estado);
    return caja;
  }

  const selector = nodo("select");
  selector.setAttribute("aria-label", tr("Proyecto de Jira"));
  for (const p of proyectos) selector.append(new Option(`${p.name} (${p.key})`, p.key));
  selector.onchange = () => {
    localStorage.setItem("proyecto", selector.value);
    document.dispatchEvent(new Event("proyecto"));
  };
  const anterior = localStorage.getItem("proyecto");
  if (proyectos.some((p) => p.key === anterior)) selector.value = anterior!;
  const boton = nodo("button", tr("Enviar {n} a Jira", { n: pendientes.length }));
  if (r.tareas.every((t) => t.confirmada)) boton.className = "principal";
  boton.onclick = async () => {
    if (enviando) return;
    enviando = true;
    boton.disabled = selector.disabled = true;
    localStorage.setItem("proyecto", selector.value);
    const hechas: string[] = [];
    let fallo = "";
    // De una en una: si algo falla, lo ya enviado queda anotado y no se repite.
    for (const tarea of pendientes) {
      estado.textContent = tr("Enviando {n} de {total}…", { n: hechas.length + 1, total: pendientes.length });
      try {
        hechas.push(await enviarTarea(r, tarea, selector.value));
      } catch (error) {
        fallo = (error as Error).message;
        break;
      }
    }
    enviando = false;
    repintar();
    const aviso = document.getElementById("error")!;
    aviso.textContent = fallo ? tr("Enviadas {n} de {total}. {fallo}", { n: hechas.length, total: pendientes.length, fallo: tr(fallo) }) : "";
    if (!fallo && hechas.some((h) => h.includes("("))) aviso.textContent = tr("Enviadas: {lista}", { lista: hechas.join(", ") });
  };
  caja.append(selector, boton, estado);
  return caja;
}
