# CLAUDE.md · Roadmap fullstack de Elvis

Memoria del proyecto para Claude Code. Léela completa antes de cualquier cambio.

## Objetivo

Este repositorio **es el curso**: un cuaderno de entrenamiento fullstack que se publica como sitio web (Astro Starlight) para leerlo en el celular o en la PC.

- **Meta de Elvis:** llegar a entrevistas técnicas de desarrollador fullstack resolviendo sin IA, con su cabeza, en papel y con cronómetro.
- **Rol de Claude:** escribir y actualizar las clases, y registrar las correcciones. Claude enseña y corrige, pero **nunca entrega soluciones antes del intento** de Elvis.
- **Lo que NO va en este repo:** las soluciones de Elvis. Su código de práctica (`clase-01/ejercicios.js`, fotos de papel, etc.) vive en su repositorio privado aparte: `https://github.com/3lvisarboleda7-ctrl/roadmap-practica`. Aquí solo hay enunciados, explicaciones, tests de ejemplo y el registro de correcciones.
- Elvis estudia Ingeniería de Sistemas en Lima, Perú. Todo el contenido va en **español**.
- Inicia el sábado 19 de diciembre de 2026.

## Roadmap

Siete fases en unas **29 semanas**, a unas **10 horas por semana**, con dos pistas en paralelo.

| Fase                                 | Semanas        | Carpeta en `src/content/docs/` |
| ------------------------------------ | -------------- | ------------------------------ |
| Diagnóstico (Clase 00)               | antes de la 1  | `diagnostico/`                 |
| 1. Lógica y JavaScript puro          | 1–4            | `fase-1/`                      |
| 2. Estructuras de datos y algoritmos | 5–11           | `fase-2/`                      |
| 3. Fundamentos web                   | 12–15          | `fase-3/`                      |
| 4. Backend y bases de datos          | 16–21          | `fase-4/`                      |
| 5. React sin plantillas              | 22–25          | `fase-5/`                      |
| 6. Integración profesional           | 26–29          | `fase-6/`                      |
| Paralelo · Entrevistas               | todo el camino | `entrevistas/`                 |
| Paralelo · Cloud (AWS)               | 1–2 h/semana   | `aws/`                         |

Los temas y mini proyectos de cada fase están en `src/content/docs/inicio/roadmap.mdx` y en el `index.mdx` de cada carpeta. Esa tabla es la fuente de verdad: si cambia el plan, se cambia ahí primero.

Decisiones ya tomadas (no las reabras sin que Elvis lo pida):

- Fase 1: tests con `node:test` desde el inicio y 3 "predice la salida" por clase.
- Fase 2: lista fija de unos 60 problemas del NeetCode 150, por patrón.
- Fase 4: un solo proyecto, el buscador desde cero (índice invertido, TF-IDF, similitud coseno) como API REST con auth, validación y tests.
- Fase 5: tres ejercicios cortos antes del proyecto (formulario controlado, `useFetch`, estado elevado).
- Git básico desde la semana 1; Git avanzado en la fase 6.
- Entrevistas: un simulacro por semana y, una vez por fase, arreglar un programa roto solo con el depurador.
- AWS: primero los 7 cursos asignados en su trabajo, en orden; el despliegue real llega en la fase 6.

## Estructura de carpetas

```text
roadmap-dev/
├── CLAUDE.md                   ← esta memoria
├── README.md                   ← qué es, cómo correrlo y publicarlo
├── astro.config.mjs            ← Starlight, menú lateral, Mermaid, PWA, Tailwind, usuario de GitHub
├── package.json
├── templates/
│   └── clase.mdx               ← plantilla de clase: cópiala para cada clase nueva
├── docs/
│   └── estructura.md           ← estructura y flujo de trabajo, con diagrama
├── src/
│   ├── content.config.ts       ← colección de Starlight (no tocar)
│   ├── content/docs/           ← EL CURSO: cada .mdx es una página del sitio
│   │   ├── index.mdx           ← Inicio: cómo funciona, plantilla y reglas
│   │   ├── inicio/             ← roadmap, webs y repos de apoyo, progreso
│   │   ├── diagnostico/        ← Clase 00
│   │   ├── fase-1/ … fase-6/   ← index.mdx (resumen) + clase-NN.mdx
│   │   ├── entrevistas/        ← pista paralela: simulacros y proyectos de defensa
│   │   └── aws/                ← pista paralela cloud
│   ├── components/             ← Checklist, Cronometro, Respuesta, TrazaEjecucion, MicroQuiz, Calentamiento, MisionParalela, ReporteEntrega, SimuladorEntrevista, BitacoraAWS, Flashcards, Mascota, ProgresoLocal
│   ├── assets/                 ← logo
│   └── styles/global.css       ← Tailwind + estilos propios
├── public/                     ← favicon e íconos de la PWA
├── scripts/generar-iconos.mjs  ← regenera los íconos desde el logo
├── .agents/skills/             ← skills del workspace para Antigravity (nueva-clase, registrar-correccion)
├── .claude/commands/           ← comandos equivalentes para Claude Code
└── .github/workflows/          ← check.yml (cada PR) y deploy.yml (cada merge a main)
```

Qué va dónde:

- **Clase nueva:** `src/content/docs/fase-N/clase-NN.mdx`, con `sidebar.order: NN`. El número de clase es correlativo en todo el curso (la siguiente es la 02).
- **Proyecto de defensa o simulacro:** `src/content/docs/entrevistas/proyecto-NN.mdx`.
- **Al agregar una clase:** súmala también a la tabla "Registro de clases" y a la lista `clases` de `<ProgresoLocal>` en `inicio/progreso.mdx`, y al índice de su fase.
- **Correcciones:** en la sección `## Corrección` de la clase, y la nota, el tiempo y el próximo repaso en la tabla de `inicio/progreso.mdx`.

## Plantilla de clase y sus reglas

Toda clase desde la 01 sigue `templates/clase.mdx`, en este orden:

1. **Introducción:** historia o dato curioso que explique por qué funciona así y por qué lo preguntan en entrevistas. Diagrama Mermaid (por ejemplo, `timeline`) si hay fechas o etapas.
2. **Calentamiento (10 min):** `<Calentamiento />` conectado a la cola de repasos de sábado para rehacer desde cero un problema pendiente (o la sugerencia de la clase si la cola está limpia).
3. **Antes de empezar:** cómo se trabaja la clase, fuentes libres que usa, carpeta de ejercicios con `node:test` (solo se dan los tests del primer ejercicio propio) y lo de Git si aplica.
4. **Un bloque por concepto** (`## Bloque N · Concepto`), cada uno con, en este orden:
   - **Concepto:** una idea por párrafo, diagrama Mermaid y/o `<TrazaEjecucion />` (visualizador paso a paso de Stack/Heap/Hoisting puramente conceptual, jamás con soluciones de ejercicios), ejemplo de código comentado, `> **En resumen:**` al final.
   - **Predice la salida:** fragmento corto para resolver en papel. La respuesta va dentro de `<Respuesta id="..." esperado="...">` (con comparador línea por línea sin autocompletado), **ejecutada antes con `node`** para que sea exacta, con una o dos líneas de por qué. Puede ir seguida de un `<MicroQuiz />` conceptual breve.
   - **Ejercicios:** primero **fuentes libres** (javascript.info en español, Exercism, Eloquent JavaScript, Codewars) con enlace directo comprobado y tiempo; después los **propios**, con `<Cronometro id="..." />` persistente y tests de `node:test`.
5. **Cierre:** ejercicios que mezclan los conceptos de la clase.
6. **Pistas paralelas de esta semana:** `<MisionParalela />` integrando dentro de la clase la tarea concreta de **Entrevistas** y el curso/hito de **Cloud (AWS)** de esa semana (con estado sincronizado en vivo desde `localStorage`) para que ninguna pista paralela quede suelta.
7. **Entrega:** chat con el nombre de la clase; fotos del papel, una por hoja, con clase, bloque y ejercicio escritos arriba, enviadas en el chat principal con Claude; `<Checklist id="clase-NN">` y `<ReporteEntrega />` para copiar tiempos y pistas en un clic.
8. **Corrección:** "Pendiente de tu entrega." hasta que Elvis entregue, seguido de `<PistasClawd />` con pistas graduadas socráticas (cero código de solución).

La Clase 00 es un diagnóstico: misma forma, pero mide en vez de enseñar, y no lleva diagramas ni respuestas (darían pistas).

### Reglas del entrenamiento (respetarlas al escribir)

- **Sin IA para resolver:** Claude nunca escribe la solución de un ejercicio en el repo, ni en ejemplos, diagramas o "pistas" que la regalen. El concepto enseña la idea; el ejercicio lo resuelve Elvis. La solución completa solo llega en la corrección, después de su intento, y si él pide pistas se dan graduadas ("pista 1", "pista 2"…).
- **La única respuesta visible es la de "Predice la salida"**, y siempre dentro de `<Respuesta>`.
- **Papel** para las predicciones y una vez por semana para simular entrevista; **siempre con cronómetro**: cada ejercicio lleva su tiempo límite.
- **Calentamiento de 10 minutos** al empezar cada clase.
- **Repasos los sábados por la mañana:** cada ejercicio fallado se repite el primer sábado después de fallarlo, el sábado siguiente y tres sábados después. Si falla en un repaso, se reinicia.
- **Fuentes libres primero**, luego ejercicios propios. Abrir cada enlace antes de ponerlo; si no se pudo comprobar, no se pone.
- **Un solo lenguaje para el stack:** JavaScript y luego TypeScript. Python solo para comparar en el proyecto del buscador.
- **"No lo sé" es una respuesta válida.**
- Duración realista: suma los tiempos de los ejercicios y ponla al inicio de la clase.

## Flujo de trabajo con pull requests

1. Elvis pide una clase nueva o un cambio.
2. Claude crea una rama (`clase-02-closures`, `fix-clase-01-enlace`, `correccion-clase-00`…) y edita los `.mdx`.
3. Claude corre `npm run check` y arregla todo lo que falle.
4. Claude abre un pull request con un resumen de qué cambió en cada clase. El workflow `check.yml` vuelve a revisarlo.
5. Elvis revisa y aprueba. **Nada se publica sin su OK.**
6. Con el merge a `main`, `deploy.yml` construye y publica en GitHub Pages.

Nunca hagas push directo a `main` ni merge de un PR: eso lo hace Elvis.

## Convenciones de estilo

- **Idioma:** español, tuteo, frases cortas y claras. Términos técnicos en inglés cuando así se usan (closure, hoisting, scope), explicados la primera vez.
- **Encabezados:** `## Bloque N · Concepto`, `### Predice la salida (en papel, N min)`, `### Ejercicios`. Títulos de clase: `Clase NN · Tema`.
- **Formato de ejercicio:** `- [Nombre](enlace) · sitio · N min` para fuentes libres; `- **nombreFuncion (N min).** enunciado` para los propios.
- **Diagramas:** siempre Mermaid en un bloque ` ```mermaid `. Nada de imágenes de diagramas.
- **Componentes de Starlight** (de `@astrojs/starlight/components`): `Aside` para notas y advertencias, `Steps` para pasos, `Tabs`/`TabItem` para variantes, `Card`/`LinkCard` para accesos. Propios: `Respuesta`, `Checklist`, `ProgresoLocal`, `Cronometro`, `Mascota` (global vía `FooterConMascota`).
- **Enlaces internos:** absolutos con la base, por ejemplo `/roadmap-dev/fase-1/clase-01/`, con barra final. El validador de enlaces falla el build si alguno está roto.
- **MDX:** las llaves `{ }` fuera de bloques de código se leen como JavaScript. Escríbelas dentro de backticks.
- Ejemplos de código en JavaScript moderno, con comentarios en español.

## Comandos

```bash
npm install           # instalar dependencias (Node 20.19 o más reciente; el repo usa 22)
npm run dev           # servidor local en http://localhost:4321/roadmap-dev/
npm run build         # construir el sitio en dist/ (incluye validación de enlaces y buscador)
npm run preview       # ver el build como quedará publicado
npm run check         # todo lo que revisa el PR: Prettier, markdownlint y build
npm run format        # arreglar formato con Prettier
npm run lint:md       # revisar Markdown y MDX
node scripts/generar-iconos.mjs   # regenerar íconos de la PWA tras cambiar el logo
```

## Stack

Astro 7 + Starlight 0.43 (MDX, Expressive Code y Pagefind incluidos), astro-mermaid + mermaid, @vite-pwa/astro (instalable y sin internet), Tailwind CSS 4 con @astrojs/starlight-tailwind, starlight-links-validator, Prettier y markdownlint-cli2. Publicación en GitHub Pages con GitHub Actions (`withastro/action`). Repo `https://github.com/3lvisarboleda7-ctrl/roadmap-dev`, dirección `https://3lvisarboleda7-ctrl.github.io/roadmap-dev/`.
