/**
 * Motor compartido de gamificación estilo Duolingo para Roadmap Fullstack.
 * - La racha diaria y los pasos de hoy se derivan directamente de los ítems actualmente marcados
 *   más los bonos ganados: si marcas y desmarcas una casilla de prueba, la racha y los pasos
 *   se revierten de inmediato sin dejar días ni pasos fantasma.
 * - Todas las claves usan el prefijo "roadmap-dev:" para viajar en el respaldo Exportar/Importar JSON.
 */

export const PREFIX = "roadmap-dev:";
export const FECHA_INICIO_OFICIAL = "2026-12-19";
const KEY_BONOS = `${PREFIX}bonos-xp`;
const KEY_MUTE = `${PREFIX}sonido-mute`;
export const META_PASOS_DIARIA = 3;

interface BonoRegistro {
  fecha: string;
  xp: number;
}

export interface NivelInfo {
  nivel: number;
  titulo: string;
  xpTotal: number;
  xpEnNivel: number;
  xpParaSiguiente: number;
  progresoRatio: number;
}

export interface DiaSemana {
  letra: string;
  fecha: string;
  activo: boolean;
  esHoy: boolean;
}

export interface RachaInfo {
  actual: number;
  mejor: number;
  activoHoy: boolean;
  pasosHoy: number;
  metaDiaria: number;
  semana: DiaSemana[];
}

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

const KEY_REPASOS_SABADO = `${PREFIX}repasos-sabado`;

const NIVELES: Array<{ min: number; titulo: string }> = [
  { min: 0, titulo: "Iniciando en Papel" },
  { min: 75, titulo: "Explorador de Scope" },
  { min: 200, titulo: "Domador de Lógica" },
  { min: 400, titulo: "Arquitecto de Patrones" },
  { min: 700, titulo: "Fullstack sin Muletas" },
  { min: 1100, titulo: "Listo para Pizarra" },
];

/** Fecha local YYYY-MM-DD (respeta zona horaria local del dispositivo). */
export function fechaLocalISO(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Limpia claves heredadas no reversibles de versiones previas para evitar rachas fantasma. */
function limpiarClavesHeredadas(): void {
  if (typeof localStorage === "undefined") return;
  const borrar: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k) continue;
    if (
      k === `${PREFIX}dias-activos` ||
      k === `${PREFIX}xp-bonus` ||
      k.startsWith(`${PREFIX}pasos:`)
    ) {
      borrar.push(k);
    }
  }
  borrar.forEach((k) => localStorage.removeItem(k));
}

limpiarClavesHeredadas();

function leerBonos(): BonoRegistro[] {
  try {
    const raw = localStorage.getItem(KEY_BONOS);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter(
      (b): b is BonoRegistro =>
        b && typeof b === "object" && typeof b.fecha === "string" && typeof b.xp === "number",
    );
  } catch {
    return [];
  }
}

export function estaSilenciado(): boolean {
  return localStorage.getItem(KEY_MUTE) === "1";
}

export function alternarSilencio(): boolean {
  const nuevo = !estaSilenciado();
  if (nuevo) localStorage.setItem(KEY_MUTE, "1");
  else localStorage.removeItem(KEY_MUTE);
  emitirCambio("mute");
  return nuevo;
}

/**
 * Marca o desmarca un ítem reversible (check o clase aprobada).
 * Al desmarcar se elimina su registro de fecha para que no deje racha ni pasos de prueba.
 */
export function registrarItemReversible(
  claveRelativa: string,
  marcado: boolean,
  guardarCeroAlDesmarcar = false,
): void {
  const keyEstado = `${PREFIX}${claveRelativa}`;
  const keyFecha = `${PREFIX}fecha:${claveRelativa}`;

  if (marcado) {
    localStorage.setItem(keyEstado, "1");
    if (!localStorage.getItem(keyFecha)) {
      localStorage.setItem(keyFecha, fechaLocalISO());
    }
  } else {
    if (guardarCeroAlDesmarcar) localStorage.setItem(keyEstado, "0");
    else localStorage.removeItem(keyEstado);
    localStorage.removeItem(keyFecha);
  }
  emitirCambio(marcado ? "check" : "uncheck");
}

/** Registra un bono puntual (ej. reto oral de 30s o cronómetro completado). */
export function registrarBonoEntrenamiento(xpBonus: number): void {
  if (xpBonus <= 0) return;
  const bonos = leerBonos();
  bonos.push({ fecha: fechaLocalISO(), xp: xpBonus });
  localStorage.setItem(KEY_BONOS, JSON.stringify(bonos));
  emitirCambio("bono");
}

/** Borra todo el progreso local de prueba (casillas, aprobadas, bonos y pistas desbloqueadas). */
export function reiniciarProgresoLocal(): void {
  const conservar = new Set([KEY_MUTE, `${PREFIX}mascota-dormida`]);
  const borrar: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(PREFIX) && !conservar.has(k)) {
      // Conservar únicamente los totales estructurales de cada checklist en la página actual
      if (!k.startsWith(`${PREFIX}total:`)) {
        borrar.push(k);
      }
    }
  }
  borrar.forEach((k) => localStorage.removeItem(k));
  try {
    if (typeof indexedDB !== "undefined") {
      indexedDB.deleteDatabase("roadmap-dev-voz");
    }
  } catch {
    // Ignorar si IndexedDB no está disponible
  }
  emitirCambio("reset");
}

/** Recolecta en una sola pasada XP real, conteo exacto de acciones por fecha y pasos hechos hoy. */
function recolectarActividadReal(hoyIso: string): {
  xpTotal: number;
  fechasActivas: string[];
  pasosHoy: number;
  conteoPorFecha: Record<string, number>;
} {
  let checks = 0;
  let aprobadas = 0;
  let predicciones = 0;
  let bitacorasAws = 0;
  let pasosHoy = 0;
  const conteoPorFecha: Record<string, number> = {};

  const sumarFecha = (f: string) => {
    conteoPorFecha[f] = (conteoPorFecha[f] ?? 0) + 1;
    if (f === hoyIso) pasosHoy++;
  };

  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k) continue;

    if (k.startsWith(`${PREFIX}check:`) && localStorage.getItem(k) === "1") {
      checks++;
      const rel = k.slice(PREFIX.length);
      const fecha = localStorage.getItem(`${PREFIX}fecha:${rel}`) ?? hoyIso;
      sumarFecha(fecha);
    } else if (k.startsWith(`${PREFIX}aprobada:`) && localStorage.getItem(k) === "1") {
      aprobadas++;
      const rel = k.slice(PREFIX.length);
      const fecha = localStorage.getItem(`${PREFIX}fecha:${rel}`) ?? hoyIso;
      sumarFecha(fecha);
    } else if (k.startsWith(`${PREFIX}pred:`) && localStorage.getItem(k) === "1") {
      predicciones++;
      const rel = k.slice(PREFIX.length);
      const fecha = localStorage.getItem(`${PREFIX}fecha:${rel}`) ?? hoyIso;
      sumarFecha(fecha);
    } else if (k.startsWith(`${PREFIX}aws5:`) && localStorage.getItem(k) === "1") {
      bitacorasAws++;
      const rel = k.slice(PREFIX.length);
      const fecha = localStorage.getItem(`${PREFIX}fecha:${rel}`) ?? hoyIso;
      sumarFecha(fecha);
    }
  }

  const bonos = leerBonos();
  let xpBonus = 0;
  for (const b of bonos) {
    xpBonus += b.xp;
    sumarFecha(b.fecha);
  }

  return {
    xpTotal: checks * 15 + aprobadas * 100 + predicciones * 5 + bitacorasAws * 10 + xpBonus,
    fechasActivas: Object.keys(conteoPorFecha).sort(),
    pasosHoy,
    conteoPorFecha,
  };
}

/** Devuelve serie diaria de acciones reales vigentes en los últimos N días (reversible al desmarcar). */
export function obtenerSerieDiaria(dias = 56): Array<{
  fecha: string;
  etiquetaCorta: string;
  diaSemana: number;
  pasos: number;
  esHoy: boolean;
  esInicioOficial: boolean;
}> {
  const ahora = new Date();
  const hoyIso = fechaLocalISO(ahora);
  const { conteoPorFecha } = recolectarActividadReal(hoyIso);
  const serie: Array<{
    fecha: string;
    etiquetaCorta: string;
    diaSemana: number;
    pasos: number;
    esHoy: boolean;
    esInicioOficial: boolean;
  }> = [];

  for (let i = dias - 1; i >= 0; i--) {
    const d = new Date(ahora);
    d.setDate(ahora.getDate() - i);
    const iso = fechaLocalISO(d);
    const etiquetaCorta = d.toLocaleDateString("es-PE", { day: "numeric", month: "short" });
    serie.push({
      fecha: iso,
      etiquetaCorta,
      diaSemana: d.getDay(),
      pasos: conteoPorFecha[iso] ?? 0,
      esHoy: iso === hoyIso,
      esInicioOficial: iso === FECHA_INICIO_OFICIAL,
    });
  }
  return serie;
}

export function calcularXPTotal(): number {
  return recolectarActividadReal(fechaLocalISO()).xpTotal;
}

export function obtenerNivel(): NivelInfo {
  const xpTotal = calcularXPTotal();
  let idx = 0;
  for (let i = 0; i < NIVELES.length; i++) {
    if (xpTotal >= NIVELES[i].min) idx = i;
  }
  const actual = NIVELES[idx];
  const siguiente = NIVELES[idx + 1];
  if (!siguiente) {
    return {
      nivel: idx + 1,
      titulo: actual.titulo,
      xpTotal,
      xpEnNivel: xpTotal - actual.min,
      xpParaSiguiente: 500,
      progresoRatio: 1,
    };
  }
  const rango = siguiente.min - actual.min;
  const avance = xpTotal - actual.min;
  return {
    nivel: idx + 1,
    titulo: actual.titulo,
    xpTotal,
    xpEnNivel: avance,
    xpParaSiguiente: rango,
    progresoRatio: Math.max(0, Math.min(1, avance / rango)),
  };
}

function diferenciaDias(isoA: string, isoB: string): number {
  const a = new Date(`${isoA}T00:00:00`);
  const b = new Date(`${isoB}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function obtenerRacha(): RachaInfo {
  const ahora = new Date();
  const hoy = fechaLocalISO(ahora);
  const ayerDate = new Date(ahora);
  ayerDate.setDate(ahora.getDate() - 1);
  const ayer = fechaLocalISO(ayerDate);

  const { fechasActivas: dias, pasosHoy } = recolectarActividadReal(hoy);
  const setDias = new Set(dias);
  const activoHoy = setDias.has(hoy);

  let mejor = 0;
  let corrida = 0;
  for (let i = 0; i < dias.length; i++) {
    if (i === 0 || diferenciaDias(dias[i - 1], dias[i]) === 1) {
      corrida++;
    } else {
      corrida = 1;
    }
    if (corrida > mejor) mejor = corrida;
  }

  let actual = 0;
  if (activoHoy || setDias.has(ayer)) {
    const cursor = new Date(`${activoHoy ? hoy : ayer}T00:00:00`);
    while (setDias.has(fechaLocalISO(cursor))) {
      actual++;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  const letras = ["L", "M", "X", "J", "V", "S", "D"];
  const diaSemana = ahora.getDay();
  const offsetLunes = diaSemana === 0 ? -6 : 1 - diaSemana;
  const lunes = new Date(ahora);
  lunes.setDate(ahora.getDate() + offsetLunes);

  const semana: DiaSemana[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(lunes);
    d.setDate(lunes.getDate() + i);
    const iso = fechaLocalISO(d);
    semana.push({
      letra: letras[i],
      fecha: iso,
      activo: setDias.has(iso),
      esHoy: iso === hoy,
    });
  }

  return {
    actual,
    mejor,
    activoHoy,
    pasosHoy,
    metaDiaria: META_PASOS_DIARIA,
    semana,
  };
}

/** Devuelve cuántos días faltan para la fecha de inicio (0 si ya empezó). */
export function diasHastaInicio(fechaInicioIso = FECHA_INICIO_OFICIAL, ahora = new Date()): number {
  const hoy = new Date(`${fechaLocalISO(ahora)}T00:00:00`);
  const inicio = new Date(`${fechaInicioIso}T00:00:00`);
  const diff = Math.round((inicio.getTime() - hoy.getTime()) / 86400000);
  return Math.max(0, diff);
}

export function emitirCambio(motivo = "update"): void {
  window.dispatchEvent(new CustomEvent("roadmap:gamificacion", { detail: { motivo } }));
}

/** Sintetizador Web Audio ligero estilo Duolingo (0 archivos MP3 externos). */
export function sonarEfecto(tipo: "check" | "celebrar" | "reto" | "pop" | "repasar"): void {
  if (estaSilenciado()) return;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notas: Record<typeof tipo, Array<{ f: number; t: number; d: number }>> = {
      check: [
        { f: 587.33, t: 0, d: 0.09 },
        { f: 880, t: 0.08, d: 0.16 },
      ],
      celebrar: [
        { f: 523.25, t: 0, d: 0.1 },
        { f: 659.25, t: 0.09, d: 0.1 },
        { f: 783.99, t: 0.18, d: 0.11 },
        { f: 1046.5, t: 0.28, d: 0.26 },
      ],
      reto: [
        { f: 659.25, t: 0, d: 0.07 },
        { f: 987.77, t: 0.07, d: 0.13 },
      ],
      pop: [{ f: 740, t: 0, d: 0.06 }],
      repasar: [
        { f: 493.88, t: 0, d: 0.1 },
        { f: 392.0, t: 0.1, d: 0.16 },
      ],
    };

    for (const n of notas[tipo]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(n.f, ctx.currentTime + n.t);
      gain.gain.setValueAtTime(0.14, ctx.currentTime + n.t);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + n.t + n.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + n.t);
      osc.stop(ctx.currentTime + n.t + n.d + 0.02);
    }
  } catch {
    // Ignorar si el navegador bloquea el audio
  }
}

/** Muestra una píldora flotante "+15 XP" cerca del elemento accionado. */
export function mostrarFlotanteXP(origen: HTMLElement | null, texto = "+15 XP"): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rect = origen?.getBoundingClientRect();
  const x = rect ? rect.left + Math.min(rect.width / 2, 60) : window.innerWidth - 110;
  const y = rect ? rect.top - 6 : window.innerHeight - 130;

  const badge = document.createElement("div");
  badge.textContent = texto;
  Object.assign(badge.style, {
    position: "fixed",
    left: `${Math.max(12, Math.min(window.innerWidth - 95, x))}px`,
    top: `${Math.max(12, y)}px`,
    zIndex: "80",
    pointerEvents: "none",
    fontFamily: "var(--sl-font-mono, monospace)",
    fontSize: "0.82rem",
    fontWeight: "800",
    padding: "0.22rem 0.6rem",
    borderRadius: "999px",
    background: "#22c55e",
    color: "#052e16",
    boxShadow: "0 4px 12px rgba(34, 197, 94, 0.4)",
    transition: "transform 780ms cubic-bezier(0.16, 1, 0.3, 1), opacity 780ms ease",
    transform: "translateY(0) scale(0.92)",
    opacity: "1",
  });
  document.body.appendChild(badge);
  requestAnimationFrame(() => {
    badge.style.transform = "translateY(-30px) scale(1.04)";
    badge.style.opacity = "0";
  });
  window.setTimeout(() => badge.remove(), 820);
}

/** Explosión de confeti pixelado al completar entregas o clases. */
export function lanzarConfetiPixelado(origen?: HTMLElement | null): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rect = origen?.getBoundingClientRect();
  const cx = rect ? rect.left + rect.width / 2 : window.innerWidth - 100;
  const cy = rect ? rect.top + rect.height / 2 : window.innerHeight - 100;

  const colores = ["#D97757", "#22C55E", "#F59E0B", "#6366F1", "#EC4899", "#38BDF8"];
  const contenedor = document.createElement("div");
  Object.assign(contenedor.style, {
    position: "fixed",
    inset: "0",
    pointerEvents: "none",
    zIndex: "75",
    overflow: "hidden",
  });
  document.body.appendChild(contenedor);

  for (let i = 0; i < 26; i++) {
    const p = document.createElement("div");
    const angulo = (Math.PI * 2 * i) / 26 + (Math.random() - 0.5) * 0.35;
    const dist = 55 + Math.random() * 95;
    const dx = Math.cos(angulo) * dist;
    const dy = Math.sin(angulo) * dist - 35;
    const size = 6 + Math.floor(Math.random() * 5);

    Object.assign(p.style, {
      position: "absolute",
      left: `${cx}px`,
      top: `${cy}px`,
      width: `${size}px`,
      height: `${size}px`,
      background: colores[i % colores.length],
      transition: "transform 950ms cubic-bezier(0.15, 0.85, 0.3, 1), opacity 950ms ease",
      transform: "translate(0, 0) rotate(0deg)",
      opacity: "1",
    });
    contenedor.appendChild(p);

    requestAnimationFrame(() => {
      p.style.transform = `translate(${dx}px, ${dy + 45}px) rotate(${Math.round((Math.random() - 0.5) * 320)}deg)`;
      p.style.opacity = "0";
    });
  }

  window.setTimeout(() => contenedor.remove(), 1000);
}

/**
 * Calcula la fecha YYYY-MM-DD del sábado correspondiente según la regla de CLAUDE.md:
 * - semanasSabado = 1: primer sábado estrictamente posterior a `desdeIso` (si hoy es sábado, +7 días).
 * - semanasSabado = 3: tres sábados después (+21 días si `desdeIso` es sábado).
 */
export function calcularSabadoEtapa(desdeIso = fechaLocalISO(), semanasSabado: 1 | 3 = 1): string {
  const base = new Date(`${desdeIso}T00:00:00`);
  const dia = base.getDay();
  const deltaPrimerSabado = dia === 6 ? 7 : 6 - dia;
  const resultado = new Date(base);
  resultado.setDate(base.getDate() + deltaPrimerSabado + (semanasSabado - 1) * 7);
  return fechaLocalISO(resultado);
}

/**
 * Garantiza que cualquier ruta restaurada desde localStorage o un respaldo JSON
 * sea exclusivamente una ruta interna relativa del sitio (bloquea javascript:, data: o redirecciones externas).
 */
export function sanitizarRutaInterna(href: unknown): string {
  if (typeof href !== "string") return "/roadmap-dev/";
  const limpio = href.trim();
  if (limpio.startsWith("/") && !limpio.startsWith("//") && !/[\u0000-\u001F]/.test(limpio)) {
    return limpio;
  }
  return "/roadmap-dev/";
}

export function obtenerRepasosSabado(): ItemRepasoSabado[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY_REPASOS_SABADO);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter(
        (it): it is ItemRepasoSabado =>
          it &&
          typeof it === "object" &&
          typeof it.id === "string" &&
          typeof it.titulo === "string" &&
          (it.etapa === 1 || it.etapa === 2 || it.etapa === 3) &&
          typeof it.proximoSabado === "string",
      )
      .map((it) => ({
        ...it,
        href: sanitizarRutaInterna(it.href),
      }));
  } catch {
    return [];
  }
}

function guardarListaRepasos(lista: ItemRepasoSabado[]): void {
  if (lista.length === 0) {
    localStorage.removeItem(KEY_REPASOS_SABADO);
  } else {
    localStorage.setItem(KEY_REPASOS_SABADO, JSON.stringify(lista));
  }
  emitirCambio("repaso");
}

/** Agenda un ejercicio (puntaje 0 o 1) para iniciar el ciclo 1.º → 2.º → +3 sábados. */
export function agendarRepasoSabado(datos: {
  id: string;
  titulo: string;
  clase: string;
  href: string;
}): ItemRepasoSabado {
  const hoy = fechaLocalISO();
  const proximo = calcularSabadoEtapa(hoy, 1);
  const lista = obtenerRepasosSabado();
  const existente = lista.find((x) => x.id === datos.id);

  if (existente) {
    existente.titulo = datos.titulo;
    existente.clase = datos.clase;
    existente.href = sanitizarRutaInterna(datos.href);
    existente.etapa = 1;
    existente.proximoSabado = proximo;
    existente.dominado = false;
    existente.ultimoResultado = "pendiente";
    existente.actualizadoEn = hoy;
    guardarListaRepasos(lista);
    return existente;
  }

  const nuevo: ItemRepasoSabado = {
    id: datos.id,
    titulo: datos.titulo,
    clase: datos.clase,
    href: sanitizarRutaInterna(datos.href),
    etapa: 1,
    proximoSabado: proximo,
    dominado: false,
    ultimoResultado: "pendiente",
    actualizadoEn: hoy,
  };
  lista.push(nuevo);
  guardarListaRepasos(lista);
  return nuevo;
}

/**
 * Registra el resultado de un repaso sabatino:
 * - Si salió a tiempo (`exito = true`): avanza 1 → 2 (+1 sábado), 2 → 3 (+3 sábados), 3 → Dominado.
 * - Si falló (`exito = false`): vuelve a empezar por la etapa 1 el próximo sábado.
 */
export function registrarResultadoRepasoSabado(
  id: string,
  exito: boolean,
): ItemRepasoSabado | null {
  const hoy = fechaLocalISO();
  const lista = obtenerRepasosSabado();
  const item = lista.find((x) => x.id === id);
  if (!item) return null;

  const anclaFecha = item.proximoSabado > hoy ? item.proximoSabado : hoy;

  if (!exito) {
    item.etapa = 1;
    item.dominado = false;
    item.proximoSabado = calcularSabadoEtapa(hoy, 1);
    item.ultimoResultado = "fallo";
    item.actualizadoEn = hoy;
  } else if (item.etapa === 1) {
    item.etapa = 2;
    item.proximoSabado = calcularSabadoEtapa(anclaFecha, 1);
    item.ultimoResultado = "ok";
    item.actualizadoEn = hoy;
  } else if (item.etapa === 2) {
    item.etapa = 3;
    item.proximoSabado = calcularSabadoEtapa(anclaFecha, 3);
    item.ultimoResultado = "ok";
    item.actualizadoEn = hoy;
  } else {
    item.dominado = true;
    item.ultimoResultado = "ok";
    item.actualizadoEn = hoy;
  }

  guardarListaRepasos(lista);
  return item;
}

export function eliminarRepasoSabado(id: string): void {
  const filtrada = obtenerRepasosSabado().filter((x) => x.id !== id);
  guardarListaRepasos(filtrada);
}

/** Persistencia limpia de tiempos de cronómetro por ejercicio (segundos usados). */
export function guardarTiempoCrono(id: string, segundosUsados: number): void {
  if (!id) return;
  const key = `${PREFIX}crono:${id}`;
  if (segundosUsados <= 0) {
    localStorage.removeItem(key);
  } else {
    localStorage.setItem(key, String(Math.round(segundosUsados)));
  }
  emitirCambio("crono");
}

export function leerTiempoCrono(id: string): number | null {
  if (!id || typeof localStorage === "undefined") return null;
  const val = localStorage.getItem(`${PREFIX}crono:${id}`);
  if (!val) return null;
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Persistencia de puntaje estimado (0, 1 o 2) para autoevaluación en papel. */
export function guardarPuntajeEjercicio(id: string, puntaje: 0 | 1 | 2 | null): void {
  if (!id) return;
  const key = `${PREFIX}puntaje:${id}`;
  if (puntaje === null) {
    localStorage.removeItem(key);
  } else {
    localStorage.setItem(key, String(puntaje));
  }
  emitirCambio("puntaje");
}

export function leerPuntajeEjercicio(id: string): 0 | 1 | 2 | null {
  if (!id || typeof localStorage === "undefined") return null;
  const val = localStorage.getItem(`${PREFIX}puntaje:${id}`);
  if (val === "0") return 0;
  if (val === "1") return 1;
  if (val === "2") return 2;
  return null;
}

export interface RespuestaSimuladorGuardada {
  indice: number;
  categoria: string;
  enunciado: string;
  transcripcion: string;
  segundosUsados: number;
  tieneAudio: boolean;
  actualizadoEn: string;
}

export function guardarRespuestaSimulador(
  proyectoId: string,
  datos: RespuestaSimuladorGuardada,
): void {
  if (!proyectoId) return;
  const key = `${PREFIX}sim-resp:${proyectoId}:${datos.indice}`;
  if (!datos.transcripcion.trim() && !datos.tieneAudio && datos.segundosUsados <= 0) {
    localStorage.removeItem(key);
  } else {
    localStorage.setItem(key, JSON.stringify(datos));
  }
  emitirCambio("simulador");
}

export function leerRespuestasSimulador(proyectoId: string): RespuestaSimuladorGuardada[] {
  if (!proyectoId || typeof localStorage === "undefined") return [];
  const pref = `${PREFIX}sim-resp:${proyectoId}:`;
  const res: RespuestaSimuladorGuardada[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith(pref)) continue;
    try {
      const parsed = JSON.parse(localStorage.getItem(k) ?? "null");
      if (parsed && typeof parsed.indice === "number") {
        res.push(parsed as RespuestaSimuladorGuardada);
      }
    } catch {
      // Ignorar registro corrupto
    }
  }
  return res.sort((a, b) => a.indice - b.indice);
}
