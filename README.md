# Roadmap fullstack

Cuaderno de entrenamiento fullstack sin IA, publicado como sitio web. Las clases viven en este repositorio como archivos MDX, se actualizan mediante pull requests, y GitHub Pages publica el sitio con cada merge a `main`.

- **Sitio:** `https://3lvisarboleda7-ctrl.github.io/roadmap-dev/`
- **Repositorio del curso (privado):** `https://github.com/3lvisarboleda7-ctrl/roadmap-dev`
- **Repositorio de práctica y soluciones (privado):** `https://github.com/3lvisarboleda7-ctrl/roadmap-practica`

## Qué hay aquí

- **Inicio:** cómo funciona el entrenamiento, la plantilla de cada clase y las reglas.
- **Roadmap:** siete fases en unas 29 semanas, más dos pistas en paralelo: entrevistas y AWS.
- **Clases:** Clase 00 · Diagnóstico, Clase 01 · Tipos, variables y scope, Proyecto 01 · Buscador y Proyecto 02 · ContextApp. Las fases 2 a 6 tienen su carpeta lista para las próximas clases.
- **Progreso:** la tabla de notas y repasos de los sábados, tu avance marcado en cada dispositivo y botones para exportar/importar tu progreso en JSON.

El sitio funciona en el celular, incluye cronómetro interactivo por actividad, buscador y modo oscuro, y se puede instalar como app (PWA) para leerlo sin internet.

La estructura completa y el flujo de trabajo están en [docs/estructura.md](docs/estructura.md). Las reglas para el asistente están en [CLAUDE.md](CLAUDE.md).

## Correrlo en tu PC

Necesitas Node.js 22 (recomendado: `>=22.23` para Astro 7; ver `.nvmrc`).

```bash
npm install
npm run dev
```

Abre `http://localhost:4321/roadmap-dev/`.

| Comando           | Qué hace                                               |
| ----------------- | ------------------------------------------------------ |
| `npm run dev`     | Servidor local con recarga automática                  |
| `npm run build`   | Construye el sitio en `dist/` y valida los enlaces     |
| `npm run preview` | Muestra el build tal como quedará publicado            |
| `npm run check`   | Formato, Markdown y build: lo mismo que revisa cada PR |
| `npm run format`  | Arregla el formato con Prettier                        |

## Publicarlo en GitHub Pages

1. En `astro.config.mjs`, `GITHUB_USER` ya está configurado como `3lvisarboleda7-ctrl` y `REPO` como `roadmap-dev`.
2. Sube el proyecto al repositorio `https://github.com/3lvisarboleda7-ctrl/roadmap-dev` en la rama `main`.
3. En GitHub, ve a **Settings → Pages** y en **Source** elige **GitHub Actions**.
4. Activa una regla de protección en `main` (**Settings → Rules → Rulesets**) exigiendo que pase el check `Revisar pull request` antes del merge.
5. Cada merge a `main` publica el sitio. El primero tarda un par de minutos; míralo en la pestaña **Actions**.

> **Nota sobre repositorio privado y GitHub Pages:** como `roadmap-dev` es privado, GitHub Pages requiere tener activo **GitHub Pro** (incluido gratis en el **GitHub Student Developer Pack**). Si usas GitHub Free sin Student Pack, GitHub te pedirá pasar `roadmap-dev` a público (es seguro porque tus soluciones viven aparte en `roadmap-practica`, que sí queda privado). Ten en cuenta que la URL publicada en `github.io` siempre es pública en internet; si algún día quieres acceso con login privado, puedes conectar el repo gratis a Cloudflare Pages con Cloudflare Access.

## Instalarlo en el celular

Abre el sitio en el navegador del celular y elige **Agregar a la pantalla de inicio** (o **Instalar app**). Todas las clases, estilos, diagramas e íconos quedan guardados para leerlos sin internet, y se actualizan solos cuando hay cambios.

## Trabajar con Antigravity o Claude Code

Abre el repositorio en Antigravity o Claude Code y pide, por ejemplo, "escribe la Clase 02 de closures". El agente lee `CLAUDE.md`, sigue `templates/clase.mdx` y prepara una rama para pull request. Tú revisas y haces el merge; nada se publica sin tu OK.

Flujos incluidos:

- **Claude Code:** `/nueva-clase` y `/registrar-correccion` en `.claude/commands/`.
- **Antigravity:** skills `nueva-clase` y `registrar-correccion` en `.agents/skills/`.
