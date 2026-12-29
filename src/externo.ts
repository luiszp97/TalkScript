// Peticiones del panel web. Las claves se guardan aquí y nunca se devuelven.
import { guardarAjustes, leerAjustes } from "./ajustes.js";
import { crear, direccion, guardarCuenta, leerCuenta, miembros, proyectos, reasignar } from "./jira.js";
import type { Configuracion, OrdenPanel } from "./tipos.js";

function configuracion(usuario: string): Configuracion {
  const { assemblyai, modelo, automatico } = leerAjustes(usuario);
  const jira = leerCuenta(usuario);
  return { tieneClave: Boolean(assemblyai), modelo, automatico, jiraSitio: jira.sitio, jiraCorreo: jira.correo, tieneToken: Boolean(jira.token) };
}

export async function atenderPanel(orden: Exclude<OrdenPanel, { tipo: `grabacion-${string}` | `sesion-${string}` }>): Promise<unknown> {
  const { usuario } = orden;
  switch (orden.tipo) {
    case "config-leer":
      return configuracion(usuario);
    case "config-ia": {
      const anterior = leerAjustes(usuario);
      // Sin clave nueva se conserva la guardada; null la borra.
      const assemblyai = orden.clave === null ? "" : orden.clave || anterior.assemblyai;
      guardarAjustes({ assemblyai, modelo: orden.modelo, automatico: orden.automatico }, usuario);
      return configuracion(usuario);
    }
    case "config-jira": {
      const anterior = leerCuenta(usuario);
      const token = orden.token === null ? "" : orden.token || anterior.token;
      const cuenta =
        orden.token === null ? { sitio: "", correo: "", token: "" } : { sitio: direccion(orden.sitio), correo: orden.correo, token };
      guardarCuenta(cuenta, usuario);
      return configuracion(usuario);
    }
    case "jira-proyectos":
      return proyectos(usuario);
    case "jira-miembros":
      return miembros(orden.proyecto, usuario);
    case "jira-asignar":
      return reasignar(orden.clave, orden.responsable, usuario);
    case "jira-crear":
      return crear(orden.tarea, orden.proyecto, usuario);
  }
}
