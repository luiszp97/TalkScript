// Sirve el panel en local sin que el navegador guarde copias: tras compilar, basta recargar.
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../dist-web", import.meta.url));
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" };

createServer((peticion, respuesta) => {
  let archivo = "";
  try {
    archivo = normalize(join(raiz, decodeURIComponent(new URL(peticion.url, "http://x").pathname)));
    if (archivo !== raiz && !archivo.startsWith(raiz + sep)) throw new Error();
    if (statSync(archivo).isDirectory()) archivo = join(archivo, "index.html");
    statSync(archivo);
  } catch {
    respuesta.writeHead(404).end("No encontrado");
    return;
  }
  respuesta.writeHead(200, { "Content-Type": TIPOS[extname(archivo)] ?? "application/octet-stream", "Cache-Control": "no-store" });
  createReadStream(archivo).pipe(respuesta);
}).listen(5180, "127.0.0.1", () => console.log("Panel en http://localhost:5180"));
