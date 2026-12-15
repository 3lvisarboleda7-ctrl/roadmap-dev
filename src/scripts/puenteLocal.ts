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

  async function intentarPost(): Promise<Response> {
    return fetch("/roadmap-dev/__puente-local/guardar/", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-Roadmap-Bridge-Token": tokenMemoria ?? "",
      },
      body: JSON.stringify(payload),
    });
  }

  try {
    let resp = await intentarPost();
    // Si el servidor local se reinició y rotó el token CSRF en RAM, renovarlo automáticamente y reintentar 1 vez
    if (resp.status === 403) {
      const nuevo = await consultarPuenteLocal(payload.claseId);
      if (nuevo.conectado && tokenMemoria) {
        resp = await intentarPost();
      }
    }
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
    };
    return {
      evaluando: Boolean(json.evaluando),
      evaluacion: json.disponible && json.evaluacion ? json.evaluacion : null,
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
