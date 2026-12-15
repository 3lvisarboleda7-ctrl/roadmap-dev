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
        C1 --> D1[Escribe evaluacion.json y muestra el Dictamen dentro de tu página]
    end
    subgraph Oficial["Cierre oficial de clase o proyecto"]
        D1 --> E1[Skill registrar-correccion abre PR con nota 0-2 en Corrección y Progreso]
        E1 --> F1[Ejercicios con 0 o 1 entran al ciclo 1.º → 2.º → +3 sábados]
    end
```

- **En tu PC (`http://localhost:4321/roadmap-dev/`):** el servidor de desarrollo detecta `../roadmap-practica`, oculta cualquier botón de copiar/pegar, guarda automáticamente tus audios `.webm`, transcripciones `es-PE` y tiempos en `roadmap-practica/entregas/<id>/`, y dispara en segundo plano la evaluación incremental (~10–15 s) que aparece en vivo dentro de `<SimuladorEntrevista />` y `<ReporteEntrega />`.
- **En el celular / otra red (`github.io`):** funciona como PWA estática 100% aislada de tu PC (trazas de memoria, comparador de predicciones, cronómetros, bitácora AWS y respaldo JSON).

## Seguridad de la conexión entre la página y el editor

1. **Aislamiento total en producción (`github.io`):** el puente [scripts/puente-entrega-local.mjs](../scripts/puente-entrega-local.mjs) solo se registra en el hook `astro:server:setup` durante `astro dev`. El build publicado en GitHub Pages es 100% estático y no expone ningún endpoint ni clave.
2. **Cinco barreras en `localhost:4321`:**
   - **Socket loopback exclusivo:** rechaza cualquier IP distinta de `127.0.0.1` o `::1` (nadie en la misma red Wi-Fi puede conectarse).
   - **Protección anti-DNS Rebinding:** valida que la cabecera `Host` sea estrictamente `localhost:4321` o `127.0.0.1:4321`.
   - **Aislamiento Same-Origin:** exige `Sec-Fetch-Site: same-origin`, `Origin` local y `Content-Type: application/json`, sin emitir `Access-Control-Allow-Origin`.
   - **Token CSRF efímero de 256 bits:** generado con `crypto.randomBytes(32)` solo en RAM (jamás guardado en `localStorage` ni en disco), verificado con `crypto.timingSafeEqual` y renovado transparentemente si el servidor local se reinicia.
   - **Sandbox de rutas y archivos inertes:** valida `claseId` con `/^[a-z0-9-]{2,40}$/` y `path.resolve` para escribir únicamente `.md`, `.json` y `.webm` dentro de `../roadmap-practica/entregas/`, y los tokens internos de Antigravity (`ConversationService`) nunca salen del proceso Node.
3. **Blindaje contra XSS y fugas al repo público:** todo el DOM dinámico usa `.textContent`, la importación de respaldos JSON aplica lista blanca de claves + límite de `512 KB` + `sanitizarRutaInterna()` (bloqueando esquemas `javascript:`), y `.gitignore` bloquea `*.webm`, `progreso-roadmap-*.json` y `roadmap-practica/`.

## Carpetas y archivos clave

| Ruta                                    | Qué contiene                                                                                                                                                                                                                                                                            |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/content/docs/index.mdx`            | Inicio: cómo funciona, plantilla de clase y reglas del entrenamiento                                                                                                                                                                                                                    |
| `src/content/docs/inicio/`              | `roadmap.mdx` (plan unificado con pistas paralelas), `recursos.mdx` y `progreso.mdx`                                                                                                                                                                                                    |
| `src/content/docs/diagnostico/`         | `clase-00.mdx` · Diagnóstico en frío                                                                                                                                                                                                                                                    |
| `src/content/docs/fase-1/` … `fase-6/`  | `index.mdx` (resumen + pistas paralelas de la fase) y `clase-NN.mdx`                                                                                                                                                                                                                    |
| `src/content/docs/entrevistas/`         | Defensa de proyectos reales (`proyecto-01.mdx`, `proyecto-02.mdx`) con simulador de voz                                                                                                                                                                                                 |
| `src/content/docs/aws/`                 | Bitácora interactiva de 5 líneas para los 7 cursos, flashcards y mini proyecto por eventos                                                                                                                                                                                              |
| `src/components/`                       | `Checklist`, `Cronometro`, `Respuesta`, `TrazaEjecucion`, `MicroQuiz`, `Calentamiento`, `MisionParalela`, `ReporteEntrega`, `SimuladorEntrevista`, `BitacoraAWS`, `Flashcards`, `PistasClawd`, `ProgresoLocal`, `GraficosProgreso`, `BannerMascotaHero`, `Mascota` y `FooterConMascota` |
| `src/scripts/gamificacion.ts`           | Motor de racha reversible, niveles XP, cola de repasos de sábado (`1.º → 2.º → +3`), sintetizador Web Audio y confeti pixelado                                                                                                                                                          |
| `src/scripts/puenteLocal.ts`            | Cliente navegador del puente local seguro con auto-renovación CSRF y sondeo de dictámenes                                                                                                                                                                                               |
| `scripts/puente-entrega-local.mjs`      | Integración `astro dev` que sincroniza entregas con `../roadmap-practica/entregas/` y lanza el evaluador incremental                                                                                                                                                                    |
| `public/arquitectura.html`              | Visor interactivo standalone generado desde `docs/arquitectura.archify.json`                                                                                                                                                                                                            |
| `templates/clase.mdx`                   | Plantilla base para toda clase nueva (no se publica)                                                                                                                                                                                                                                    |
| `.agents/skills/` y `.claude/commands/` | Automatizaciones `nueva-clase` y `registrar-correccion`                                                                                                                                                                                                                                 |
| `.github/workflows/`                    | `check.yml` revisa cada PR; `deploy.yml` publica en GitHub Pages con cada merge a `main`                                                                                                                                                                                                |

## Cómo se arma el menú lateral

El menú se define en `astro.config.mjs`. `Inicio` y `Diagnóstico` tienen páginas fijas; cada fase y cada pista paralela se autogenera con los archivos de su carpeta ordenados por `sidebar.order` (`order: 0` para el `index.mdx` de resumen).

## Dos capas de progreso

- **Registro oficial en `inicio/progreso.mdx`:** vive en el repositorio y se actualiza mediante pull request en cada corrección oficial con nota, tiempo empleado y próximo sábado de repaso.
- **Avance interactivo del dispositivo (`localStorage` + `IndexedDB`):** guarda casillas, cronómetros, predicciones, bitácoras AWS, cola de sábados y tomas de voz, con botones para **Exportar / Importar JSON** entre PC y celular y **Reiniciar datos locales** a cero antes del inicio oficial.
