import { leerAjustes } from "./ajustes.js";
import { borrarGrabacion, leerAudio, listarGrabaciones } from "./db.js";
import { PANEL_URL } from "./config.js";
import { comoTexto, secciones } from "./resultado.js";
import { iniciarPreferencias, locale, t as tr } from "./prefs.js";
import { sincronizar } from "./sincronizar.js";
import { borrarReunion, entrar, hayCuentas, registrar, salir, sesionActual } from "./supabase.js";
import type { Estado, Grabacion, Idioma, Orden } from "./tipos.js";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const idioma = $<HTMLSelectElement>("idioma");
const iniciar = $<HTMLButtonElement>("iniciar");
const pausar = $<HTMLButtonElement>("pausar");
const finalizar = $<HTMLButtonElement>("finalizar");

let estado: Estado = { fase: "inactiva", duracionMs: 0 };
let listaPintada = "";

idioma.value = localStorage.getItem("idioma") ?? "es";
idioma.onchange = () => localStorage.setItem("idioma", idioma.value);

function reloj(ms: number): string {
  const s = Math.floor(ms / 1000);
  const partes = [Math.floor(s / 60) % 60, s % 60];
  if (s >= 3600) partes.unshift(Math.floor(s / 3600));
  return partes.map((p) => String(p).padStart(2, "0")).join(":");
}

function mostrarError(texto?: string): void {
  $("error").hidden = !texto;
  $("error").textContent = tr(texto ?? "");
}

async function enviar(orden: Orden): Promise<void> {
  estado = await chrome.runtime.sendMessage({ ...orden, destino: "background" });
  if (estado.error) mostrarError(estado.error);
  await pintar();
}

function boton(texto: string, accion: (b: HTMLButtonElement) => void): HTMLButtonElement {
  const b = document.createElement("button");
  b.textContent = texto;
  b.onclick = () => accion(b);
  return b;
}

function bajar(contenido: Blob, grabacion: Grabacion, extension: string): void {
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(contenido);
  const fecha = new Date(grabacion.inicio).toLocaleString("sv").replace(" ", "-").replaceAll(":", "");
  enlace.download = `reunion-${fecha}.${extension}`;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 60_000);
}

const abiertos = new Set<string>();

function nodo(etiqueta: string, texto = ""): HTMLElement {
  const elemento = document.createElement(etiqueta);
  elemento.textContent = texto;
  return elemento;
}

function vistaResultado(grabacion: Grabacion): HTMLElement {
  const detalle = document.createElement("details");
  detalle.open = abiertos.has(grabacion.id);
  detalle.ontoggle = () => (detalle.open ? abiertos.add(grabacion.id) : abiertos.delete(grabacion.id));
  detalle.append(nodo("summary", grabacion.analisis!.resultado!.titulo));
  for (const seccion of secciones(grabacion)) {
    detalle.append(nodo("h3", seccion.titulo));
    if (seccion.parrafo) detalle.append(nodo("p", seccion.parrafo));
    if (seccion.elementos) {
      const ul = document.createElement("ul");
      ul.append(...seccion.elementos.map((e) => nodo("li", e)));
      detalle.append(ul);
    }
  }
  detalle.append(
    boton(tr("Copiar"), async (b) => {
      await navigator.clipboard.writeText(comoTexto(grabacion));
      b.textContent = tr("Copiado");
    }),
    boton(tr("Descargar resumen"), () => bajar(new Blob([comoTexto(grabacion)], { type: "text/markdown" }), grabacion, "md")),
  );
  return detalle;
}

async function resumir(grabacion: Grabacion): Promise<void> {
  const usuario = sesionActual()?.usuario;
  const ajustes = leerAjustes(usuario);
  if (!ajustes.assemblyai) {
    abrirConfiguracion();
    return;
  }
  mostrarError();
  await enviar({ tipo: "procesar", id: grabacion.id, usuario });
}

function fila(grabacion: Grabacion): HTMLLIElement {
  const li = document.createElement("li");
  const aviso = grabacion.finalizada ? "" : ` · ${tr("interrumpida")}`;
  li.append(
    nodo(
      "p",
      `${new Date(grabacion.inicio).toLocaleString(locale())} · ${reloj(grabacion.duracionMs)} · ${grabacion.idioma.toUpperCase()}${aviso}`,
    ),
  );

  const { analisis } = grabacion;
  const enCurso = estado.procesando?.includes(grabacion.id);
  if (enCurso) {
    li.append(nodo("p", tr(analisis?.fase === "resumiendo" ? "Resumiendo…" : "Transcribiendo… puedes cerrar esta ventana.")));
  } else if (analisis?.resultado) {
    li.append(vistaResultado(grabacion));
  } else if (analisis) {
    li.append(nodo("p", tr(analisis.error ?? "El proceso se interrumpió.")));
  }

  li.append(boton(tr("Descargar audio"), async () => bajar(await leerAudio(grabacion.id), grabacion, "webm")));
  if (!enCurso) {
    if (!analisis?.resultado) {
      li.append(boton(tr(analisis ? "Reintentar" : "Transcribir y resumir"), () => void resumir(grabacion)));
    }
    li.append(
      boton(tr("Borrar"), async (b) => {
        if (b.textContent === tr("Borrar")) {
          b.textContent = tr("Confirmar borrado");
          return;
        }
        try {
          if (grabacion.usuario && sesionActual()) await borrarReunion(grabacion.id);
          await borrarGrabacion(grabacion.id);
          mostrarError();
        } catch (error) {
          mostrarError(tr("No se pudo borrar: {detalle}", { detalle: tr((error as Error).message) }));
        }
        await pintar();
      }),
    );
  }
  return li;
}

function mostrarSesion(): void {
  const sesion = sesionActual();
  const dentro = !hayCuentas || Boolean(sesion);
  $("acceso").hidden = dentro;
  $("app").hidden = !dentro;
  $("cuenta").hidden = !sesion;
  $("correo").textContent = sesion?.email ?? "";
  $("panel-web").hidden = !sesion || !PANEL_URL;
  $("abrir-ajustes").parentElement!.hidden = !PANEL_URL;
  $("panel-web").querySelector("a")!.href = `${PANEL_URL}/#ext=${chrome.runtime.id}`;
  listaPintada = "";
}

$<HTMLFormElement>("acceso").onsubmit = async (evento) => {
  evento.preventDefault();
  const email = $<HTMLInputElement>("email").value;
  const password = $<HTMLInputElement>("password").value;
  $("aviso").textContent = tr("Un momento…");
  try {
    const nueva = (evento.submitter as HTMLButtonElement).value === "registrar";
    const sesion = await (nueva ? registrar(email, password) : entrar(email, password));
    $("aviso").textContent = sesion ? "" : tr("Cuenta creada. Confirma tu correo y luego pulsa Entrar.");
    mostrarSesion();
    await pintar();
  } catch (error) {
    $("aviso").textContent = tr((error as Error).message);
  }
};

// Las conexiones se gestionan en el panel web; el identificador le permite hablar con la extensión.
function abrirConfiguracion(): void {
  void chrome.tabs.create({ url: `${PANEL_URL}/#ext=${chrome.runtime.id}&ver=configuracion` });
}
$("abrir-ajustes").onclick = $("abrir-jira").onclick = abrirConfiguracion;

$("salir").onclick = () => {
  salir();
  mostrarSesion();
};

async function pintar(): Promise<void> {
  const { fase } = estado;
  const activa = fase !== "inactiva";
  $("estado").textContent = tr({ inactiva: "Lista para grabar", grabando: "Grabando", pausada: "En pausa" }[fase]);
  $("tiempo").textContent = reloj(estado.duracionMs);
  document.body.dataset.fase = fase;
  iniciar.hidden = activa;
  pausar.hidden = finalizar.hidden = !activa;
  pausar.textContent = tr(fase === "pausada" ? "Reanudar" : "Pausar");
  idioma.disabled = $<HTMLButtonElement>("salir").disabled = activa;

  const usuario = sesionActual()?.usuario;
  // En un navegador compartido, cada cuenta ve solo sus grabaciones (y las hechas sin cuenta).
  const guardadas = (await listarGrabaciones()).filter(
    (g) => g.id !== estado.id && (!g.usuario || g.usuario === usuario),
  );
  // Solo se redibuja si cambia, para no perder la confirmación de borrado.
  const huella = JSON.stringify([guardadas, estado.procesando]);
  if (huella !== listaPintada) {
    listaPintada = huella;
    $("lista").replaceChildren(...guardadas.map(fila));
    if (usuario) {
      void sincronizar(usuario, estado.id).catch((error: Error) => mostrarError(tr("No se pudo sincronizar: {detalle}", { detalle: error.message })));
    }
  }
}

iniciar.onclick = async () => {
  iniciar.disabled = true;
  mostrarError();
  await enviar({ tipo: "iniciar", idioma: idioma.value as Idioma, usuario: sesionActual()?.usuario });
  iniciar.disabled = false;
};
pausar.onclick = () => void enviar({ tipo: estado.fase === "pausada" ? "reanudar" : "pausar" });
finalizar.onclick = () => void enviar({ tipo: "finalizar" });

async function refrescar(): Promise<void> {
  await enviar({ tipo: "estado" });
  setTimeout(refrescar, 500);
}
iniciarPreferencias();
mostrarSesion();
void refrescar();
