// @ts-check
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import mermaid from "astro-mermaid";
import starlightLinksValidator from "starlight-links-validator";
import { AstroPWAIntegration } from "@vite-pwa/astro";
import tailwindcss from "@tailwindcss/vite";
import { puenteEntregaLocal } from "./scripts/puente-entrega-local.mjs";

// Usuario de GitHub configurado para GitHub Pages y enlaces de edición.
const GITHUB_USER = "3lvisarboleda7-ctrl";
// Nombre del repositorio. Si lo cambias, cambia también los enlaces internos (empiezan con /roadmap-dev/).
const REPO = "roadmap-dev";
const BASE = `/${REPO}/`;

export default defineConfig({
  site: `https://${GITHUB_USER}.github.io`,
  base: `/${REPO}`,
  trailingSlash: "always",
  // Blindaje en desarrollo local: escuchar solo en loopback (localhost / 127.0.0.1 / ::1), nunca exponer el puerto 4321 a otras máquinas de la red Wi-Fi.
  server: {
    host: "localhost",
    port: 4321,
  },
  integrations: [
    puenteEntregaLocal(),
    // astro-mermaid va antes de Starlight para que los bloques ```mermaid se dibujen como diagramas.
    mermaid({
      theme: "default",
      autoTheme: true,
      enableLog: false,
    }),
    starlight({
      title: "Roadmap fullstack",
      description: "Cuaderno de entrenamiento fullstack sin IA: clases, ejercicios y progreso.",
      defaultLocale: "root",
      locales: {
        root: { label: "Español", lang: "es" },
      },
      logo: { src: "./src/assets/logo.svg", replacesTitle: false },
      favicon: "/favicon.svg",
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: `https://github.com/${GITHUB_USER}/${REPO}`,
        },
      ],
      editLink: {
        baseUrl: `https://github.com/${GITHUB_USER}/${REPO}/edit/main/`,
      },
      lastUpdated: true,
      components: {
        Footer: "./src/components/FooterConMascota.astro",
      },
      customCss: ["./src/styles/global.css"],
      head: [
        { tag: "link", attrs: { rel: "preconnect", href: "https://fonts.googleapis.com" } },
        {
          tag: "link",
          attrs: { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" },
        },
        {
          tag: "link",
          attrs: {
            rel: "stylesheet",
            href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap",
          },
        },
        { tag: "link", attrs: { rel: "manifest", href: `${BASE}manifest.webmanifest` } },
        { tag: "meta", attrs: { name: "theme-color", content: "#4f46e5" } },
        { tag: "meta", attrs: { name: "referrer", content: "strict-origin-when-cross-origin" } },
        { tag: "link", attrs: { rel: "apple-touch-icon", href: `${BASE}icons/icon-192.png` } },
        {
          tag: "script",
          content: `if ("serviceWorker" in navigator) { if (location.hostname === "localhost" || location.hostname === "127.0.0.1") { navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())); } else { window.addEventListener("load", () => navigator.serviceWorker.register("${BASE}sw.js", { scope: "${BASE}" })); } }`,
        },
      ],
      plugins: [starlightLinksValidator()],
      sidebar: [
        {
          label: "Inicio",
          items: [
            { label: "Cómo funciona", link: "/" },
            "inicio/roadmap",
            "inicio/recursos",
            "inicio/progreso",
          ],
        },
        { label: "Diagnóstico", items: ["diagnostico/clase-00"] },
        {
          label: "Fase 1 · Lógica y JavaScript puro",
          items: [{ autogenerate: { directory: "fase-1" } }],
        },
        {
          label: "Fase 2 · Estructuras de datos y algoritmos",
          collapsed: true,
          items: [{ autogenerate: { directory: "fase-2" } }],
        },
        {
          label: "Fase 3 · Fundamentos web",
          collapsed: true,
          items: [{ autogenerate: { directory: "fase-3" } }],
        },
        {
          label: "Fase 4 · Backend y bases de datos",
          collapsed: true,
          items: [{ autogenerate: { directory: "fase-4" } }],
        },
        {
          label: "Fase 5 · React sin plantillas",
          collapsed: true,
          items: [{ autogenerate: { directory: "fase-5" } }],
        },
        {
          label: "Fase 6 · Integración profesional",
          collapsed: true,
          items: [{ autogenerate: { directory: "fase-6" } }],
        },
        {
          label: "Paralelo · Entrevistas",
          items: [{ autogenerate: { directory: "entrevistas" } }],
        },
        { label: "Paralelo · Cloud (AWS)", items: [{ autogenerate: { directory: "aws" } }] },
      ],
    }),
    // Instalable en el celular y legible sin internet.
    AstroPWAIntegration({
      registerType: "autoUpdate",
      injectRegister: false, // el registro va en `head`, arriba, con la ruta base correcta
      base: BASE,
      scope: BASE,
      manifest: {
        name: "Roadmap fullstack",
        short_name: "Roadmap",
        description: "Cuaderno de entrenamiento fullstack sin IA.",
        lang: "es",
        start_url: BASE,
        scope: BASE,
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#4f46e5",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      // Guarda todas las páginas, estilos y scripts para leer sin internet (Mermaid pesa unos 2 MB).
      maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      generateSW: {
        // @vite-pwa/astro ya incluye manifest.webmanifest y manifest.icons automáticamente
        globPatterns: ["**/*.{html,js,css,svg,png,webp,ico,txt,woff2,json}"],
        globIgnores: ["icons/icon-*.png"],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "google-fonts-stylesheets" },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-webfonts",
              expiration: { maxEntries: 16, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
