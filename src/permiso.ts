import { iniciarPreferencias, t as tr } from "./prefs.js";

iniciarPreferencias();
const mensaje = document.querySelector("#mensaje")!;

try {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  stream.getTracks().forEach((pista) => pista.stop());
  mensaje.textContent = tr("Permiso concedido. Cierra esta pestaña, vuelve a la reunión y pulsa Grabar.");
} catch {
  mensaje.textContent = tr("No se concedió el permiso. Actívalo desde el icono de la barra de direcciones y recarga esta página.");
}
