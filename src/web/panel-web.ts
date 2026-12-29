import { entrar, registrar, salir, sesionActual } from "../supabase.js";
import {
  borrar, cargarReuniones, comoEtiqueta, confirmarTareas, conNombres, crearTarea, descartarTarea, editarTarea,
  marcarTarea, nombrar, nombreDe, origen, participacion, type CambiosTarea, type Reunion, type Tarea,
} from "./datos.js";
import { cargarConfiguracion } from "./configuracion.js";
import { envioJira } from "./enviar.js";
import { pedirResumen } from "./resumir.js";
import { pedirExtension } from "./extension.js";
import { emparejar } from "./emparejar.js";
import { iniciarPreferencias, locale, t as tr } from "../prefs.js";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

let reuniones: Reunion[] = [];
let elegida: string | undefined;
const VISTAS = ["reuniones", "tareas", "configuracion"] as const;
let vista: (typeof VISTAS)[number] =
  new URLSearchParams(location.hash.slice(1)).get("ver") === "configuracion" ? "configuracion" : "reuniones";
const editando = new Set<string>();
const recien = new Set<string>(); // confirmadas ahora mismo
let miembros: string[] = []; // personas del proyecto de Jira
const reconocidos = new Map<string, string[]>(); // por reunión, lo que se asignó por el nombre
let filtro: string | null = null; // persona que se está revisando
const ROTULADORES = ["amarillo", "menta", "rosa", "cielo", "lila", "naranja"];

type Hijo = Node | string;

// Todo el texto entra como nodo de texto: nada de lo dicho en una reunión se interpreta como HTML.
function el<K extends keyof HTMLElementTagNameMap>(etiqueta: K, props: Record<string, unknown> = {}, ...hijos: Hijo[]) {
  const nodo = document.createElement(etiqueta) as HTMLElementTagNameMap[K];
  Object.assign(nodo, props);
  nodo.append(...hijos);
  return nodo;
}

const fecha = (iso: string) => new Date(iso).toLocaleString(locale(), { dateStyle: "medium", timeStyle: "short" });

function duracion(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  const min = Math.round(s / 60);
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
}

async function intentar(accion: () => Promise<unknown>): Promise<void> {
  $("error").textContent = "";
  try {
    await accion();
  } catch (error) {
    $("error").textContent = tr((error as Error).message);
  }
}

const esEtiqueta = (persona: string) => /^(Hablante|Speaker) [A-Z]+$/.test(persona);

// Cada persona tiene su rotulador, el mismo en todas las reuniones, sin repetirlo entre quienes coinciden.
let colores = new Map<string, string>();
const claveDe = (r: Reunion, p: Reunion["participantes"][number]) => p.nombre || `${r.id} ${p.etiqueta}`;

function repartirRotuladores(): void {
  colores = new Map();
  // De la más antigua a la más nueva: una reunión nueva no repinta las anteriores.
  for (const r of [...reuniones].sort((a, b) => a.inicio.localeCompare(b.inicio))) {
    for (const p of r.participantes) {
      const clave = claveDe(r, p);
      if (colores.has(clave)) continue;
      const juntos = reuniones.filter((x) => x.participantes.some((q) => claveDe(x, q) === clave));
      const usados = new Set(juntos.flatMap((x) => x.participantes.map((q) => colores.get(claveDe(x, q)))));
      colores.set(clave, ROTULADORES.find((c) => !usados.has(c)) ?? ROTULADORES[colores.size % ROTULADORES.length]!);
    }
  }
}

function rotulador(r: Reunion, persona: string): string {
  if (!persona) return "transparent";
  const p = r.participantes.find((x) => nombreDe(r, x.etiqueta) === persona);
  const color =
    colores.get(p ? claveDe(r, p) : persona) ??
    ROTULADORES[[...persona].reduce((n, c) => n + c.charCodeAt(0), 0) % ROTULADORES.length];
  return `var(--${color})`;
}

const personaDe = (r: Reunion, t: Tarea) => (t.responsable ? conNombres(r, t.responsable) : "");
const minuto = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
const dia = (f: string) => new Date(`${f}T00:00`).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short" });

function marcado(texto: string, color: string) {
  const marca = el("mark", {}, esEtiqueta(texto) ? tr(texto) : texto);
  marca.style.background = color;
  return marca;
}

function cita(r: Reunion, t: Tarea, color: string): { minuto: string; nodos: Node[] } {
  const o = origen(r, t);
  return o ? { minuto: minuto(o.inicioMs), nodos: [el("p", { className: "cita" }, marcado(`“${o.cita}”`, color))] } : { minuto: "", nodos: [] };
}

// El dueño se puede cambiar siempre; si la tarea ya está en Jira, también se reasigna allí.
function selectorDuenio(r: Reunion, t: Tarea, alGuardar: (guardado: Promise<unknown>) => void = () => {}) {
  const actual = personaDe(r, t);
  const nombres = new Set([actual, ...r.participantes.map((p) => nombreDe(r, p.etiqueta)), ...miembros].filter(Boolean));
  const selector = el("select", { className: actual ? "duenio" : "duenio duda", ariaLabel: tr("Responsable") },
    el("option", { value: "" }, tr("Sin responsable")),
    ...[...nombres].map((n) => el("option", { value: n }, esEtiqueta(n) ? tr(n) : n)),
    el("option", { value: "+" }, tr("Otro nombre…")),
  );
  selector.value = actual;
  selector.style.backgroundColor = actual ? rotulador(r, actual) : "";
  selector.onchange = () => {
    const nombre = selector.value === "+" ? prompt(tr("Nombre del responsable"))?.trim() : selector.value;
    if (nombre === undefined || nombre === "") {
      if (selector.value === "+") {
        selector.value = actual;
        return;
      }
    }
    alGuardar(
      intentar(async () => {
        const responsable = comoEtiqueta(r, nombre ?? "") || null;
        await editarTarea(t.id, { responsable });
        t.responsable = responsable;
        pintar();
        if (t.jira_clave) {
          await pedirExtension({
            tipo: "jira-asignar",
            usuario: sesionActual()!.usuario,
            clave: t.jira_clave,
            responsable: nombre && !esEtiqueta(nombre) ? nombre : undefined,
          });
        }
      }),
    );
  };
  return selector;
}

function filaTarea(r: Reunion, t: Tarea, conReunion = false) {
  const casilla = el("input", { type: "checkbox", checked: t.estado === "hecha", ariaLabel: tr("Marcar como hecha") });
  casilla.onchange = () =>
    intentar(async () => {
      const estado = casilla.checked ? "hecha" : "pendiente";
      try {
        await marcarTarea(t.id, estado);
        t.estado = estado;
      } finally {
        pintar();
      }
    });
  const persona = personaDe(r, t);
  const color = rotulador(r, persona);
  const { minuto: cuando, nodos } = cita(r, t, color);
  const enlace = t.jira_url ? el("a", { href: t.jira_url, target: "_blank", rel: "noreferrer" }, t.jira_clave!) : undefined;
  return el(
    "div",
    { className: `tarea ${t.estado}` },
    el("time", {}, cuando),
    el(
      "div",
      { className: "que" },
      el("label", { className: "titulo" }, casilla, el("span", {}, conNombres(r, t.descripcion))),
      ...nodos,
      ...(conReunion ? [el("small", {}, r.titulo ?? fecha(r.inicio))] : []),
    ),
    el(
      "div",
      { className: "quien" },
      selectorDuenio(r, t),
      t.fecha_limite ? el("span", {}, dia(t.fecha_limite)) : el("span", { className: "duda" }, tr("Sin fecha")),
    ),
    el("div", { className: "estado" }, enlace ? el("span", {}, `${tr("En Jira")} `, enlace) : el("span", { className: recien.delete(t.id) ? "sellada" : "" }, tr("Confirmada"))),
  );
}

type TareaDe = { r: Reunion; t: Tarea };

const SIN_RESPONSABLE = tr("Sin responsable");
const SIN_IDENTIFICAR = tr("Sin identificar (ponles nombre en su reunión)");

// "Hablante A" es una persona distinta en cada reunión: al juntar varias no se pueden mezclar.
function porPersona(tareas: TareaDe[]): Node[] {
  const grupos = new Map<string, TareaDe[]>();
  for (const tarea of tareas) {
    let persona = personaDe(tarea.r, tarea.t) || SIN_RESPONSABLE;
    if (esEtiqueta(persona)) persona = SIN_IDENTIFICAR;
    grupos.set(persona, [...(grupos.get(persona) ?? []), tarea]);
  }
  const alFinal = (p: string) => (p === SIN_RESPONSABLE ? 2 : p === SIN_IDENTIFICAR ? 1 : 0);
  return [...grupos]
    .sort(([a], [b]) => alFinal(a) - alFinal(b) || a.localeCompare(b))
    .map(([persona, suyas]) => {
      const pendientes = suyas.filter(({ t }) => t.estado === "pendiente").length;
      return el(
        "section",
        { className: "persona" },
        el("h3", {}, persona, el("small", {}, ` ${tr(pendientes === 1 ? "{n} pendiente de {total}" : "{n} pendientes de {total}", { n: pendientes, total: suyas.length })}`)),
        ...suyas.map(({ r, t }) => filaTarea(r, t, true)),
      );
    });
}

const porRevisar = (r: Reunion) => r.tareas.some((t) => !t.confirmada);

async function confirmar(r: Reunion, tareas: Tarea[]): Promise<void> {
  await confirmarTareas(tareas.map((t) => t.id));
  tareas.forEach((t) => {
    t.confirmada = true;
    recien.add(t.id);
  });
  if (!porRevisar(r)) editando.delete(r.id);
  filtro = null;
  pintar();
}

function filaRevision(r: Reunion, t: Tarea) {
  let guardado: Promise<unknown> = Promise.resolve();
  const guardar = (cambios: CambiosTarea) =>
    (guardado = intentar(async () => {
      await editarTarea(t.id, cambios);
      Object.assign(t, cambios);
    }));
  const descripcion = el("textarea", { value: conNombres(r, t.descripcion), rows: 1, ariaLabel: tr("Tarea") });
  descripcion.onchange = () => {
    const texto = descripcion.value.trim();
    if (texto) guardar({ descripcion: texto });
    else descripcion.value = conNombres(r, t.descripcion);
  };
  const persona = personaDe(r, t);
  const color = rotulador(r, persona);
  const responsable = selectorDuenio(r, t, (g) => (guardado = g));
  const limite = el("input", { type: "date", value: t.fecha_limite ?? "", ariaLabel: tr("Fecha límite"), className: t.fecha_limite ? "" : "duda" });
  limite.onchange = () => {
    limite.className = limite.value ? "" : "duda";
    guardar({ fecha_limite: limite.value || null });
  };
  const descartar = el("button", { className: "discreto" }, tr("Descartar"));
  descartar.onclick = () => {
    if (descartar.textContent === tr("Descartar")) {
      descartar.textContent = tr("¿Seguro?");
      return;
    }
    void intentar(async () => {
      await descartarTarea(t.id);
      r.tareas = r.tareas.filter((x) => x !== t);
      pintar();
    });
  };
  const aceptar = el("button", {}, tr("Confirmar"));
  aceptar.onclick = () => void guardado.then(() => intentar(() => confirmar(r, [t])));
  const { minuto: cuando, nodos } = cita(r, t, color);
  return el(
    "div",
    { className: "tarea revisar" },
    el("time", {}, cuando),
    el("div", { className: "que" }, descripcion, ...nodos),
    el("div", { className: "quien" }, responsable, limite),
    el("div", { className: "estado" }, ...(t.confirmada ? [el("span", { className: recien.delete(t.id) ? "sellada" : "" }, tr("Confirmada"))] : [aceptar]), descartar),
  );
}

function tareaNueva(r: Reunion) {
  const nueva = el("input", { className: "nueva", placeholder: tr("Añadir una tarea y pulsar Intro"), ariaLabel: tr("Tarea nueva") });
  nueva.onkeydown = (e) => {
    const texto = nueva.value.trim();
    if (e.key !== "Enter" || !texto) return;
    nueva.disabled = true;
    void intentar(async () => {
      r.tareas.push(await crearTarea(r.id, texto));
      editando.add(r.id);
      filtro = null;
      pintar();
    }).finally(() => (nueva.disabled = false));
  };
  return nueva;
}

function bloqueTareas(r: Reunion) {
  const bloque = el("section", { className: "tareas" });
  if (!r.tareas.length) {
    bloque.append(el("h3", {}, tr("Tareas")), el("p", { className: "vacio" }, tr("No se detectaron tareas en esta reunión.")), tareaNueva(r));
    return bloque;
  }
  const cuantas = new Map<string, number>();
  for (const t of r.tareas) cuantas.set(personaDe(r, t), (cuantas.get(personaDe(r, t)) ?? 0) + 1);
  if (filtro !== null && !cuantas.has(filtro)) filtro = null;
  const ficha = (valor: string | null, texto: string, n: number) => {
    const boton = el("button", { className: "ficha", ariaPressed: String(filtro === valor) }, `${esEtiqueta(texto) ? tr(texto) : texto} ${n}`);
    boton.style.background = valor ? rotulador(r, valor) : "";
    boton.onclick = () => {
      filtro = valor;
      pintar();
    };
    return boton;
  };
  const visibles = r.tareas.filter((t) => filtro === null || personaDe(r, t) === filtro);
  const sinConfirmar = visibles.filter((t) => !t.confirmada);
  const revisando = porRevisar(r) || editando.has(r.id);
  const hechas = r.tareas.filter((t) => t.estado === "hecha").length;
  const total = r.tareas.filter((t) => !t.confirmada).length;

  const acciones = el("div", { className: "acciones" });
  if (sinConfirmar.length) {
    const boton = el("button", { className: "principal" }, tr(sinConfirmar.length === 1 ? "Confirmar {n} tarea" : "Confirmar {n} tareas", { n: sinConfirmar.length }));
    boton.onclick = () => void intentar(() => confirmar(r, sinConfirmar));
    acciones.append(boton);
  }
  if (!porRevisar(r)) {
    const editar = el("button", {}, tr(editando.has(r.id) ? "Terminar edición" : "Editar tareas"));
    editar.onclick = () => {
      if (!editando.delete(r.id)) editando.add(r.id);
      pintar();
    };
    acciones.append(editar);
  }

  if (r.tareas.some((t) => t.confirmada)) acciones.append(envioJira(r, pintar));

  bloque.append(
    el(
      "div",
      { className: "encabezado" },
      el("h3", {}, total ? tr(total === 1 ? "{n} tarea por confirmar" : "{n} tareas por confirmar", { n: total }) : tr("Tareas: {hechas} de {total} hechas", { hechas, total: r.tareas.length })),
      acciones,
    ),
    el(
      "div",
      { className: "fichas", role: "group", ariaLabel: tr("Filtrar por persona") },
      ficha(null, tr("Todas"), r.tareas.length),
      ...[...cuantas].map(([persona, n]) => ficha(persona, persona || tr("Sin responsable"), n)),
    ),
    ...visibles.map((t) => (revisando ? filaRevision(r, t) : filaTarea(r, t))),
  );
  const hechos = reconocidos.get(r.id);
  if (hechos && porRevisar(r)) {
    bloque.querySelector(".fichas")!.before(el("p", { className: "reconocidos" }, tr("Reconocidos en Jira por su nombre: {lista}. Revísalo antes de confirmar.", { lista: hechos.join(", ") })));
  }
  if (revisando) bloque.append(tareaNueva(r));
  return bloque;
}

function apartado(titulo: string, ...contenido: Hijo[]) {
  return el("section", { className: "apartado" }, el("h3", {}, titulo), ...contenido);
}

function lista(r: Reunion, elementos: string[]) {
  if (!elementos.length) return el("p", { className: "vacio" }, tr("No se detectaron"));
  return el("ul", {}, ...elementos.map((e) => el("li", {}, conNombres(r, e))));
}

function participantes(r: Reunion) {
  const { conTiempo, filas } = participacion(r);
  if (!filas.length) return el("p", { className: "vacio" }, tr("Sin participantes identificados"));
  return el(
    "div",
    {},
    el("p", { className: "vacio" }, tr(conTiempo ? "Parte de la conversación según el tiempo hablado" : "Parte de la conversación según las palabras dichas")),
    ...filas.map(({ participante, intervenciones, palabras, ms, parte }) => {
      const nombre = el("input", {
        value: participante.nombre ?? "",
        placeholder: tr("Hablante {letra}", { letra: participante.etiqueta }),
        title: tr("Escribe su nombre"),
        maxLength: 60,
      });
      nombre.setAttribute("list", "personas");
      nombre.onchange = () =>
        intentar(async () => {
          const nuevo = nombre.value.trim() || null;
          await nombrar(participante.id, nuevo);
          participante.nombre = nuevo;
          pintar();
        });
      const barra = el("div", { className: "barra" });
      barra.style.width = `${parte * 100}%`;
      barra.style.background = rotulador(r, nombreDe(r, participante.etiqueta));
      const datos = [tr(intervenciones === 1 ? "{n} intervención" : "{n} intervenciones", { n: intervenciones }), tr("{n} palabras", { n: palabras }), ...(conTiempo ? [duracion(ms)] : [])];
      return el(
        "div",
        { className: "participante", title: datos.join(" · ") },
        nombre,
        el("div", { className: "pista" }, barra),
        el("strong", {}, `${Math.round(parte * 100)} %`),
        el("small", {}, datos.join(" · ")),
      );
    }),
  );
}

function detalle(r: Reunion): Hijo[] {
  const eliminar = el("button", { className: "discreto" }, tr("Borrar reunión"));
  eliminar.onclick = () => {
    if (eliminar.textContent === tr("Borrar reunión")) {
      eliminar.textContent = tr("Confirmar borrado");
      return;
    }
    void intentar(async () => {
      await borrar(r.id);
      reuniones = reuniones.filter((x) => x !== r);
      elegida = undefined;
      pintar();
    });
  };
  const cabecera = el(
    "header",
    {},
    el(
      "div",
      {},
      el("h2", {}, r.titulo ?? tr("Reunión sin resumen")),
      el("p", { className: "vacio" }, `${fecha(r.inicio)} · ${duracion(r.duracion_ms)} · ${r.idioma.toUpperCase()}`),
    ),
  );
  const pie = el("footer", {}, eliminar);
  if (!r.resumen) {
    return [cabecera, pedirResumen(r.id, () => void abrir()), pie];
  }
  const transcripcion = el(
    "details",
    { className: "apartado transcripcion" },
    el("summary", {}, tr("Transcripción completa")),
    ...(r.transcripcion ?? []).map((t) =>
      el(
        "p",
        {},
        el("time", {}, minuto(t.inicioMs)),
        el("span", {}, marcado(nombreDe(r, t.hablante), rotulador(r, nombreDe(r, t.hablante))), ` ${t.texto}`),
      ),
    ),
  );
  const nombres = new Set([...miembros, ...r.participantes.flatMap((p) => p.nombre ?? [])]);
  return [
    el("datalist", { id: "personas" }, ...[...nombres].map((value) => el("option", { value }))),
    cabecera,
    bloqueTareas(r),
    apartado(tr("Resumen"), el("p", {}, conNombres(r, r.resumen))),
    el("div", { className: "dos" }, apartado(tr("Conclusiones"), lista(r, r.conclusiones)), apartado(tr("Puntos importantes"), lista(r, r.puntos))),
    apartado(tr("Participantes"), participantes(r)),
    transcripcion,
    pie,
  ];
}

function pintarLista(): void {
  const buscado = $<HTMLInputElement>("buscar").value.toLowerCase();
  const visibles = reuniones.filter((r) =>
    [r.titulo, r.resumen, ...r.participantes.map((p) => p.nombre)].join(" ").toLowerCase().includes(buscado),
  );
  $("lista").replaceChildren(
    ...visibles.map((r) => {
      const item = el(
        "button",
        { className: r.id === elegida ? "item activo" : "item" },
        el("strong", {}, r.titulo ?? tr("Sin resumen")),
        el("small", {}, `${fecha(r.inicio)} · ${duracion(r.duracion_ms)}`),
        ...(porRevisar(r) ? [el("small", { className: "etiqueta" }, tr("Tareas por revisar"))] : []),
      );
      item.onclick = () => {
        elegida = r.id;
        filtro = null;
        pintar();
      };
      return item;
    }),
  );
  if (!visibles.length) $("lista").append(el("p", { className: "vacio" }, tr(reuniones.length ? "Sin resultados" : "Aún no hay reuniones")));
}

function pintar(): void {
  repartirRotuladores();
  const todas = reuniones.flatMap((r) => r.tareas.map((t) => ({ r, t })));
  const tareas = todas.filter(({ t }) => t.confirmada);
  const sinConfirmar = todas.length - tareas.length;
  const pendientes = tareas.filter(({ t }) => t.estado === "pendiente");
  const grabado = duracion(reuniones.reduce((n, r) => n + r.duracion_ms, 0));
  $("cifras").textContent = reuniones.length
    ? `${tr(reuniones.length === 1 ? "{n} reunión, {tiempo} grabados." : "{n} reuniones, {tiempo} grabados.", { n: reuniones.length, tiempo: grabado })} ${tr("Tareas: {revisar} por revisar, {pendientes} pendientes, {hechas} hechas.", { revisar: sinConfirmar, pendientes: pendientes.length, hechas: tareas.length - pendientes.length })}`
    : "";

  for (const nombre of VISTAS) {
    $(`ver-${nombre}`).classList.toggle("activo", vista === nombre);
    $(`vista-${nombre}`).hidden = vista !== nombre;
  }

  elegida ??= reuniones[0]?.id;
  pintarLista();
  const actual = reuniones.find((r) => r.id === elegida);
  $("detalle").replaceChildren(...(actual ? detalle(actual) : [el("p", { className: "vacio" }, tr("Graba tu primera reunión con la extensión."))]));

  const ordenadas = [...tareas].sort(
    (a, b) =>
      Number(a.t.estado === "hecha") - Number(b.t.estado === "hecha") ||
      (a.t.fecha_limite ?? "9999").localeCompare(b.t.fecha_limite ?? "9999"),
  );
  $("vista-tareas").replaceChildren(
    el("h2", {}, tr("Tareas confirmadas")),
    ...(ordenadas.length ? porPersona(ordenadas) : [el("p", { className: "vacio" }, tr(sinConfirmar ? "Confirma las tareas en cada reunión para verlas aquí." : "No hay tareas"))]),
  );
}

// Pone el nombre de Jira a quien se nombró en la reunión; solo donde aún hay tareas por confirmar.
async function asignarPorNombre(): Promise<void> {
  for (const r of reuniones.filter(porRevisar)) {
    const hechos: string[] = [];
    const ocupados = new Set(r.participantes.map((p) => p.nombre));
    for (const p of r.participantes) {
      const miembro = p.nombre ? emparejar(p.nombre, miembros) : undefined;
      // Dos hablantes no pueden ser la misma persona.
      if (!miembro || ocupados.has(miembro)) continue;
      await nombrar(p.id, miembro);
      hechos.push(tr("{nombre} es {miembro}", { nombre: p.nombre!, miembro }));
      ocupados.add(miembro);
      p.nombre = miembro;
    }
    // Quien recibe un encargo sin haber hablado queda escrito por su nombre.
    for (const t of r.tareas) {
      if (t.confirmada || !t.responsable || esEtiqueta(t.responsable)) continue;
      const miembro = emparejar(t.responsable, miembros);
      if (!miembro || miembro === t.responsable) continue;
      const responsable = comoEtiqueta(r, miembro);
      await editarTarea(t.id, { responsable });
      hechos.push(tr("{nombre} es {miembro}", { nombre: t.responsable, miembro }));
      t.responsable = responsable;
    }
    if (hechos.length) reconocidos.set(r.id, hechos);
  }
}

// Si no hay extensión o Jira no está conectado, los nombres se escriben a mano como siempre.
async function cargarMiembros(): Promise<void> {
  const usuario = sesionActual()?.usuario;
  if (!usuario) return;
  try {
    miembros = await pedirExtension<string[]>({ tipo: "jira-miembros", usuario, proyecto: localStorage.getItem("proyecto") ?? undefined });
  } catch {
    miembros = [];
    return;
  }
  await intentar(asignarPorNombre);
  // Sin repintar mientras se escribe en un campo.
  if (!(document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement)) pintar();
}

async function abrir(): Promise<void> {
  const sesion = sesionActual();
  $("portada").hidden = Boolean(sesion);
  $("app").hidden = !sesion;
  $("correo").textContent = sesion?.email ?? "";
  if (!sesion) return;
  await intentar(async () => {
    if (vista === "configuracion") cargarConfiguracion();
    reuniones = await cargarReuniones();
    pintar();
    void cargarMiembros();
  });
}

$<HTMLFormElement>("acceso").onsubmit = async (evento) => {
  evento.preventDefault();
  $("aviso").textContent = tr("Un momento…");
  try {
    const nueva = (evento.submitter as HTMLButtonElement).value === "registrar";
    const email = $<HTMLInputElement>("email").value;
    const password = $<HTMLInputElement>("password").value;
    const sesion = await (nueva ? registrar(email, password) : entrar(email, password));
    $("aviso").textContent = sesion ? "" : tr("Cuenta creada. Confirma tu correo y luego pulsa Entrar.");
    // Sin la extensión instalada, el panel funciona igual.
    if (sesion) await pedirExtension({ tipo: "sesion-entrar", usuario: sesion.usuario, email, password }).catch(() => {});
    await abrir();
  } catch (error) {
    $("aviso").textContent = tr((error as Error).message);
  }
};
$("salir").onclick = () => {
  const usuario = sesionActual()?.usuario;
  if (usuario) void pedirExtension({ tipo: "sesion-salir", usuario }).catch(() => {});
  salir();
  reuniones = [];
  elegida = undefined;
  void abrir();
};
$("actualizar").onclick = () => void abrir();
$("buscar").oninput = pintarLista;
// Cada proyecto de Jira tiene sus propios miembros.
document.addEventListener("proyecto", () => void cargarMiembros());
for (const nombre of VISTAS) {
  $(`ver-${nombre}`).onclick = () => {
    vista = nombre;
    if (nombre === "configuracion") cargarConfiguracion();
    pintar();
  };
}
iniciarPreferencias();
void abrir();
