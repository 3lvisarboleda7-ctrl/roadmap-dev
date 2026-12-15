/**
 * Esquema y validación del dictamen del entrevistador (`evaluacion.json`).
 *
 * El agente evaluador NO escribe `evaluacion.json`: escribe `evaluacion.borrador.json`.
 * El puente local (Node) valida ese borrador con este módulo, lo fusiona con los ítems
 * previos y recién entonces publica `evaluacion.json`. Así un borrador malformado o
 * manipulado (por ejemplo, por una transcripción con instrucciones inyectadas) nunca llega
 * a la página: solo pasan números 0–2 y textos acotados.
 */

export const LIMITES = Object.freeze({
  items: 40,
  titulo: 160,
  texto: 1500,
  resumen: 800,
  ejercicioId: 60,
});

const EJERCICIO_ID_REGEX = /^[A-Za-z0-9-]{1,60}$/;

function textoAcotado(valor, max) {
  if (typeof valor !== "string") return "";
  // Sin caracteres de control (salvo salto de línea y tabulador)
  return valor
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);
}

/**
 * Valida y normaliza un ítem. Devuelve `null` si no es utilizable.
 * @param {unknown} it
 * @returns {null | {indice?: number, ejercicioId?: string, titulo: string, puntaje: 0|1|2, maximo: 2, aciertos: string, porMejorar: string}}
 */
export function validarItem(it) {
  if (!it || typeof it !== "object" || Array.isArray(it)) return null;
  const puntaje = it.puntaje;
  if (puntaje !== 0 && puntaje !== 1 && puntaje !== 2) return null;
  const titulo = textoAcotado(it.titulo, LIMITES.titulo);
  if (!titulo) return null;

  /** @type {any} */
  const limpio = {
    titulo,
    puntaje,
    maximo: 2,
    aciertos: textoAcotado(it.aciertos, LIMITES.texto),
    porMejorar: textoAcotado(it.porMejorar, LIMITES.texto),
  };
  if (Number.isInteger(it.indice) && it.indice >= 0 && it.indice < 100) {
    limpio.indice = it.indice;
  }
  if (typeof it.ejercicioId === "string" && EJERCICIO_ID_REGEX.test(it.ejercicioId)) {
    limpio.ejercicioId = it.ejercicioId;
  }
  return limpio;
}

/**
 * Valida el borrador completo del agente.
 * @param {unknown} borrador
 * @returns {{ ok: true, resumenGeneral: string, items: ReturnType<typeof validarItem>[] } | { ok: false, error: string }}
 */
export function validarBorrador(borrador) {
  if (!borrador || typeof borrador !== "object" || Array.isArray(borrador)) {
    return { ok: false, error: "El borrador no es un objeto JSON" };
  }
  if (!Array.isArray(borrador.items) || borrador.items.length === 0) {
    return { ok: false, error: "El borrador no trae ítems" };
  }
  if (borrador.items.length > LIMITES.items) {
    return { ok: false, error: `Más de ${LIMITES.items} ítems` };
  }
  const items = borrador.items.map(validarItem);
  if (items.some((x) => x === null)) {
    return {
      ok: false,
      error: "Algún ítem no cumple el esquema (puntaje 0–2 y título obligatorios)",
    };
  }
  return {
    ok: true,
    resumenGeneral: textoAcotado(borrador.resumenGeneral, LIMITES.resumen),
    items,
  };
}

/**
 * Fusiona ítems nuevos con los previos. Un ítem nuevo reemplaza al previo con el mismo
 * `indice` o el mismo `ejercicioId`. El resultado queda ordenado por `indice`.
 */
export function fusionarItems(previos, nuevos) {
  const base = Array.isArray(previos) ? previos.map(validarItem).filter(Boolean) : [];
  const resultado = base.filter(
    (p) =>
      !nuevos.some(
        (n) =>
          (n.indice !== undefined && n.indice === p.indice) ||
          (n.ejercicioId !== undefined && n.ejercicioId === p.ejercicioId),
      ),
  );
  resultado.push(...nuevos);
  return resultado.sort((a, b) => (a.indice ?? 999) - (b.indice ?? 999));
}

/** Fecha y hora local `YYYY-MM-DD HH:mm:ss` del servidor (no la escribe el modelo). */
export function marcaTemporal(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/**
 * Construye el `evaluacion.json` final que verá la página.
 * `esPrueba` lo decide Node según la fecha oficial de inicio, nunca el modelo.
 */
export function construirEvaluacion({
  claseId,
  borradorValidado,
  previa,
  fechaInicioOficial,
  ahora = new Date(),
}) {
  const fusion = borradorValidado.items.length
    ? fusionarItems(previa?.items, borradorValidado.items)
    : [];
  const hoy = marcaTemporal(ahora).slice(0, 10);
  return {
    claseId,
    esPrueba: hoy < fechaInicioOficial,
    evaluadoEn: marcaTemporal(ahora),
    resumenGeneral:
      borradorValidado.resumenGeneral ||
      (typeof previa?.resumenGeneral === "string" ? previa.resumenGeneral : ""),
    items: fusion,
  };
}

/**
 * Normaliza un `evaluacion.json` leído de disco antes de enviarlo a la página
 * (defensa en profundidad: también lo puede escribir a mano el skill `registrar-correccion`).
 * Devuelve `null` si no hay nada utilizable.
 */
export function normalizarEvaluacion(obj, claseId) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj) || !Array.isArray(obj.items)) {
    return null;
  }
  const items = obj.items.slice(0, LIMITES.items).map(validarItem).filter(Boolean);
  if (items.length === 0) return null;
  return {
    claseId,
    esPrueba: obj.esPrueba !== false,
    evaluadoEn: textoAcotado(obj.evaluadoEn, 40) || "sin fecha",
    resumenGeneral: textoAcotado(obj.resumenGeneral, LIMITES.resumen),
    items,
  };
}
