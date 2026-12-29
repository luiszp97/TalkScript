import type { Grabacion } from "./tipos.js";

let conexion: Promise<IDBDatabase> | undefined;

function abrir(): Promise<IDBDatabase> {
  return (conexion ??= new Promise((resolve, reject) => {
    const peticion = indexedDB.open("acta", 1);
    peticion.onupgradeneeded = () => {
      peticion.result.createObjectStore("grabaciones", { keyPath: "id" });
      peticion.result.createObjectStore("trozos", { keyPath: ["id", "n"] });
    };
    peticion.onsuccess = () => resolve(peticion.result);
    peticion.onerror = () => reject(peticion.error);
  }));
}

function terminar(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

function leer<T>(peticion: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    peticion.onsuccess = () => resolve(peticion.result);
    peticion.onerror = () => reject(peticion.error);
  });
}

const trozosDe = (id: string) => IDBKeyRange.bound([id, 0], [id, Infinity]);

export async function guardarGrabacion(grabacion: Grabacion): Promise<void> {
  const tx = (await abrir()).transaction("grabaciones", "readwrite");
  tx.objectStore("grabaciones").put(grabacion);
  await terminar(tx);
}

export async function guardarTrozo(grabacion: Grabacion, n: number, audio: Blob): Promise<void> {
  const tx = (await abrir()).transaction(["grabaciones", "trozos"], "readwrite");
  tx.objectStore("trozos").put({ id: grabacion.id, n, audio });
  tx.objectStore("grabaciones").put(grabacion);
  await terminar(tx);
}

export async function listarGrabaciones(): Promise<Grabacion[]> {
  const tx = (await abrir()).transaction("grabaciones");
  const todas = await leer<Grabacion[]>(tx.objectStore("grabaciones").getAll());
  return todas.sort((a, b) => b.inicio - a.inicio);
}

export async function leerAudio(id: string): Promise<Blob> {
  const tx = (await abrir()).transaction("trozos");
  const trozos = await leer<{ audio: Blob }[]>(tx.objectStore("trozos").getAll(trozosDe(id)));
  return new Blob(trozos.map((t) => t.audio), { type: "audio/webm" });
}

export async function borrarGrabacion(id: string): Promise<void> {
  const tx = (await abrir()).transaction(["grabaciones", "trozos"], "readwrite");
  tx.objectStore("grabaciones").delete(id);
  tx.objectStore("trozos").delete(trozosDe(id));
  await terminar(tx);
}

export async function leerGrabacion(id: string): Promise<Grabacion | undefined> {
  const tx = (await abrir()).transaction("grabaciones");
  return leer<Grabacion | undefined>(tx.objectStore("grabaciones").get(id));
}

// Lee y escribe en la misma transacción para no pisar cambios hechos desde otra página.
export async function actualizarGrabacion(id: string, cambio: (g: Grabacion) => Grabacion): Promise<void> {
  const tx = (await abrir()).transaction("grabaciones", "readwrite");
  const almacen = tx.objectStore("grabaciones");
  const peticion = almacen.get(id);
  peticion.onsuccess = () => {
    if (peticion.result) almacen.put(cambio(peticion.result));
  };
  await terminar(tx);
}
