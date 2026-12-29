// Idioma de la interfaz y tema. El texto en español es la clave; aquí va solo el inglés.
const INGLES: Record<string, string> = {
  // Portada
  "Lo que se dijo en el Meet,": "What was said in the Meet",
  "ya es tarea": "is already a task",
  "Talkscript graba la reunión, reparte las tareas a quien las asumió y, cuando tú las confirmas, las envía a Jira.":
    "Talkscript records the meeting, hands each task to whoever took it on and, once you confirm them, sends them to Jira.",
  "Ejemplo ficticio": "Fictional example",
  "Sí, yo preparo el informe para el viernes.": "Yes, I'll prepare the report for Friday.",
  "Yo me encargo de la sala.": "I'll take care of the room.",
  "Lo reviso antes de que salga.": "I'll check it before it goes out.",
  "Preparar el informe de ventas": "Prepare the sales report",
  "· vie 8 ene": "· Fri, Jan 8",
  "Confirmada, enviada a Jira": "Confirmed, sent to Jira",
  "Entra a tus reuniones": "Sign in to your meetings",
  "Con la misma cuenta de la extensión.": "Use the same account as the extension.",
  "Correo": "Email",
  "Contraseña": "Password",
  "Entrar": "Sign in",
  "¿Sin cuenta? Créala desde la extensión.": "No account? Create it from the extension.",
  "De la llamada a Jira": "From the call to Jira",
  "Graba desde la pestaña del Meet": "Record from the Meet tab",
  "Elige el idioma del resumen y pulsa Grabar. No entra ningún bot en la llamada. Avisa a los participantes de que grabas.":
    "Pick the summary language and press Record. No bot joins the call. Tell participants you are recording.",
  "Revisa lo que se prometió": "Review what was promised",
  "Cada tarea llega con su responsable y la frase de la que salió. Corrige, descarta o añade.":
    "Each task arrives with its owner and the sentence it came from. Fix, discard or add.",
  "Confirma y envía": "Confirm and send",
  "Nada llega a Jira sin que una persona lo confirme.": "Nothing reaches Jira until a person confirms it.",
  "Cómo funciona por dentro": "How it works inside",
  "Extensión": "Extension",
  "Captura el audio de la pestaña y tu micrófono.": "Captures the tab audio and your microphone.",
  "Transcribe y separa a los hablantes.": "Transcribes and separates speakers.",
  "Resume y asigna las tareas, sin inventarlas.": "Summarizes and assigns tasks, without making them up.",
  "Guarda las reuniones; cada cuenta ve solo las suyas.": "Stores meetings; each account sees only its own.",
  "Recibe las tareas confirmadas.": "Receives the confirmed tasks.",
  "El audio se queda en tu navegador y se envía a AssemblyAI solo para transcribirlo. Tus claves de AssemblyAI y Jira se guardan en la extensión, no en nuestra base de datos.":
    "Audio stays in your browser and is sent to AssemblyAI only to be transcribed. Your AssemblyAI and Jira keys are kept in the extension, not in our database.",

  // Panel
  "Talkscript · Tus reuniones": "Talkscript · Your meetings",
  "Reuniones": "Meetings",
  "Tareas": "Tasks",
  "Configuración": "Settings",
  "Actualizar": "Refresh",
  "Salir": "Sign out",
  "Un momento…": "One moment…",
  "Buscar reunión o persona": "Search meeting or person",
  "Buscar": "Search",
  "Marcar como hecha": "Mark as done",
  "Sin responsable": "Unassigned",
  "Sin fecha": "No date",
  "Confirmada": "Confirmed",
  "En Jira": "In Jira",
  "En Jira:": "In Jira:",
  "Sin identificar (ponles nombre en su reunión)": "Unidentified (name them in their meeting)",
  "{n} pendiente de {total}": "{n} open of {total}",
  "{n} pendientes de {total}": "{n} open of {total}",
  "Tarea": "Task",
  "Responsable": "Owner",
  "Fecha límite": "Due date",
  "Descartar": "Discard",
  "¿Seguro?": "Sure?",
  "Confirmar": "Confirm",
  "Añadir una tarea y pulsar Intro": "Add a task and press Enter",
  "Tarea nueva": "New task",
  "No se detectaron tareas en esta reunión.": "No tasks were detected in this meeting.",
  "Confirmar {n} tarea": "Confirm {n} task",
  "Confirmar {n} tareas": "Confirm {n} tasks",
  "Terminar edición": "Done editing",
  "Editar tareas": "Edit tasks",
  "{n} tarea por confirmar": "{n} task to confirm",
  "{n} tareas por confirmar": "{n} tasks to confirm",
  "Tareas: {hechas} de {total} hechas": "Tasks: {hechas} of {total} done",
  "Filtrar por persona": "Filter by person",
  "Todas": "All",
  "Reconocidos en Jira por su nombre: {lista}. Revísalo antes de confirmar.": "Matched in Jira by name: {lista}. Check it before confirming.",
  "{nombre} es {miembro}": "{nombre} is {miembro}",
  "No se detectaron": "None detected",
  "Sin participantes identificados": "No participants identified",
  "Parte de la conversación según el tiempo hablado": "Share of the conversation by speaking time",
  "Parte de la conversación según las palabras dichas": "Share of the conversation by words spoken",
  "Hablante {letra}": "Speaker {letra}",
  "Escribe su nombre": "Type their name",
  "{n} intervención": "{n} turn",
  "{n} intervenciones": "{n} turns",
  "{n} palabras": "{n} words",
  "Borrar reunión": "Delete meeting",
  "Confirmar borrado": "Confirm deletion",
  "Reunión sin resumen": "Meeting without summary",
  "Transcripción completa": "Full transcript",
  "Resumen": "Summary",
  "Conclusiones": "Conclusions",
  "Puntos importantes": "Key points",
  "Participantes": "Participants",
  "Sin resumen": "No summary",
  "Tareas por revisar": "Tasks to review",
  "Sin resultados": "No results",
  "Aún no hay reuniones": "No meetings yet",
  "{n} reunión, {tiempo} grabados.": "{n} meeting, {tiempo} recorded.",
  "{n} reuniones, {tiempo} grabados.": "{n} meetings, {tiempo} recorded.",
  "Tareas: {revisar} por revisar, {pendientes} pendientes, {hechas} hechas.": "Tasks: {revisar} to review, {pendientes} open, {hechas} done.",
  "Graba tu primera reunión con la extensión.": "Record your first meeting with the extension.",
  "Tareas confirmadas": "Confirmed tasks",
  "Confirma las tareas en cada reunión para verlas aquí.": "Confirm tasks in each meeting to see them here.",
  "No hay tareas": "No tasks",

  // Jira y resumen desde el panel
  "Enviar a Jira…": "Send to Jira…",
  "Consultando Jira…": "Checking Jira…",
  "Proyecto de Jira": "Jira project",
  "Enviar {n} a Jira": "Send {n} to Jira",
  "Enviando {n} de {total}…": "Sending {n} of {total}…",
  "Enviadas {n} de {total}. {fallo}": "Sent {n} of {total}. {fallo}",
  "Enviadas: {lista}": "Sent: {lista}",
  "sin asignar": "unassigned",
  "sin fecha": "no date",
  "Para enviar a Jira, ejecuta supabase/003_jira.sql en Supabase y pulsa Actualizar.": "To send to Jira, run supabase/003_jira.sql in Supabase and press Refresh.",
  "Transcribir y resumir": "Transcribe and summarize",
  "Buscando la grabación…": "Looking for the recording…",
  "Esta reunión aún no tiene resumen. Se genera con el audio guardado en la extensión y se cobra en tu cuenta de AssemblyAI.":
    "This meeting has no summary yet. It is generated from the audio stored in the extension and billed to your AssemblyAI account.",
  "Reintentar": "Retry",
  "El audio de esta reunión no está en este navegador.": "The audio for this meeting is not in this browser.",
  "Resumiendo…": "Summarizing…",
  "Transcribiendo… puede tardar unos minutos.": "Transcribing… it can take a few minutes.",
  "El resumen ya está hecho. Pulsa Actualizar.": "The summary is ready. Press Refresh.",
  "Enviando a la extensión…": "Sending to the extension…",

  // Configuración
  "Inteligencia artificial": "Artificial intelligence",
  "Clave de AssemblyAI": "AssemblyAI key",
  "Modelo del resumen": "Summary model",
  "Resumir al finalizar cada reunión": "Summarize when each meeting ends",
  "El consumo se cobra en tu cuenta de AssemblyAI. El resumen necesita saldo de pago.": "Usage is billed to your AssemblyAI account. Summaries need paid balance.",
  "Guardar": "Save",
  "Borrar clave": "Delete key",
  "Dirección de tu Jira": "Your Jira address",
  "Correo de Atlassian": "Atlassian email",
  "Token de API": "API token",
  "Crear un token de API": "Create an API token",
  "con el botón «Create API token», sin scopes.": "with the «Create API token» button, without scopes.",
  "Guardar y probar": "Save and test",
  "Desconectar": "Disconnect",
  "Las claves se guardan en la extensión de este navegador, no en el servidor.": "Keys are stored in this browser's extension, not on the server.",
  "Guardada. Escribe otra para cambiarla": "Saved. Type another to change it",
  "Pega tu clave": "Paste your key",
  "Guardado. Escribe otro para cambiarlo": "Saved. Type another to change it",
  "Pega tu token": "Paste your token",
  "Guardado.": "Saved.",
  "Jira desconectado.": "Jira disconnected.",
  "Conectado. Proyectos: {lista}": "Connected. Projects: {lista}",

  // Extensión
  "Crear cuenta": "Create account",
  "Cuenta creada. Confirma tu correo y luego pulsa Entrar.": "Account created. Confirm your email, then press Sign in.",
  "Abrir panel de reuniones": "Open meetings panel",
  "Lista para grabar": "Ready to record",
  "Grabando": "Recording",
  "En pausa": "Paused",
  "Grabar": "Record",
  "Pausar": "Pause",
  "Reanudar": "Resume",
  "Finalizar": "Finish",
  "Idioma del resumen": "Summary language",
  "Avisa de que vas a grabar. Silenciarte en la reunión no silencia la grabación: usa Pausar.":
    "Say that you are recording. Muting yourself in the meeting does not mute the recording: use Pause.",
  "Ajustes de IA": "AI settings",
  "Conexión con Jira": "Jira connection",
  "Grabaciones": "Recordings",
  "Copiar": "Copy",
  "Copiado": "Copied",
  "Descargar resumen": "Download summary",
  "Descargar audio": "Download audio",
  "Borrar": "Delete",
  "interrumpida": "interrupted",
  "Transcribiendo… puedes cerrar esta ventana.": "Transcribing… you can close this window.",
  "El proceso se interrumpió.": "The process was interrupted.",
  "No se pudo borrar: {detalle}": "Could not delete: {detalle}",
  "No se pudo sincronizar: {detalle}": "Could not sync: {detalle}",
  "Permiso de micrófono - Talkscript": "Microphone permission - Talkscript",
  "Permiso de micrófono": "Microphone permission",
  "Talkscript necesita tu micrófono para grabar tu voz en las reuniones. Acepta el aviso del navegador.":
    "Talkscript needs your microphone to record your voice in meetings. Accept the browser prompt.",
  "Permiso concedido. Cierra esta pestaña, vuelve a la reunión y pulsa Grabar.": "Permission granted. Close this tab, go back to the meeting and press Record.",
  "No se concedió el permiso. Actívalo desde el icono de la barra de direcciones y recarga esta página.":
    "Permission was not granted. Enable it from the address bar icon and reload this page.",

  "Otro nombre…": "Another name…",
  "Nombre del responsable": "Owner name",
  "Se cambió aquí, pero en Jira no se encontró a {nombre}: {clave} queda como estaba.": "Changed here, but {nombre} was not found in Jira: {clave} stays as it was.",

  // Errores
  "Abre la ventana de Talkscript desde la pestaña de la reunión y vuelve a grabar.": "Open the Talkscript window from the meeting tab and record again.",
  "Abre este panel desde el enlace de la extensión Talkscript, en el mismo navegador.": "Open this panel from the link in the Talkscript extension, in the same browser.",
  "La extensión no respondió. Recárgala y vuelve a abrir el panel.": "The extension did not respond. Reload it and open the panel again.",
  "Entra en la extensión con la misma cuenta del panel.": "Sign in to the extension with the same account as the panel.",
  "Esta reunión aún se está grabando.": "This meeting is still being recorded.",
  "Guarda tu clave de AssemblyAI en Configuración.": "Save your AssemblyAI key in Settings.",
  "No se detectó voz en la grabación.": "No speech was detected in the recording.",
  "No se pudo guardar parte del audio. Revisa el espacio en disco.": "Part of the audio could not be saved. Check disk space.",
  "Inicia sesión de nuevo.": "Sign in again.",
  "El resumen quedó cortado. Prueba con otro modelo.": "The summary was cut off. Try another model.",
  "El modelo no devolvió el formato esperado. Reintenta o cambia de modelo.": "The model did not return the expected format. Retry or change the model.",
  "AssemblyAI (resumen): {detalle}": "AssemblyAI (summary): {detalle}",
  "La dirección de Jira debe ser como https://tu-sitio.atlassian.net": "The Jira address must look like https://your-site.atlassian.net",
  "Conecta Jira en Configuración: dirección, correo y token.": "Connect Jira in Settings: address, email and token.",
  "Jira rechazó el correo o el token. Usa un token sin scopes, creado con ese correo.": "Jira rejected the email or token. Use a token without scopes, created with that email.",
  "No hay proyectos donde puedas crear tareas.": "There are no projects where you can create tasks.",
  "Ese proyecto no permite crear tareas.": "That project does not allow creating tasks.",

  // Selectores
  "Idioma de la app": "App language",
  "Tema": "Theme",
  "Sistema": "System",
  "Claro": "Light",
  "Oscuro": "Dark",
};

export const lengua = (): "es" | "en" => (localStorage.getItem("lengua") === "en" ? "en" : "es");
export const locale = () => (lengua() === "en" ? "en-US" : "es");

const escapar = (s: string) => s.replace(/[.*+?^$()|[\]\\]/g, "\\$&");

export function t(texto: string, datos: Record<string, string | number> = {}): string {
  let salida = texto;
  if (lengua() === "en") {
    salida = INGLES[texto] ?? salida;
    // Mensajes que llegan ya armados (errores): se reconocen por su plantilla.
    if (salida === texto && !Object.keys(datos).length) {
      for (const [clave, ingles] of Object.entries(INGLES)) {
        if (!clave.includes("{")) continue;
        const patron = new RegExp(`^${escapar(clave).replace(/\{(\w+)\}/g, "(?<$1>.+?)")}$`);
        const grupos = patron.exec(texto)?.groups;
        if (grupos) return ingles.replace(/\{(\w+)\}/g, (_, n: string) => grupos[n] ?? "");
      }
    }
  }
  return salida.replace(/\{(\w+)\}/g, (todo, n: string) => (n in datos ? String(datos[n]) : todo));
}

// El HTML está escrito en español: en inglés se sustituye al cargar.
function traducirPagina(): void {
  if (lengua() !== "en") return;
  const textos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let nodo = textos.nextNode(); nodo; nodo = textos.nextNode()) {
    const limpio = nodo.textContent!.trim();
    if (INGLES[limpio]) nodo.textContent = nodo.textContent!.replace(limpio, INGLES[limpio]!);
  }
  for (const atributo of ["placeholder", "aria-label", "title"]) {
    for (const elemento of document.querySelectorAll(`[${atributo}]`)) {
      const valor = elemento.getAttribute(atributo)!;
      if (INGLES[valor]) elemento.setAttribute(atributo, INGLES[valor]!);
    }
  }
  document.title = INGLES[document.title] ?? document.title;
}

export function iniciarPreferencias(): void {
  const oscuro = matchMedia("(prefers-color-scheme: dark)");
  const elegido = () => localStorage.getItem("tema") ?? "sistema";
  const aplicar = () => {
    const tema = elegido();
    document.documentElement.dataset.tema = tema === "sistema" ? (oscuro.matches ? "oscuro" : "claro") : tema;
  };
  oscuro.addEventListener("change", aplicar);
  aplicar();
  document.documentElement.lang = lengua();
  traducirPagina();

  const marcar = () =>
    document.querySelectorAll<HTMLInputElement>(".tema input").forEach((opcion) => (opcion.checked = opcion.value === elegido()));
  marcar();
  for (const opcion of document.querySelectorAll<HTMLInputElement>(".tema input")) {
    opcion.onchange = () => {
      localStorage.setItem("tema", opcion.value);
      marcar();
      aplicar();
    };
  }
  for (const opcion of document.querySelectorAll<HTMLInputElement>(".lengua input")) {
    opcion.checked = opcion.value === lengua();
    opcion.onchange = () => {
      localStorage.setItem("lengua", opcion.value);
      // Un instante para ver el pulgar deslizarse antes de recargar.
      setTimeout(() => location.reload(), 220);
    };
  }
}
