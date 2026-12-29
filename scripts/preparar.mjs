// La configuración propia no está en el repositorio. Si falta src/config.ts se crea
// con las variables de entorno (Netlify) o, si no hay, a partir del ejemplo.
import { constants, copyFileSync, existsSync, writeFileSync } from "node:fs";

const ruta = (p) => new URL(`../${p}`, import.meta.url);
const { SUPABASE_URL, SUPABASE_CLAVE, PANEL_URL, URL: sitio, NETLIFY } = process.env;

// La clave secreta acabaría publicada en el panel: se rechaza.
const rol = (clave) => {
  try {
    return JSON.parse(Buffer.from(clave.split(".")[1], "base64url")).role;
  } catch {
    return "";
  }
};
if (SUPABASE_CLAVE?.startsWith("sb_secret_") || rol(SUPABASE_CLAVE ?? "") === "service_role") {
  throw new Error("SUPABASE_CLAVE es la clave secreta. Usa la publishable.");
}
if (NETLIFY && !(SUPABASE_URL && SUPABASE_CLAVE)) {
  throw new Error("Faltan SUPABASE_URL y SUPABASE_CLAVE en las variables de entorno de Netlify.");
}

if (!existsSync(ruta("src/config.ts"))) {
  if (SUPABASE_URL && SUPABASE_CLAVE) {
    const valores = { SUPABASE_URL, SUPABASE_CLAVE, PANEL_URL: PANEL_URL || sitio || "http://localhost:5180" };
    const lineas = Object.entries(valores).map(([nombre, valor]) => `export const ${nombre} = ${JSON.stringify(valor)};`);
    writeFileSync(ruta("src/config.ts"), `${lineas.join("\n")}\n`, { flag: "wx" });
  } else {
    copyFileSync(ruta("src/config.ejemplo.ts"), ruta("src/config.ts"), constants.COPYFILE_EXCL);
  }
}
