/**
 * Lógica pura del cuaderno (sin DOM ni localStorage) para poder probarla con `node --test`.
 * `gamificacion.ts` y los componentes la usan; los tests viven en `tests/`.
 */

export interface ItemRepasoSabado {
  id: string;
  titulo: string;
  clase: string;
  href: string;
  etapa: 1 | 2 | 3;
  proximoSabado: string;
  dominado: boolean;
  ultimoResultado?: "pendiente" | "ok" | "fallo";
  actualizadoEn: string;
}

const RUTA_POR_DEFECTO = "/roadmap-dev/";

/** Fecha local YYYY-MM-DD (respeta la zona horaria del dispositivo). */
export function fechaLocalISO(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Días enteros de `isoA` a `isoB` (positivo si B es posterior). */
export function diferenciaDias(isoA: string, isoB: string): number {
  const a = new Date(`${isoA}T00:00:00`);
  const b = new Date(`${isoB}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

/**
 * Sábado de la etapa según la regla de CLAUDE.md:
 * - semanasSabado = 1: primer sábado estrictamente posterior a `desdeIso` (si es sábado, +7 días).
 * - semanasSabado = 3: tres sábados después (+21 días si `desdeIso` es sábado).
 */
export function calcularSabadoEtapa(desdeIso: string, semanasSabado: 1 | 3 = 1): string {
  const base = new Date(`${desdeIso}T00:00:00`);
  const dia = base.getDay();
  const deltaPrimerSabado = dia === 6 ? 7 : 6 - dia;
  const resultado = new Date(base);
  resultado.setDate(base.getDate() + deltaPrimerSabado + (semanasSabado - 1) * 7);
  return fechaLocalISO(resultado);
}

/** Solo rutas internas absolutas del sitio: bloquea `javascript:`, `data:`, `//externo` y controles. */
export function sanitizarRutaInterna(href: unknown): string {
  if (typeof href !== "string") return RUTA_POR_DEFECTO;
  const limpio = href.trim();
  if (limpio.startsWith("/") && !limpio.startsWith("//") && !/[\u0000-\u001F\\]/.test(limpio)) {
    return limpio;
  }
  return RUTA_POR_DEFECTO;
}

/** Racha actual (termina hoy o ayer) y mejor racha histórica a partir de fechas activas. */
export function calcularRacha(
  fechasActivas: string[],
  hoyIso: string,
): { actual: number; mejor: number; activoHoy: boolean } {
  const dias = Array.from(new Set(fechasActivas)).sort();
  const set = new Set(dias);

  let mejor = 0;
  let corrida = 0;
  for (let i = 0; i < dias.length; i++) {
    corrida = i > 0 && diferenciaDias(dias[i - 1], dias[i]) === 1 ? corrida + 1 : 1;
    if (corrida > mejor) mejor = corrida;
  }

  const activoHoy = set.has(hoyIso);
  const ayer = sumarDias(hoyIso, -1);
  let actual = 0;
  if (activoHoy || set.has(ayer)) {
    let cursor = activoHoy ? hoyIso : ayer;
    while (set.has(cursor)) {
      actual++;
      cursor = sumarDias(cursor, -1);
    }
  }
  return { actual, mejor, activoHoy };
}

export function sumarDias(iso: string, dias: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + dias);
  return fechaLocalISO(d);
}

/** Crea el ítem de repaso en etapa 1 (primer sábado tras el fallo). */
export function nuevoRepaso(
  datos: { id: string; titulo: string; clase: string; href: string },
  hoyIso: string,
): ItemRepasoSabado {
  return {
    id: datos.id,
    titulo: datos.titulo,
    clase: datos.clase,
    href: sanitizarRutaInterna(datos.href),
    etapa: 1,
    proximoSabado: calcularSabadoEtapa(hoyIso, 1),
    dominado: false,
    ultimoResultado: "pendiente",
    actualizadoEn: hoyIso,
  };
}

/**
 * Ciclo 1.º → 2.º → +3 sábados:
 * - éxito en etapa 1 → etapa 2 el sábado siguiente;
 * - éxito en etapa 2 → etapa 3 tres sábados después;
 * - éxito en etapa 3 → dominado;
 * - fallo en cualquier etapa → vuelve a etapa 1 el próximo sábado.
 */
export function avanzarRepaso(
  item: ItemRepasoSabado,
  exito: boolean,
  hoyIso: string,
): ItemRepasoSabado {
  const siguiente: ItemRepasoSabado = { ...item, actualizadoEn: hoyIso };
  const ancla = item.proximoSabado > hoyIso ? item.proximoSabado : hoyIso;

  if (!exito) {
    siguiente.etapa = 1;
    siguiente.dominado = false;
    siguiente.proximoSabado = calcularSabadoEtapa(hoyIso, 1);
    siguiente.ultimoResultado = "fallo";
  } else if (item.etapa === 1) {
    siguiente.etapa = 2;
    siguiente.proximoSabado = calcularSabadoEtapa(ancla, 1);
    siguiente.ultimoResultado = "ok";
  } else if (item.etapa === 2) {
    siguiente.etapa = 3;
    siguiente.proximoSabado = calcularSabadoEtapa(ancla, 3);
    siguiente.ultimoResultado = "ok";
  } else {
    siguiente.dominado = true;
    siguiente.ultimoResultado = "ok";
  }
  return siguiente;
}

export function esItemRepasoValido(it: unknown): it is ItemRepasoSabado {
  if (!it || typeof it !== "object") return false;
  const o = it as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.titulo === "string" &&
    (o.etapa === 1 || o.etapa === 2 || o.etapa === 3) &&
    typeof o.proximoSabado === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(o.proximoSabado)
  );
}

/** Subclaves (tras el prefijo `roadmap-dev:`) que se aceptan al importar un respaldo JSON. */
export const PREFIJOS_IMPORTABLES = [
  "check:",
  "fecha:",
  "total:",
  "bonos-xp",
  "sonido-mute",
  "mascota-dormida",
  "pista:",
  "retos-pendientes",
  "repasos-sabado",
  "crono:",
  "puntaje:",
  "eval-aplicada:",
  "celebrada:",
  "pred:",
  "pred-txt:",
  "aws5:",
  "aws-txt:",
  "flash:",
  "sim-resp:",
  "nota-entrega:",
  "codigo-entrega:",
  "tests-entrega:",
] as const;

export const MAX_RESPALDO_BYTES = 512 * 1024;
const MAX_VALOR = 100_000;

/**
 * Filtra un respaldo JSON ya parseado: solo claves con el prefijo, subclave en lista blanca
 * y valores string acotados. Nunca acepta `aprobada:` (la aprobación es solo oficial).
 */
export function filtrarRespaldo(datos: unknown, prefijo: string): Array<[string, string]> {
  if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
    throw new Error("Formato inválido");
  }
  const aceptadas: Array<[string, string]> = [];
  for (const [k, v] of Object.entries(datos as Record<string, unknown>)) {
    if (!k.startsWith(prefijo) || typeof v !== "string" || v.length > MAX_VALOR) continue;
    const sub = k.slice(prefijo.length);
    const permitida = PREFIJOS_IMPORTABLES.some((p) =>
      p.endsWith(":") ? sub.startsWith(p) && sub.length > p.length : sub === p,
    );
    if (permitida) aceptadas.push([k, v]);
  }
  return aceptadas;
}
