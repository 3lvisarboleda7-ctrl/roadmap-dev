# Estructura del proyecto y flujo de trabajo

El curso es un proyecto de código. Las clases viven como archivos `.mdx` en `src/content/docs/`, se actualizan mediante pull requests, y GitHub Actions publica el sitio en GitHub Pages con cada merge a `main`.

> **Diagrama interactivo completo (Archify):** disponible en `public/arquitectura.html` (especificación fuente en `docs/arquitectura.archify.json`) y publicado en `/roadmap-dev/arquitectura.html`.

## Flujo de una clase

```mermaid
flowchart TD
    A[Pides una clase nueva o un cambio] --> B[Claude Code edita los Markdown en el repo]
    B --> C[Abre un pull request en GitHub]
    C --> D[Revisas la vista previa y apruebas]
    D --> E[Merge a main]
    E --> F[GitHub Actions construye el sitio con Starlight]
    F --> G[GitHub Pages lo publica]
    G --> H[Ves la clase actualizada en el celular o la PC]
    H --> A
```

## Flujo de una entrega

```mermaid
flowchart LR
    A[Resuelves en papel o en VS Code, sin IA] --> B[Marcas la lista de entrega en la clase]
    B --> C[Envías código, tiempos y fotos en el chat]
    C --> D[Claude corrige como entrevistador]
    D --> E[PR con la corrección y la nota en Progreso]
    E --> F[Ejercicios con 0 o 1 van al repaso del sábado]
```

## Carpetas

| Ruta                                   | Qué contiene                                                                                                                                                                                                                                                        |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/content/docs/index.mdx`           | Inicio: cómo funciona, plantilla de cada clase y reglas del entrenamiento                                                                                                                                                                                           |
| `src/content/docs/inicio/`             | Roadmap, webs y repositorios de apoyo, tabla de progreso                                                                                                                                                                                                            |
| `src/content/docs/diagnostico/`        | Clase 00 · Diagnóstico                                                                                                                                                                                                                                              |
| `src/content/docs/fase-1/` … `fase-6/` | `index.mdx` con el resumen de la fase y una `clase-NN.mdx` por clase                                                                                                                                                                                                |
| `src/content/docs/entrevistas/`        | Pista paralela de entrevistas: simulacros y proyectos de defensa (Proyectos 01 y 02)                                                                                                                                                                                |
| `src/content/docs/aws/`                | Pista paralela cloud: cursos de AWS y mini proyecto                                                                                                                                                                                                                 |
| `src/components/`                      | `Respuesta`, `Checklist`, `ProgresoLocal`, `Cronometro`, `Calentamiento`, `TrazaEjecucion`, `MicroQuiz`, `MisionParalela`, `ReporteEntrega`, `SimuladorEntrevista`, `BitacoraAWS`, `Flashcards`, `Mascota`, `BannerMascotaHero`, `GraficosProgreso` y `PistasClawd` |
| `src/scripts/gamificacion.ts`          | Motor compartido de racha reversible, cola de repasos de sábado (`1.º → 2.º → +3 sábados`), niveles XP, efectos Web Audio y confeti pixelado                                                                                                                        |
| `public/arquitectura.html`             | Visor interactivo de arquitectura generado y validado con Archify                                                                                                                                                                                                   |
| `templates/clase.mdx`                  | Plantilla para cada clase nueva (no se publica)                                                                                                                                                                                                                     |
| `docs/`                                | Documentación del proyecto (no se publica)                                                                                                                                                                                                                          |
| `public/`                              | Favicon e íconos de la app instalable                                                                                                                                                                                                                               |
| `.github/workflows/`                   | `check.yml` revisa cada PR; `deploy.yml` publica con cada merge a `main`                                                                                                                                                                                            |
| `CLAUDE.md`                            | Memoria del proyecto para Claude Code: objetivo, reglas y convenciones                                                                                                                                                                                              |

## Cómo se arma el menú lateral

El menú se define en `astro.config.mjs`. Inicio y Diagnóstico tienen páginas fijas; cada fase y cada pista paralela se llena sola con los archivos de su carpeta, ordenados por `sidebar.order` en el frontmatter. El `index.mdx` de cada carpeta usa `order: 0` para quedar primero.

## Progreso

Hay dos registros:

- **Tabla "Registro de clases"** en `inicio/progreso.mdx`: vive en el repo y Claude la actualiza con la nota, el tiempo y el próximo repaso en cada corrección.
- **"Tu avance en este dispositivo"**: lee las casillas de la lista de entrega de cada clase desde `localStorage`. Es por navegador, pero incluye botones para **exportar e importar un archivo JSON** y sincronizar el celular con la PC.
