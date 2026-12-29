import { guardarGrabacion, guardarTrozo } from "./db.js";
import type { Grabacion, Idioma } from "./tipos.js";

export class Grabadora {
  private recorder: MediaRecorder;
  private escrituras: Promise<void> = Promise.resolve();
  private trozos = 0;
  private acumuladoMs = 0;
  private desde = 0;
  readonly grabacion: Grabacion;
  error?: string;

  private constructor(
    private contexto: AudioContext,
    private entradas: MediaStream[],
    salida: MediaStream,
    idioma: Idioma,
    usuario?: string,
  ) {
    this.grabacion = { id: crypto.randomUUID(), inicio: Date.now(), idioma, duracionMs: 0, finalizada: false, usuario };
    this.recorder = new MediaRecorder(salida, { mimeType: "audio/webm;codecs=opus", audioBitsPerSecond: 32_000 });
    this.recorder.ondataavailable = ({ data }) => {
      if (data.size > 0) this.guardar(data);
    };
  }

  static async iniciar(pestana: MediaStream, microfono: MediaStream, idioma: Idioma, usuario?: string): Promise<Grabadora> {
    const contexto = new AudioContext();
    await contexto.resume();
    const mezcla = contexto.createMediaStreamDestination();
    const audioPestana = contexto.createMediaStreamSource(pestana);
    audioPestana.connect(mezcla);
    // Capturar la pestaña la silencia: hay que devolver su audio a los altavoces.
    audioPestana.connect(contexto.destination);
    contexto.createMediaStreamSource(microfono).connect(mezcla);

    const grabadora = new Grabadora(contexto, [pestana, microfono], mezcla.stream, idioma, usuario);
    await guardarGrabacion(grabadora.grabacion);
    grabadora.recorder.start(5000);
    grabadora.desde = performance.now();
    return grabadora;
  }

  get pausada(): boolean {
    return this.recorder.state === "paused";
  }

  get duracionMs(): number {
    const enCurso = this.recorder.state === "recording" ? performance.now() - this.desde : 0;
    return this.acumuladoMs + enCurso;
  }

  pausar(): void {
    if (this.recorder.state !== "recording") return;
    this.acumuladoMs = this.duracionMs;
    this.recorder.requestData();
    this.recorder.pause();
  }

  reanudar(): void {
    if (this.recorder.state !== "paused") return;
    this.recorder.resume();
    this.desde = performance.now();
  }

  async finalizar(): Promise<void> {
    this.acumuladoMs = this.duracionMs;
    if (this.recorder.state !== "inactive") {
      const parada = new Promise((resolve) => (this.recorder.onstop = resolve));
      this.recorder.stop();
      await parada;
    }
    this.entradas.forEach((stream) => stream.getTracks().forEach((pista) => pista.stop()));
    await this.contexto.close();
    await this.escrituras;
    await guardarGrabacion({ ...this.grabacion, duracionMs: this.acumuladoMs, finalizada: true });
  }

  private guardar(audio: Blob): void {
    const n = this.trozos++;
    const grabacion = { ...this.grabacion, duracionMs: this.duracionMs };
    this.escrituras = this.escrituras
      .then(() => guardarTrozo(grabacion, n, audio))
      .catch(() => {
        this.error = "No se pudo guardar parte del audio. Revisa el espacio en disco.";
      });
  }
}
