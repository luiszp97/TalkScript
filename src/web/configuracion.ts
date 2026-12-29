import type { Proyecto } from "../jira.js";
import { sesionActual } from "../supabase.js";
import type { Configuracion } from "../tipos.js";
import { pedirExtension } from "./extension.js";
import { t as tr } from "../prefs.js";

const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T;
const usuario = () => sesionActual()!.usuario;

function mostrar(c: Configuracion): void {
  $("clave").value = "";
  $("clave").placeholder = tr(c.tieneClave ? "Guardada. Escribe otra para cambiarla" : "Pega tu clave");
  $("modelo").value = c.modelo;
  $("automatico").checked = c.automatico;
  $("jira-sitio").value = c.jiraSitio;
  $("jira-correo").value = c.jiraCorreo;
  $("jira-token").value = "";
  $("jira-token").placeholder = tr(c.tieneToken ? "Guardado. Escribe otro para cambiarlo" : "Pega tu token");
  $("quitar-clave").hidden = !c.tieneClave;
  $("quitar-jira").hidden = !c.tieneToken;
}

async function con(estado: string, accion: () => Promise<string>): Promise<void> {
  $(estado).textContent = tr("Un momento…");
  try {
    $(estado).textContent = await accion();
  } catch (error) {
    $(estado).textContent = tr((error as Error).message);
  }
}

async function guardarIa(clave: string | null): Promise<string> {
  mostrar(
    await pedirExtension<Configuracion>({
      tipo: "config-ia",
      usuario: usuario(),
      clave,
      modelo: $("modelo").value.trim(),
      automatico: $("automatico").checked,
    }),
  );
  return tr("Guardado.");
}

async function guardarJira(token: string | null): Promise<string> {
  const c = await pedirExtension<Configuracion>({
    tipo: "config-jira",
    usuario: usuario(),
    sitio: $("jira-sitio").value.trim(),
    correo: $("jira-correo").value.trim(),
    token,
  });
  mostrar(c);
  if (!c.tieneToken) return tr("Jira desconectado.");
  const proyectos = await pedirExtension<Proyecto[]>({ tipo: "jira-proyectos", usuario: usuario() });
  return tr("Conectado. Proyectos: {lista}", { lista: proyectos.map((p) => `${p.name} (${p.key})`).join(", ") });
}

// Sin la extensión no se puede guardar nada: los formularios quedan apagados hasta que responde.
function activar(si: boolean): void {
  for (const id of ["form-ia", "form-jira"]) {
    for (const campo of $<HTMLFormElement>(id).elements) (campo as HTMLInputElement).disabled = !si;
  }
}

export function cargarConfiguracion(): void {
  activar(false);
  void con("estado-config", async () => {
    mostrar(await pedirExtension<Configuracion>({ tipo: "config-leer", usuario: usuario() }));
    activar(true);
    return "";
  });
}

$<HTMLFormElement>("form-ia").onsubmit = (e) => {
  e.preventDefault();
  void con("estado-ia", () => guardarIa($("clave").value.trim()));
};
$<HTMLFormElement>("form-jira").onsubmit = (e) => {
  e.preventDefault();
  void con("estado-jira", () => guardarJira($("jira-token").value.trim()));
};
$("quitar-clave").onclick = () => void con("estado-ia", () => guardarIa(null));
$("quitar-jira").onclick = () => void con("estado-jira", () => guardarJira(null));
