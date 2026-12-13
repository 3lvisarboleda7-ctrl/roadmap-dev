/**
 * Motor compartido de gamificación estilo Duolingo para Roadmap Fullstack.
 * - Todas las claves usan el prefijo "roadmap-dev:" para que el respaldo Exportar/Importar JSON
 *   sincronice automáticamente la racha, los XP y las preferencias entre PC y celular.
 */

export const PREFIX = "roadmap-dev:";
const KEY_DIAS = `${PREFIX}dias-activos`;
const KEY_XP_BONUS = `${PREFIX}xp-bonus`;
const KEY_MUTE = `${PREFIX}sonido-mute`;
export const META_PASOS_DIARIA = 3;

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

const NIVELES: Array<{ min: number; titulo: string }> = [
  { min: 0, titulo: "Iniciando en Papel" },
  { min: 75, titulo: "Explorador de Scope" },
  { min: 200, titulo: "Domador de Lógica" },
  { min: 400, titulo: "Arquitecto de Patrones" },
  { min: 700, titulo: "Fullstack sin Muletas" },
  { min: 1100, titulo: "Listo para Pizarra" },
];

/** Fecha local YYYY-MM-DD (respeta zona horaria local del dispositivo, ej. Lima). */
export function fechaLocalISO(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function leerDiasActivos(): string[] {
  try {
    const raw = localStorage.getItem(KEY_DIAS);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return Array.from(new Set(arr.filter((x): x is string => typeof x === "string"))).sort();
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

/** Suma XP total combinando checks hechos (15 XP), clases aprobadas (100 XP) y bonos (retos/cronómetro). */
export function calcularXPTotal(): number {
  let checks = 0;
  let aprobadas = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k) continue;
    if (k.startsWith(`${PREFIX}check:`) && localStorage.getItem(k) === "1") {
      checks++;
    } else if (k.startsWith(`${PREFIX}aprobada:`) && localStorage.getItem(k) === "1") {
      aprobadas++;
    }
  }
  const bonus = Math.max(0, Number(localStorage.getItem(KEY_XP_BONUS) ?? "0") || 0);
  return checks * 15 + aprobadas * 100 + bonus;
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

/** Registra una acción de entrenamiento hoy y opcionalmente suma XP bonus. */
export function registrarAccionEntrenamiento(xpBonus = 0, sumarPasoHoy = true): void {
  const hoy = fechaLocalISO();
  const dias = leerDiasActivos();
  if (!dias.includes(hoy)) {
    dias.push(hoy);
    dias.sort();
    localStorage.setItem(KEY_DIAS, JSON.stringify(dias));
  }
  if (sumarPasoHoy) {
    const keyPasos = `${PREFIX}pasos:${hoy}`;
    const actuales = Math.max(0, Number(localStorage.getItem(keyPasos) ?? "0") || 0);
    localStorage.setItem(keyPasos, String(actuales + 1));
  }
  if (xpBonus > 0) {
    const actualBonus = Math.max(0, Number(localStorage.getItem(KEY_XP_BONUS) ?? "0") || 0);
    localStorage.setItem(KEY_XP_BONUS, String(actualBonus + xpBonus));
  }
  emitirCambio("accion");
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

  const dias = leerDiasActivos();
  const setDias = new Set(dias);
  const activoHoy = setDias.has(hoy);
  const pasosHoy = Math.max(0, Number(localStorage.getItem(`${PREFIX}pasos:${hoy}`) ?? "0") || 0);

  // Mejor racha histórica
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

  // Racha vigente (cuenta si entrenó hoy o ayer, igual que Duolingo antes de medianoche)
  let actual = 0;
  if (activoHoy || setDias.has(ayer)) {
    const cursor = new Date(`${activoHoy ? hoy : ayer}T00:00:00`);
    while (setDias.has(fechaLocalISO(cursor))) {
      actual++;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  // Semana actual (Lunes a Domingo)
  const letras = ["L", "M", "X", "J", "V", "S", "D"];
  const diaSemana = ahora.getDay(); // 0 dom .. 6 sáb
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

export function emitirCambio(motivo = "update"): void {
  window.dispatchEvent(new CustomEvent("roadmap:gamificacion", { detail: { motivo } }));
}

/** Sintetizador Web Audio ligero estilo Duolingo (0 archivos MP3 externos). */
export function sonarEfecto(tipo: "check" | "celebrar" | "reto" | "pop"): void {
  if (estaSilenciado()) return;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notas: Record<typeof tipo, Array<{ f: number; t: number; d: number }>> = {
      check: [
        { f: 587.33, t: 0, d: 0.09 }, // D5
        { f: 880, t: 0.08, d: 0.16 }, // A5
      ],
      celebrar: [
        { f: 523.25, t: 0, d: 0.1 }, // C5
        { f: 659.25, t: 0.09, d: 0.1 }, // E5
        { f: 783.99, t: 0.18, d: 0.11 }, // G5
        { f: 1046.5, t: 0.28, d: 0.26 }, // C6
      ],
      reto: [
        { f: 659.25, t: 0, d: 0.07 },
        { f: 987.77, t: 0.07, d: 0.13 },
      ],
      pop: [{ f: 740, t: 0, d: 0.06 }],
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
