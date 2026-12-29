# Talkscript

Extensión de Chrome y panel web que graban una reunión de Google Meet, la transcriben separando a los hablantes y convierten lo acordado en tareas que, una vez confirmadas, se envían a Jira.

## Qué hace

- Graba el audio de la pestaña y el micrófono, sin añadir un bot a la llamada.
- Genera resumen, puntos importantes, conclusiones y tareas en español o inglés.
- Asigna cada tarea a quien la asumió y muestra la frase de la que salió.
- Cruza los nombres dichos en la reunión con los miembros del proyecto de Jira.
- Interfaz en español e inglés, con tema claro y oscuro.

## Cómo funciona

Extensión (audio) → AssemblyAI (transcripción y resumen con un modelo Claude) → Supabase (datos) → Jira.

El audio se guarda en el navegador y se envía a AssemblyAI solo para transcribirlo; no se sube a la base de datos. Las claves de AssemblyAI y Jira las pone cada persona y se quedan en su extensión.

## Instalar

1. Crea un proyecto en [Supabase](https://supabase.com) y ejecuta en el **SQL Editor**, por orden: `supabase/esquema.sql`, `002_confirmar_tareas.sql`, `003_jira.sql` y `004_cita.sql`.
2. Copia `src/config.ejemplo.ts` como `src/config.ts` y rellena la URL del proyecto, la clave **publishable** (nunca la secreta) y la dirección del panel.
3. `npm install` y `npm run build`.
4. En `chrome://extensions`, activa el modo de desarrollador, pulsa **Cargar descomprimida** y elige `dist`.

## Panel web

En local: `npm run web` y abre http://localhost:5180. Para publicarlo, sube la carpeta `dist-web` a cualquier alojamiento de archivos estáticos, pon su dirección en `PANEL_URL`, vuelve a compilar y recarga la extensión.

Con Netlify conectado al repositorio (rama `main`), `netlify.toml` ya indica cómo compilar. Define en el sitio las variables `SUPABASE_URL`, `SUPABASE_CLAVE` (la publishable) y `PANEL_URL`.

## Claves de cada persona

Se configuran en **Configuración**, en el panel (se abre desde la extensión):

- **AssemblyAI:** clave de API. El resumen usa su LLM Gateway, que necesita saldo de pago.
- **Jira:** dirección del sitio, correo y un token de API sin scopes.

## Usar

1. Entra a la reunión en Google Meet y avisa de que vas a grabar.
2. Pulsa el icono de Talkscript, elige el idioma del resumen y pulsa **Grabar**. Tu micrófono se graba aunque estés silenciado en la reunión.
3. Al **Finalizar**, abre el panel, revisa las tareas, confírmalas y envíalas a Jira.

## Créditos

Tipografía [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk), bajo SIL Open Font License (`public/fuentes/OFL.txt`).
