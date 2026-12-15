# Roadmap fullstack

Cuaderno interactivo de entrenamiento fullstack sin IA para resolver con tu cabeza, en papel y con cronómetro. Las clases viven en este repositorio público como archivos MDX, se actualizan mediante pull requests, y GitHub Actions publica el sitio en GitHub Pages con cada merge a `main`.

- **Sitio público (PWA offline):** `https://3lvisarboleda7-ctrl.github.io/roadmap-dev/`
- **Mapa interactivo de arquitectura:** `https://3lvisarboleda7-ctrl.github.io/roadmap-dev/arquitectura.html`
- **Repositorio del curso (público):** `https://github.com/3lvisarboleda7-ctrl/roadmap-dev`
- **Repositorio de práctica, audios y soluciones (privado):** `https://github.com/3lvisarboleda7-ctrl/roadmap-practica`

## Qué incluye el cuaderno

- **Inicio y Roadmap unificado (29 semanas):** siete fases con las dos pistas paralelas (**Entrevistas** y **Cloud AWS**) integradas dentro de cada clase mediante `<MisionParalela />` para que ningún bloque quede suelto.
- **Clases y proyectos activos:**
  - `Clase 00 · Diagnóstico` (en frío, con cronómetros persistentes por ejercicio y entrega sin autocalificación).
  - `Clase 01 · Tipos, variables y scope` (con calentamiento dinámico `<Calentamiento />`, trazas paso a paso de Stack/Heap y Hoisting/TDZ en `<TrazaEjecucion />`, comparador línea por línea sin autocompletado en `<Respuesta />`, `<MicroQuiz />` y pistas socráticas graduadas de Coach Clawd).
  - `Proyecto 01 · Defensa del buscador` y `Proyecto 02 · Defensa de ContextApp` (con `<SimuladorEntrevista />` a ciegas, grabación local `.webm` por repregunta y transcripción continua en español).
  - `Pista Cloud (AWS)` (con `<BitacoraAWS />` para la regla de _resumir en 5 líneas sin mirar_ los 7 cursos asignados y mazo `<Flashcards />` de decisiones de arquitectura).
- **Tablero de progreso y gamificación reversible:** indicadores KPI, gráficos SVG (donut, columnas de 14 días frente a meta diaria y mapa de calor de 8 semanas), racha y niveles XP reversibles antes del arranque oficial (`2026-12-19`), respaldo Exportar/Importar JSON y cola de repasos de los sábados (`1.º → 2.º → +3 sábados`). Todo sale del registro único `src/data/clases.ts`.
- **Evaluación externa sin autocalificación (puente local seguro en PC):** en `http://localhost:4321/roadmap-dev/` tus grabaciones, transcripciones, tiempos y código se sincronizan con `../roadmap-practica/entregas/` sin copiar ni pegar. El evaluador devuelve un dictamen que el puente valida antes de mostrarlo; los ejercicios con `0` o `1` entran solos a la cola de sábados. Nadie más que el entrevistador puede aprobar una clase.

La estructura completa, las barreras de seguridad del puente local y el flujo de trabajo están en [docs/estructura.md](docs/estructura.md) (referencia única). Las reglas pedagógicas y técnicas para el asistente están en [CLAUDE.md](CLAUDE.md).

## Correrlo en tu PC (con puente al editor activo)

Necesitas Node.js `>=22.23.4` (requisito de Astro 7; ver `.nvmrc`).

```bash
npm install
npm run dev
```

> **Nota en Windows si tu `node` global es `<22.23.4`:** ejecuta el servidor o el build con `npx -y node@22 ./node_modules/astro/bin/astro.mjs dev` (o `build`).

Abre `http://localhost:4321/roadmap-dev/`:

- **En `localhost:4321` (modo PC + editor):** se activa automáticamente el puente seguro hacia `../roadmap-practica/entregas/` y el evaluador incremental de audios y código en segundo plano (sin botón de copiar). El puerto es fijo: si 4321 está ocupado, cierra el otro proceso antes de `npm run dev`.
- **En `github.io` (modo celular / fuera de casa):** funciona 100% estático e instalable sin internet (PWA), sin acceso a tu disco local.

| Comando             | Qué hace                                                                                           |
| ------------------- | -------------------------------------------------------------------------------------------------- |
| `npm run dev`       | Servidor local en `localhost:4321` con recarga automática y puente seguro hacia `roadmap-practica` |
| `npm run build`     | Construye el sitio estático en `dist/`, genera la PWA y valida todos los enlaces internos          |
| `npm run preview`   | Muestra el build estático tal como quedará publicado en GitHub Pages                               |
| `npm run check`     | Formato, Markdown, tests, tipos y build: lo mismo que revisa cada PR                               |
| `npm test`          | Tests `node:test` de la lógica, el puente, el esquema del dictamen y el registro de clases         |
| `npm run typecheck` | `astro check`: TypeScript estricto en componentes y scripts                                        |
| `npm run format`    | Arregla el formato con Prettier                                                                    |
| `npm run lint:md`   | Revisa todos los archivos `.md` y `.mdx`                                                           |

## Publicación en GitHub Pages

1. `astro.config.mjs` ya está configurado con `GITHUB_USER = "3lvisarboleda7-ctrl"` y `REPO = "roadmap-dev"`.
2. Cada pull request hacia `main` ejecuta `.github/workflows/check.yml` (`npm run check`).
3. Cada merge a `main` ejecuta `.github/workflows/deploy.yml` y publica automáticamente en `https://3lvisarboleda7-ctrl.github.io/roadmap-dev/`. Tus soluciones, audios `.webm` y respaldos personales nunca van aquí: viven en `roadmap-practica` (privado) y están bloqueados también en `.gitignore`.

## Instalarlo en el celular (PWA offline)

Abre `https://3lvisarboleda7-ctrl.github.io/roadmap-dev/` en el navegador del celular y elige **Agregar a la pantalla de inicio** (o **Instalar app**). Todas las clases, trazas interactivas, diagramas Mermaid, fuentes e íconos quedan guardados para estudiar sin internet (unos 4 MB).

## Trabajar con Antigravity o Claude Code

Abre el repositorio en Antigravity o Claude Code y pide, por ejemplo, _"escribe la Clase 02 de closures"_ o _"registra la corrección oficial de la Clase 01"_. El agente lee `CLAUDE.md`, sigue `templates/clase.mdx` y prepara una rama para pull request. Tú revisas y haces el merge; nada se publica sin tu OK.

Flujos incluidos:

- **Antigravity:** skills `nueva-clase` y `registrar-correccion` en `.agents/skills/` (fuente única de ambos flujos).
- **Claude Code:** `/nueva-clase` y `/registrar-correccion` en `.claude/commands/`, que remiten a esos mismos skills.
