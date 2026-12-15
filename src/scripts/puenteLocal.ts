/**
 * Cliente del puente local seguro (`astro dev` <-> `../roadmap-practica/entregas/`).
 * - El token CSRF efímero vive únicamente en memoria de ejecución (jamás en localStorage).
 * - En GitHub Pages (producción estática), `consultarPuenteLocal()` devuelve `{ conectado: false }`
 *   limpiamente y la interfaz ofrece el modo portátil para móvil.
 */

export interface EstadoPuenteLocal {
  conectado: boolean;
  autoEvaluador?: boolean;
  destinoBase?: string;
  archivosCodigo?: string[];
}

export interface AudioEntregaLocal {
  numero: number;
  mime: string;
  base64: string;
}

export interface ItemEvaluacionEntrevistador {
  indice?: number;
  /** Id del `<Cronometro>` / ejercicio evaluado, para la nota y la cola de sábados. */
  ejercicioId?: string;
  titulo: string;
  puntaje: number;
  maximo: number;
  aciertos: string;
  porMejorar: string;
}

export interface EvaluacionEntrevistador {
  claseId: string;
  esPrueba?: boolean;
  evaluadoEn: string;
  resumenGeneral: string;
  items: ItemEvaluacionEntrevistador[];
}

let tokenMemoria: string | null = null;

function esEntornoLoopback(): boolean {
  if (typeof window === "undefined") return false;
  const h = window.location.hostname;
  return h === "localhost" || h === "127.0.0.1" || h === "[::1]";
}

export async function consultarPuenteLocal(claseId = ""): Promise<EstadoPuenteLocal> {
  if (!esEntornoLoopback()) {
    return { conectado: false };
  }
  try {
    const qs = claseId ? `?claseId=${encodeURIComponent(claseId)}` : "";
    const resp = await fetch(`/roadmap-dev/__puente-local/estado/${qs}`, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!resp.ok) return { conectado: false };
    const json = (await resp.json()) as {
      conectado?: boolean;
      autoEvaluador?: boolean;
      token?: string;
      destinoBase?: string;
      archivosCodigo?: string[];
    };
    if (!json.conectado || typeof json.token !== "string") {
      return { conectado: false };
    }
    tokenMemoria = json.token;
    return {
      conectado: true,
      autoEvaluador: Boolean(json.autoEvaluador),
      destinoBase: json.destinoBase ?? "roadmap-practica/entregas",
      archivosCodigo: Array.isArray(json.archivosCodigo) ? json.archivosCodigo : [],
    };
  } catch {
    return { conectado: false };
  }
}

const MAX_BASE64_POR_TANDA = 9 * 1024 * 1024;

/** Reparte los audios en tandas cuyo base64 sumado no pase de ~9 MB. Siempre devuelve al menos una tanda. */
export function repartirAudios(audios: AudioEntregaLocal[]): AudioEntregaLocal[][] {
  const tandas: AudioEntregaLocal[][] = [[]];
  let tamActual = 0;
  for (const a of audios) {
    const tam = a.base64.length;
    if (tandas[tandas.length - 1].length > 0 && tamActual + tam > MAX_BASE64_POR_TANDA) {
      tandas.push([]);
      tamActual = 0;
    }
    tandas[tandas.length - 1].push(a);
    tamActual += tam;
  }
  return tandas;
}

export function blobABase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = typeof reader.result === "string" ? reader.result : "";
      const coma = res.indexOf(",");
      resolve(coma >= 0 ? res.slice(coma + 1) : res);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function enviarEntregaAlEditor(payload: {
  claseId: string;
  markdown: string;
  datos?: Record<string, unknown>;
  audios?: AudioEntregaLocal[];
  evaluarAhora?: boolean;
  indiceEvaluar?: number | null;
}): Promise<{ ok: boolean; evaluando?: boolean; carpeta?: string; guardados?: string[] }> {
  if (!esEntornoLoopback()) return { ok: false };
  if (!tokenMemoria) {
    const est = await consultarPuenteLocal(payload.claseId);
    if (!est.conectado || !tokenMemoria) return { ok: false };
  }

  async function intentarPost(cuerpo: object): Promise<Response> {
    return fetch("/roadmap-dev/__puente-local/guardar/", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-Roadmap-Bridge-Token": tokenMemoria ?? "",
      },
      body: JSON.stringify(cuerpo),
    });
  }

  async function enviarConReintento(cuerpo: object): Promise<Response> {
    let resp = await intentarPost(cuerpo);
    // Si el servidor local se reinició y rotó el token CSRF en RAM, renovarlo y reintentar 1 vez
    if (resp.status === 403) {
      const nuevo = await consultarPuenteLocal(payload.claseId);
      if (nuevo.conectado && tokenMemoria) resp = await intentarPost(cuerpo);
    }
    return resp;
  }

  try {
    // Los audios viajan en tandas de hasta ~9 MB (base64) para no superar el límite de 12 MB
    // por petición del puente; solo la última tanda lleva el Markdown, los datos y la orden de evaluar.
    const tandas = repartirAudios(payload.audios ?? []);
    for (const tanda of tandas.slice(0, -1)) {
      const r = await enviarConReintento({ claseId: payload.claseId, markdown: "", audios: tanda });
      if (!r.ok) return { ok: false };
    }
    const resp = await enviarConReintento({ ...payload, audios: tandas[tandas.length - 1] });
    if (!resp.ok) return { ok: false };
    const json = (await resp.json()) as {
      ok?: boolean;
      evaluando?: boolean;
      carpeta?: string;
      guardados?: string[];
    };
    return {
      ok: Boolean(json.ok),
      evaluando: Boolean(json.evaluando),
      carpeta: json.carpeta,
      guardados: json.guardados,
    };
  } catch {
    return { ok: false };
  }
}

export async function consultarEstadoEvaluacionLocal(claseId: string): Promise<{
  evaluando: boolean;
  evaluacion: EvaluacionEntrevistador | null;
  /** Motivo si el último dictamen del evaluador fue descartado por no cumplir el esquema. */
  error?: string;
}> {
  if (!esEntornoLoopback() || !claseId) return { evaluando: false, evaluacion: null };
  try {
    const resp = await fetch(
      `/roadmap-dev/__puente-local/evaluacion/?claseId=${encodeURIComponent(claseId)}`,
      {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      },
    );
    if (!resp.ok) return { evaluando: false, evaluacion: null };
    const json = (await resp.json()) as {
      disponible?: boolean;
      evaluando?: boolean;
      evaluacion?: EvaluacionEntrevistador;
      error?: string;
    };
    return {
      evaluando: Boolean(json.evaluando),
      evaluacion: json.disponible && json.evaluacion ? json.evaluacion : null,
      error: typeof json.error === "string" ? json.error : undefined,
    };
  } catch {
    return { evaluando: false, evaluacion: null };
  }
}

export async function consultarEvaluacionLocal(
  claseId: string,
): Promise<EvaluacionEntrevistador | null> {
  const r = await consultarEstadoEvaluacionLocal(claseId);
  return r.evaluacion;
}
