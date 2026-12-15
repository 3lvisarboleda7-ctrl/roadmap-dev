# CLAUDE.md · Roadmap fullstack de Elvis

Memoria del proyecto para Antigravity y Claude Code. Léela completa antes de cualquier cambio.

## Objetivo

Este repositorio público **es el curso**: un cuaderno interactivo de entrenamiento fullstack que se publica como sitio web y PWA offline (Astro Starlight) para leerlo en el celular o entrenarlo conectado al editor en la PC.

- **Meta de Elvis:** llegar a entrevistas técnicas de desarrollador fullstack resolviendo sin IA, con su cabeza, en papel, en voz alta y con cronómetro.
- **Rol del agente (Antigravity / Claude):** escribir y actualizar las clases, actuar como entrevistador técnico estricto al evaluar código, papel y grabaciones de voz, y registrar las correcciones. **Nunca entrega soluciones antes del intento** de Elvis, y **Elvis nunca se autocalifica**.
- **Lo que NO va en este repo público:** las soluciones, audios `.webm` ni respaldos personales de Elvis. Su código de práctica (`clase-01/ejercicios.js`), entregas locales (`entregas/<id>/`) y fotos de papel viven en su repositorio **privado** hermano (`../roadmap-practica` → `https://github.com/3lvisarboleda7-ctrl/roadmap-practica`).
- Elvis estudia Ingeniería de Sistemas en Lima, Perú. Todo el contenido va en **español**.
- Fecha oficial de inicio del entrenamiento: **sábado 19 de diciembre de 2026 (`2026-12-19`)**.

## Roadmap

Siete fases en unas **29 semanas**, a unas **10 horas por semana**, con las dos pistas paralelas (**Entrevistas** y **Cloud AWS**) integradas dentro de cada clase para que nada quede suelto.

| Fase                                 | Semanas        | Carpeta en `src/content/docs/` |
| ------------------------------------ | -------------- | ------------------------------ |
| Diagnóstico (Clase 00)               | antes de la 1  | `diagnostico/`                 |
| 1. Lógica y JavaScript puro          | 1–4            | `fase-1/`                      |
| 2. Estructuras de datos y algoritmos | 5–11           | `fase-2/`                      |
| 3. Fundamentos web                   | 12–15          | `fase-3/`                      |
| 4. Backend y bases de datos          | 16–21          | `fase-4/`                      |
| 5. React sin plantillas              | 22–25          | `fase-5/`                      |
| 6. Integración profesional           | 26–29          | `fase-6/`                      |
| Paralelo integrado · Entrevistas     | todo el camino | `entrevistas/`                 |
| Paralelo integrado · Cloud (AWS)     | 1–2 h/semana   | `aws/`                         |

El mapa unificado fase por fase está en `src/content/docs/inicio/roadmap.mdx` y en el `index.mdx` de cada carpeta. Esa tabla es la fuente de verdad: si cambia el plan, se cambia ahí primero.

Decisiones ya tomadas (no las reabras sin que Elvis lo pida):

- Fase 1: tests con `node:test` desde el inicio y ejercicios de "predice la salida" en papel por bloque.
- Fase 2: lista fija de unos 60 problemas del NeetCode 150, por patrón.
- Fase 4: un solo proyecto, el buscador desde cero (índice invertido, TF-IDF, similitud coseno) como API REST con auth, validación y tests.
- Fase 5: tres ejercicios cortos antes del proyecto (formulario controlado, `useFetch`, estado elevado).
- Git básico desde la semana 1; Git avanzado en la fase 6.
- Entrevistas: integrada en cada clase; defensa de `Proyecto 01 · Buscador` y `Proyecto 02 · ContextApp`, un simulacro por semana y, una vez por fase, arreglar un programa roto solo con el depurador.
- AWS: integrada en cada clase; primero los 7 cursos asignados en su trabajo en orden (resumidos en 5 líneas sin mirar en `<BitacoraAWS />`), luego Cloud Practitioner Essentials, mini proyecto `S3 → EventBridge → Lambda → SNS/SES`, mapeo RDS/S3 en Fase 4 y despliegue real con alarma de presupuesto en Fase 6.

## Estructura de carpetas

```text
roadmap-dev/
├── CLAUDE.md                        ← esta memoria
├── README.md                        ← qué es, cómo correrlo y publicarlo
├── astro.config.mjs                 ← Starlight, menú, Mermaid, PWA, Tailwind, puente local dev
├── package.json
├── templates/
│   └── clase.mdx                    ← plantilla obligatoria para cada clase nueva
├── docs/
│   ├── estructura.md                ← arquitectura, puente local seguro y flujos con diagramas
│   └── arquitectura.archify.json    ← especificación fuente congelada del mapa Archify
├── scripts/
│   ├── generar-iconos.mjs           ← regenera íconos PWA desde el logo
│   ├── puente-entrega-local.mjs     ← integración solo-dev (localhost ↔ ../roadmap-practica/entregas)
│   └── evaluacion-esquema.mjs       ← valida el dictamen del evaluador antes de mostrarlo
├── tests/                           ← node:test de la lógica, el puente, el esquema y el registro
├── src/
│   ├── content.config.ts            ← colección de Starlight (no tocar)
│   ├── data/clases.ts               ← REGISTRO ÚNICO de clases: estado, notas, repasos y aprobación
│   ├── content/docs/                ← EL CURSO: cada .mdx es una página del sitio
│   │   ├── index.mdx                ← Inicio: cómo funciona, plantilla y reglas
│   │   ├── inicio/                  ← roadmap, recursos, progreso
│   │   ├── diagnostico/             ← Clase 00 (en frío: sin diagramas, pistas ni respuestas)
│   │   ├── fase-1/ … fase-6/        ← index.mdx (resumen + paralelo) + clase-NN.mdx
│   │   ├── entrevistas/             ← Proyectos 01 y 02 con simulador de voz a ciegas
│   │   └── aws/                     ← Bitácora de 5 líneas, flashcards y mini proyecto
│   ├── components/                  ← Componentes interactivos propios (ver lista abajo)
│   ├── scripts/
│   │   ├── logica.ts                ← Lógica pura testeable: fechas, sábados, racha, respaldo JSON
│   │   ├── gamificacion.ts          ← Racha reversible, XP, cola de sábados (1.º→2.º→+3), audio/confeti
│   │   └── puenteLocal.ts           ← Cliente navegador del puente local seguro con auto-renovación CSRF
│   ├── assets/                      ← logo
│   └── styles/global.css            ← Design system (Inter + JetBrains Mono, WCAG AA/AAA claro/oscuro)
├── public/                          ← favicon, íconos PWA y visor standalone arquitectura.html
├── .agents/skills/                  ← skills para Antigravity (nueva-clase, registrar-correccion)
├── .claude/commands/                ← comandos equivalentes para Claude Code
└── .github/workflows/               ← check.yml (cada PR) y deploy.yml (cada merge a main)
```

Qué va dónde:

- **Clase nueva:** `src/content/docs/fase-N/clase-NN.mdx`, con `sidebar.order: NN`. El número de clase es correlativo en todo el curso: el siguiente es el que sigue al último de `src/data/clases.ts`.
- **Proyecto de defensa o simulacro:** `src/content/docs/entrevistas/proyecto-NN.mdx`.
- **Al agregar una clase:** regístrala **solo** en `src/data/clases.ts` (con `total` igual a los ítems de su `<Checklist>`). El índice de la fase (`<ClasesDeFase>`), el tablero `<ProgresoLocal>`, la tabla `<RegistroOficial>` y el botón de Coach Clawd se generan desde ahí; `npm test` verifica que coincidan.
- **Correcciones:**
  - _En práctica local instantánea (`localhost:4321`):_ el dictamen queda en `../roadmap-practica/entregas/<id>/evaluacion.json` y se muestra dentro de la misma tarjeta de la página sin ensuciar el repo público. Cada ítem lleva `ejercicioId` (id del `<Cronometro>`): con `0` o `1` la página agenda el repaso de sábado sola. El evaluador automático escribe un borrador que el puente valida antes de publicarlo.
  - _En entrega oficial cerrada:_ se documenta además en `## Corrección` del `.mdx` y se actualizan estado, nota, tiempo, próximo sábado y `fechaAprobacion` en `src/data/clases.ts` vía pull request. Es la **única** forma de aprobar una clase.

## Plantilla de clase y sus reglas

Toda clase desde la 01 sigue `templates/clase.mdx`, en este orden:

1. **Introducción:** historia o dato curioso que explique por qué funciona así y por qué sale en entrevistas. Diagrama Mermaid (por ejemplo, `timeline`) si hay fechas o etapas.
2. **Calentamiento (10 min):** `<Calentamiento idCrono="cNN-calentamiento" sugerencia="..." />`, que prioriza automáticamente el ejercicio más urgente de la cola de repasos de sábado.
3. **Antes de empezar:** cómo se trabaja la clase, fuentes libres, carpeta de ejercicios con `node:test` (solo se dan los tests del primer ejercicio propio) y Git si aplica.
4. **Un bloque por concepto** (`## Bloque N · Concepto`), cada uno con, en este orden:
   - **Concepto:** una idea por párrafo, diagrama Mermaid y/o `<TrazaEjecucion />` (visualizador paso a paso de Stack/Heap/Hoisting exclusivamente sobre código conceptual, **jamás** sobre soluciones de ejercicios), ejemplo comentado y `> **En resumen:**`.
   - **Predice la salida:** fragmento corto para resolver en papel, seguido de `<Respuesta id="..." esperado={"..."}>` (comparador línea por línea sin autocompletado, verificado antes ejecutándolo con `node`), más explicación breve y `<MicroQuiz />` conceptual opcional.
   - **Ejercicios:** primero **fuentes libres** comprobadas con enlace directo y tiempo; después los **propios**, cada uno con su `<Cronometro id="..." />` persistente y tests de `node:test`.
5. **Cierre:** ejercicios que mezclan varios conceptos de la clase.
6. **Pistas paralelas de esta semana:** sección `## Pistas paralelas de esta semana` con `<MisionParalela />` conectando el bloque exacto de **Entrevistas** y el curso/hito de **Cloud (AWS)** que tocan esa semana según `inicio/roadmap.mdx` (con progreso leído en vivo desde `localStorage`).
7. **Entrega:** `<Checklist id="clase-NN">` y `<ReporteEntrega />` (que en `localhost` detecta el código en `roadmap-practica` y envía/evalúa directo en la página sin botones de copiar, y en móvil ofrece empaquetado portátil).
8. **Corrección:** `"Pendiente de tu entrega."` hasta la corrección oficial, seguido de `<PistasClawd />` con pistas socráticas graduadas (`pista1`, `pista2`, cero código regalado).

La **Clase 00** es un diagnóstico en frío: lleva cronómetros individuales, `<MisionParalela />`, `<ReporteEntrega pedirCodigo={false} />` y `<PistasClawd modo="diagnostico" />`, pero **no lleva diagramas, pistas ni respuestas**.

### Reglas inquebrantables del entrenamiento y la interfaz

- **Sin IA para resolver y cero soluciones filtradas:** nunca escribas la solución de un ejercicio en ejemplos, `<TrazaEjecucion />`, `<MicroQuiz />`, `<Flashcards />` ni `<PistasClawd />`.
- **Cero autocalificación:** Elvis no se puntúa a sí mismo ni marca rúbricas con spoilers. Toda evaluación `0–2` de código, papel y audios `.webm` la realiza el agente como entrevistador técnico estricto. Ningún componente puede ofrecer un control para que Elvis se ponga nota o se apruebe: las notas llegan por `evaluacion.json` y la aprobación por `src/data/clases.ts`.
- **Gamificación 100% reversible:** todas las claves en `localStorage` usan el prefijo `roadmap-dev:` (para viajar en Exportar/Importar JSON y limpiarse con `reiniciarProgresoLocal()`, que también borra la base `IndexedDB` `roadmap-dev-voz`). Si una barra vale `0%`, usa `scaleX(0)` (nunca mínimos residuales como `0.04`).
- **Repasos los sábados por la mañana (`1.º → 2.º → +3 sábados`):** todo ejercicio con `0` o `1` se repite desde cero tres sábados (primer sábado tras fallarlo → sábado siguiente → tres sábados después; si falla en un repaso, reinicia en etapa 1).
- **Estándar UI/UX (`ui-ux-pro-max`):** cero emojis como íconos en componentes (solo SVG inline limpios `24×24`), objetivos táctiles `>= 44×44 px`, `cursor: pointer`, contraste WCAG AA/AAA en temas oscuro y claro, cero scroll horizontal en `375 px` y respeto a `prefers-reduced-motion`.
- **Seguridad del puente local (`scripts/puente-entrega-local.mjs`):** solo existe en `astro dev`, nunca en `dist/`. Sus barreras y el flujo del evaluador están descritos en [docs/estructura.md](docs/estructura.md#seguridad-de-la-conexión-entre-la-página-y-el-editor) y probados en `tests/puente.test.mjs`; si cambias una barrera, actualiza ambos.

## Flujo de trabajo con pull requests

1. Elvis pide una clase nueva, mejora o corrección oficial.
2. Creas una rama descriptiva (`clase-02-closures`, `correccion-clase-00`, `docs-...`) desde `main`.
3. Corres `npm run check` (formato, lint Markdown, tests, tipos y build completo) y corriges cualquier fallo.
4. Subes la rama y entregas el enlace de pull request con el resumen de cambios. El workflow `check.yml` vuelve a validarlo en GitHub.
5. Elvis revisa y aprueba. **Nunca hagas push directo a `main` ni merge de un PR.**

## Convenciones de estilo y componentes

- **Idioma:** español, tuteo, frases cortas y directas.
- **Componentes de Starlight:** `Aside`, `Steps`, `Tabs`/`TabItem`, `Card`/`LinkCard`.
- **Componentes propios en `src/components/`:** `Checklist`, `Cronometro`, `Respuesta`, `TrazaEjecucion`, `MicroQuiz`, `Calentamiento`, `MisionParalela`, `ReporteEntrega`, `SimuladorEntrevista`, `BitacoraAWS`, `Flashcards`, `PistasClawd`, `ProgresoLocal`, `GraficosProgreso`, `RegistroOficial`, `ClasesDeFase`, `BannerMascotaHero` y `Mascota` (global vía `FooterConMascota`).
- **Enlaces internos:** absolutos con la base `/roadmap-dev/.../` y barra final (salvo archivos estáticos `.html` como `/roadmap-dev/arquitectura.html`).
- **MDX:** las llaves `{ }` fuera de bloques de código se interpretan como expresiones JS; en prosa escríbelas siempre dentro de backticks.

## Comandos

```bash
npm install                       # instalar dependencias
npm run dev                       # servidor local + puente al editor en http://localhost:4321/roadmap-dev/
npm run build                     # construir en dist/ (incluye Pagefind, PWA y validación de enlaces)
npm run preview                   # previsualizar el build estático
npm run check                     # Prettier + markdownlint + tests + astro check + astro build
npm test                          # node:test de tests/ (lógica, puente, esquema y registro)
npm run typecheck                 # astro check (TypeScript estricto en .astro y .ts)
npm run format                    # formatear con Prettier
npm run lint:md                   # validar todos los .md y .mdx
node scripts/generar-iconos.mjs   # regenerar íconos PWA tras cambiar el logo
# En Windows si el node global es <22.23.4, invoca Astro con:
npx -y node@22 ./node_modules/astro/bin/astro.mjs build
```

## Stack

Astro 7 + Starlight 0.43 (MDX, Expressive Code y Pagefind), `astro-mermaid` + `mermaid` (solo `flowchart` y `timeline` se precargan offline), `@vite-pwa/astro` (PWA offline), Tailwind CSS 4 (`@astrojs/starlight-tailwind`), fuentes Inter y JetBrains Mono servidas por `@fontsource-variable` (sin Google Fonts), `starlight-links-validator`, `node:test`, `@astrojs/check`, Prettier y `markdownlint-cli2`. Publicación en GitHub Pages (`withastro/action`, acciones fijadas por SHA y actualizadas por Dependabot).
