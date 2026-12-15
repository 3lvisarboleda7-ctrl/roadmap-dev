/**
 * Registro oficial único de clases, proyectos y pistas del curso.
 *
 * Es la ÚNICA fuente de verdad para:
 * - la tabla "Registro oficial de correcciones" y el tablero `<ProgresoLocal>` de `inicio/progreso.mdx`,
 * - la lista de clases de cada `fase-N/index.mdx` (`<ClasesDeFase>`),
 * - el botón "Continuar entrenando" de Coach Clawd (`<BannerMascotaHero>`),
 * - el XP por clase aprobada (`gamificacion.ts`).
 *
 * Regla de cero autocalificación: `estadoRepo: "Aprobada"` solo lo escribe el entrevistador
 * (agente) en un pull request de corrección oficial. No existe ningún control en la página
 * para marcar una clase como aprobada.
 *
 * `total` debe ser igual al número de ítems del `<Checklist id="...">` de la página;
 * `npm test` lo verifica.
 */

export type EstadoRepo = "Pendiente" | "Entregada" | "Aprobada";

export interface ClaseRegistro {
  /** Igual al `id` del `<Checklist>` y al `claseId` de `<ReporteEntrega>`. */
  id: string;
  titulo: string;
  /** Ruta interna sin la base, con barra final: `/fase-1/clase-01/`. */
  href: string;
  /** Carpeta de `src/content/docs/` donde vive la página. */
  carpeta: string;
  /** Etiqueta de fase o pista para agrupar en el tablero. */
  fase: string;
  /** Ítems del `<Checklist>` de la página. */
  total: number;
  /** Una línea que se muestra en la lista de clases de la fase. */
  resumen?: string;
  estadoRepo: EstadoRepo;
  minutosUsados?: number;
  notaObtenida?: number;
  notaMaxima?: number;
  /** Próximo sábado de repaso, `YYYY-MM-DD`. */
  proximoRepaso?: string;
  /** Fecha de la corrección oficial que la aprobó, `YYYY-MM-DD`. Obligatoria si está aprobada. */
  fechaAprobacion?: string;
}

export const CLASES: ClaseRegistro[] = [
  {
    id: "clase-00",
    titulo: "Clase 00 · Diagnóstico",
    href: "/diagnostico/clase-00/",
    carpeta: "diagnostico",
    fase: "1 · Lógica y JavaScript puro",
    total: 4,
    estadoRepo: "Pendiente",
  },
  {
    id: "clase-01",
    titulo: "Clase 01 · Tipos, variables y scope",
    href: "/fase-1/clase-01/",
    carpeta: "fase-1",
    fase: "1 · Lógica y JavaScript puro",
    total: 8,
    resumen: "Incluye Semana 1 de Entrevistas (Proyecto 01) y AWS (Curso 1: Networking Basics).",
    estadoRepo: "Pendiente",
  },
  {
    id: "proyecto-01",
    titulo: "Proyecto 01 · Buscador",
    href: "/entrevistas/proyecto-01/",
    carpeta: "entrevistas",
    fase: "Paralelo · Entrevistas",
    total: 3,
    estadoRepo: "Pendiente",
  },
  {
    id: "proyecto-02",
    titulo: "Proyecto 02 · ContextApp",
    href: "/entrevistas/proyecto-02/",
    carpeta: "entrevistas",
    fase: "Paralelo · Entrevistas",
    total: 3,
    estadoRepo: "Pendiente",
  },
  {
    id: "pista-aws",
    titulo: "Pista Cloud · 7 cursos y mini proyecto AWS",
    href: "/aws/",
    carpeta: "aws",
    fase: "Paralelo · Cloud (AWS)",
    total: 4,
    estadoRepo: "Pendiente",
  },
];

export function buscarClase(id: string): ClaseRegistro | undefined {
  return CLASES.find((c) => c.id === id);
}

/** Aprobación oficial: solo la decide la corrección registrada en este archivo. */
export function estaAprobadaOficial(id: string): boolean {
  return buscarClase(id)?.estadoRepo === "Aprobada";
}

export function clasesAprobadasOficiales(): ClaseRegistro[] {
  return CLASES.filter((c) => c.estadoRepo === "Aprobada");
}

export function clasesDeCarpeta(carpeta: string): ClaseRegistro[] {
  return CLASES.filter((c) => c.carpeta === carpeta);
}
