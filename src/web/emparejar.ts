const palabras = (texto: string) =>
  texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// El miembro que corresponde a un nombre dicho en la reunión ("Ana" → "Ana Ruiz").
// Si encaja con varios, o con ninguno, no se adivina.
export function emparejar(nombre: string, miembros: string[]): string | undefined {
  const dichas = palabras(nombre);
  if (!dichas.length) return undefined;
  const iguales = miembros.filter((m) => palabras(m).join(" ") === dichas.join(" "));
  const posibles = iguales.length ? iguales : miembros.filter((m) => dichas.every((p) => palabras(m).includes(p)));
  return posibles.length === 1 ? posibles[0] : undefined;
}
