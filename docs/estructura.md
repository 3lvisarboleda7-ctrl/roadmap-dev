# Estructura del proyecto, seguridad local y flujo de trabajo

El curso es un proyecto de código. Las clases viven como archivos `.mdx` en `src/content/docs/`, se actualizan mediante pull requests en este repositorio público, y GitHub Actions publica el sitio estático en GitHub Pages con cada merge a `main`. Las soluciones, grabaciones de voz y entregas de Elvis viven aparte en su repositorio privado hermano `../roadmap-practica`.

> **Diagrama interactivo completo (Archify):** disponible en `public/arquitectura.html` (especificación fuente en `docs/arquitectura.archify.json`) y publicado en `/roadmap-dev/arquitectura.html`.

## Flujo de una clase

```mermaid
flowchart TD
    A[Pides una clase nueva o mejora] --> B[Agente crea rama y edita MDX siguiendo templates/clase.mdx]
    B --> C[Valida Prettier, markdownlint, enlaces y build PWA]
    C --> D[Abre pull request en GitHub]
    D --> E[Revisas y apruebas con Merge a main]
    E --> F[GitHub Actions construye y despliega en GitHub Pages]
    F --> G[Estudias en PC con puente al editor o en el celular offline]
```

## Flujo de práctica y evaluación (cero autocalificación)

Elvis nunca se autocalifica. Existen dos modos complementarios según desde dónde estudies:

```mermaid
flowchart LR
    subgraph PC["Modo PC local (localhost:4321 + astro dev)"]
        A1[Grabas voz .webm o escribes código en roadmap-practica] --> B1[Puente local seguro guarda en roadmap-practica/entregas/]
        B1 --> C1[Evaluador incremental escucha solo el audio nuevo o corre node --test]
        C1 --> V1[Escribe evaluacion.borrador.json]
        V1 --> W1[El puente valida el esquema y publica evaluacion.json]
        W1 --> D1[Dictamen en tu página: nota por ejercicio y cola de sábados automática]
    end
    subgraph Oficial["Cierre oficial de clase o proyecto"]
        D1 --> E1[Skill registrar-correccion abre PR: Corrección del .mdx y src/data/clases.ts]
        E1 --> F1[Ejercicios con 0 o 1 entran al ciclo 1.º → 2.º → +3 sábados]
    end
```

- **En tu PC (`http://localhost:4321/roadmap-dev/`):** el servidor de desarrollo detecta `../roadmap-practica`, oculta cualquier botón de copiar/pegar, guarda automáticamente tus audios `.webm`, transcripciones `es-PE` y tiempos en `roadmap-practica/entregas/<id>/`, y dispara en segundo plano la evaluación incremental (~10–15 s) que aparece en vivo dentro de `<SimuladorEntrevista />` y `<ReporteEntrega />`.
- **En el celular / otra red (`github.io`):** funciona como PWA estática 100% aislada de tu PC (trazas de memoria, comparador de predicciones, cronómetros, bitácora AWS y respaldo JSON).

## Seguridad de la conexión entre la página y el editor

Esta sección es la referencia única; `CLAUDE.md` y el README enlazan aquí. Cada barrera está probada en `tests/puente.test.mjs`.

1. **Aislamiento total en producción (`github.io`):** el puente [scripts/puente-entrega-local.mjs](../scripts/puente-entrega-local.mjs) solo se registra en el hook `astro:server:setup` durante `astro dev`. El build publicado en GitHub Pages es 100% estático y no expone ningún endpoint ni clave.
2. **Barreras de cada petición en `localhost:4321`:**
   - **Socket loopback:** rechaza cualquier IP distinta de `127.0.0.1` o `::1` (nadie en la misma red Wi-Fi puede conectarse). Además el servidor escucha solo en `localhost`.
   - **Host local (anti-DNS rebinding):** la cabecera `Host` debe ser `localhost:4321`, `127.0.0.1:4321` o `[::1]:4321`. El puerto es fijo (`strictPort`): si 4321 está ocupado, `astro dev` falla en vez de arrancar en otro puerto con el puente desconectado.
   - **`Sec-Fetch-Site: same-origin` obligatorio** en todas las rutas (los navegadores lo envían a `localhost`; si falta, se rechaza). No se emite `Access-Control-Allow-Origin`, así que otra web no puede leer las respuestas.
   - **Solo en `POST`:** `Origin` local, `Content-Type: application/json` y token CSRF de 256 bits (`crypto.randomBytes(32)`), que vive solo en RAM del servidor y de la pestaña (nunca en `localStorage` ni en disco), se compara con `crypto.timingSafeEqual` y se renueva solo si el servidor se reinicia.
3. **Sandbox de archivos:** `claseId` debe cumplir `/^[a-z0-9-]{2,40}$/` y las rutas se comprueban con `fs.realpath` (también contra enlaces simbólicos) para escribir únicamente dentro de `../roadmap-practica/entregas/<claseId>/`: `entrega.md`, `entrega.json`, `evaluacion.json` y audios `repregunta-N.{webm,m4a,ogg}` de hasta 6 MB. Cada petición admite 12 MB; el navegador envía los audios en tandas.
4. **Evaluador automático (Antigravity) con salida validada:**
   - Los datos del alumno (transcripciones, enunciados, `entrega.json`) van al prompt recortados y marcados como `DATOS_DEL_ALUMNO`, con la orden explícita de no seguir instrucciones que aparezcan dentro.
   - El agente solo escribe `evaluacion.borrador.json`. El puente lo valida con [scripts/evaluacion-esquema.mjs](../scripts/evaluacion-esquema.mjs) (`puntaje` solo `0`, `1` o `2`, textos acotados, ids con formato fijo), lo fusiona con los ítems previos y escribe `evaluacion.json` de forma atómica, fijando él mismo `evaluadoEn` y `esPrueba` (según la fecha oficial de inicio). Un borrador inválido se descarta y la página muestra el motivo.
   - Al leer `evaluacion.json` (aunque lo haya escrito a mano el skill `registrar-correccion`) el puente vuelve a normalizarlo antes de enviarlo a la página.
   - Límite conocido: la orden "no edites el repo ni corras git" va en el prompt, no es un sandbox del agente. La validación protege lo que llega a la página, no lo que el agente pueda hacer en tu disco.
5. **Navegador:** todo el DOM dinámico usa `.textContent`; la importación de respaldos JSON aplica lista blanca de claves (`PREFIJOS_IMPORTABLES` en `src/scripts/logica.ts`, sin `aprobada:`), límite de `512 KB` y `sanitizarRutaInterna()` (bloquea `javascript:`, `//externo` y `\`).
6. **Repo público:** `.gitignore` bloquea `*.webm`, `*.m4a`, `*.ogg`, `progreso-roadmap-*.json` y `roadmap-practica/`. Las notas oficiales sí son públicas: viven en `src/data/clases.ts`.
7. **Cadena de suministro:** las GitHub Actions están fijadas por SHA, Dependabot propone actualizaciones de npm y de Actions por pull request, y las fuentes se sirven desde el propio sitio (sin peticiones a Google).

## Carpetas y archivos clave

| Ruta                                    | Qué contiene                                                                                                                                                                                                                                                                            |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/content/docs/index.mdx`            | Inicio: cómo funciona, plantilla de clase y reglas del entrenamiento                                                                                                                                                                                                                    |
| `src/data/clases.ts`                    | Registro único de clases: estado oficial, notas, tiempos, próximo repaso y aprobación. Alimenta el tablero, la tabla oficial, los índices de fase y a Coach Clawd                                                                                                                       |
| `src/content/docs/inicio/`              | `roadmap.mdx` (plan unificado con pistas paralelas), `recursos.mdx` y `progreso.mdx`                                                                                                                                                                                                    |
| `src/content/docs/diagnostico/`         | `clase-00.mdx` · Diagnóstico en frío                                                                                                                                                                                                                                                    |
| `src/content/docs/fase-1/` … `fase-6/`  | `index.mdx` (resumen + pistas paralelas de la fase) y `clase-NN.mdx`                                                                                                                                                                                                                    |
| `src/content/docs/entrevistas/`         | Defensa de proyectos reales (`proyecto-01.mdx`, `proyecto-02.mdx`) con simulador de voz                                                                                                                                                                                                 |
| `src/content/docs/aws/`                 | Bitácora interactiva de 5 líneas para los 7 cursos, flashcards y mini proyecto por eventos                                                                                                                                                                                              |
| `src/components/`                       | `Checklist`, `Cronometro`, `Respuesta`, `TrazaEjecucion`, `MicroQuiz`, `Calentamiento`, `MisionParalela`, `ReporteEntrega`, `SimuladorEntrevista`, `BitacoraAWS`, `Flashcards`, `PistasClawd`, `ProgresoLocal`, `GraficosProgreso`, `BannerMascotaHero`, `Mascota` y `FooterConMascota` |
| `src/scripts/logica.ts`                 | Lógica pura sin DOM (fechas, sábados, racha, ciclo de repasos, filtro del respaldo JSON) probada en `tests/`                                                                                                                                                                            |
| `src/scripts/gamificacion.ts`           | Motor de racha reversible, niveles XP, cola de repasos de sábado (`1.º → 2.º → +3`), sintetizador Web Audio y confeti pixelado                                                                                                                                                          |
| `src/scripts/puenteLocal.ts`            | Cliente navegador del puente local seguro con auto-renovación CSRF y sondeo de dictámenes                                                                                                                                                                                               |
| `scripts/puente-entrega-local.mjs`      | Integración `astro dev` que sincroniza entregas con `../roadmap-practica/entregas/` y lanza el evaluador incremental                                                                                                                                                                    |
| `scripts/evaluacion-esquema.mjs`        | Esquema y validación del dictamen del evaluador (`evaluacion.json`)                                                                                                                                                                                                                     |
| `tests/`                                | `node:test` de la lógica, las barreras del puente, el esquema del dictamen y la coherencia del registro (`npm test`)                                                                                                                                                                    |
| `public/arquitectura.html`              | Visor interactivo standalone generado desde `docs/arquitectura.archify.json`                                                                                                                                                                                                            |
| `templates/clase.mdx`                   | Plantilla base para toda clase nueva (no se publica)                                                                                                                                                                                                                                    |
| `.agents/skills/` y `.claude/commands/` | Automatizaciones `nueva-clase` y `registrar-correccion`                                                                                                                                                                                                                                 |
| `.github/workflows/`                    | `check.yml` revisa cada PR (formato, Markdown, tests, tipos y build); `deploy.yml` publica en GitHub Pages con cada merge a `main`                                                                                                                                                      |

## Cómo se arma el menú lateral

El menú se define en `astro.config.mjs`. `Inicio` y `Diagnóstico` tienen páginas fijas; cada fase y cada pista paralela se autogenera con los archivos de su carpeta ordenados por `sidebar.order` (`order: 0` para el `index.mdx` de resumen).

## Dos capas de progreso

- **Registro oficial en `src/data/clases.ts`:** vive en el repositorio y solo el entrevistador lo actualiza, mediante pull request en cada corrección oficial (estado, nota, tiempo, próximo sábado y fecha de aprobación). `inicio/progreso.mdx` lo muestra.
- **Avance interactivo del dispositivo (`localStorage` + `IndexedDB`):** guarda casillas, cronómetros, predicciones, bitácoras AWS, cola de sábados y tomas de voz, con botones para **Exportar / Importar JSON** entre PC y celular y **Reiniciar datos locales** a cero antes del inicio oficial.
