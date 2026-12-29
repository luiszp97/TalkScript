import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const ruta = (p) => new URL(`../${p}`, import.meta.url);

cpSync(ruta("public"), ruta("dist"), { recursive: true });

// El panel web comparte la configuración y el acceso con la extensión.
cpSync(ruta("web"), ruta("dist-web"), { recursive: true });
for (const archivo of ["config.js", "supabase.js", "prefs.js", "web"]) {
  cpSync(ruta(`dist/${archivo}`), ruta(`dist-web/${archivo}`), { recursive: true });
}
rmSync(ruta("dist/web"), { recursive: true });

// Marca compartida (colores y tipografía).
for (const archivo of ["marca.css", "fuentes", "iconos"]) {
  cpSync(ruta(`public/${archivo}`), ruta(`dist-web/${archivo}`), { recursive: true });
}

// La extensión solo confía en el panel configurado en src/config.ts.
const { PANEL_URL } = await import(ruta("dist/config.js"));
if (PANEL_URL) {
  const manifiesto = JSON.parse(readFileSync(ruta("dist/manifest.json"), "utf8"));
  const { protocol, hostname } = new URL(PANEL_URL);
  manifiesto.externally_connectable.matches = [`${protocol}//${hostname}/*`];
  writeFileSync(ruta("dist/manifest.json"), JSON.stringify(manifiesto, null, 2) + "\n");
}
