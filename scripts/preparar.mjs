// La configuración propia no está en el repositorio: se crea a partir del ejemplo.
import { constants, copyFileSync, existsSync } from "node:fs";

const ruta = (p) => new URL(`../${p}`, import.meta.url);
if (!existsSync(ruta("src/config.ts"))) {
  copyFileSync(ruta("src/config.ejemplo.ts"), ruta("src/config.ts"), constants.COPYFILE_EXCL);
}
