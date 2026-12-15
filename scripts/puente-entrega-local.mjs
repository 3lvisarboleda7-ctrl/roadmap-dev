import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const LOOPBACK_IPS = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const HOSTS_PERMITIDOS = new Set(["localhost:4321", "127.0.0.1:4321", "[::1]:4321"]);
const ORIGINS_PERMITIDOS = new Set([
  "http://localhost:4321",
  "http://127.0.0.1:4321",
  "http://[::1]:4321",
]);
const CLASE_ID_REGEX = /^[a-z0-9-]{2,40}$/;
const MAX_BODY_BYTES = 12 * 1024 * 1024; // 12 MB máx. (texto + audios cortos .webm)

/**
 * Integración Astro exclusiva de desarrollo (`astro:server:setup` en `astro dev`).
 * - NO se incluye jamás en el build estático (`dist/` / GitHub Pages).
 * - Se monta al inicio de la pila de middlewares para responder antes del validador
 *   de `trailingSlash: "always"` de Astro y del recorte de `base` de Vite.
 * - Conecta la pestaña local del navegador con `../roadmap-practica/entregas/<claseId>/`
 *   para que Elvis nunca tenga que copiar ni pegar transcripciones, tiempos ni audios.
 */
export function puenteEntregaLocal() {
  const tokenSesion = crypto.randomBytes(32).toString("hex");
  const bufTokenSesion = Buffer.from(tokenSesion, "utf8");

  const practicaRoot = path.resolve(process.cwd(), "../roadmap-practica");
  const entregasRoot = path.resolve(practicaRoot, "entregas");

  function responderJson(res, status, data) {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.end(JSON.stringify(data));
  }

  function verificarPeticionLoopback(req, exigirPostHeaders = false) {
    const remoteIp = req.socket?.remoteAddress ?? "";
    if (!LOOPBACK_IPS.has(remoteIp)) {
      return "Socket no loopback bloqueado";
    }

    const host = String(req.headers.host ?? "").toLowerCase();
    if (!HOSTS_PERMITIDOS.has(host)) {
      return "Host no autorizado (protección anti-DNS rebinding)";
    }

    const fetchSite = String(req.headers["sec-fetch-site"] ?? "");
    if (fetchSite && fetchSite !== "same-origin") {
      return "Petición cross-site bloqueada";
    }

    if (exigirPostHeaders) {
      const origin = String(req.headers.origin ?? "").toLowerCase();
      if (!ORIGINS_PERMITIDOS.has(origin)) {
        return "Origin no autorizado";
      }

      const ct = String(req.headers["content-type"] ?? "").toLowerCase();
      if (!ct.startsWith("application/json")) {
        return "Content-Type inválido";
      }

      const recibido = String(req.headers["x-roadmap-bridge-token"] ?? "");
      const bufRecibido = Buffer.from(recibido, "utf8");
      if (
        bufRecibido.length !== bufTokenSesion.length ||
        !crypto.timingSafeEqual(bufRecibido, bufTokenSesion)
      ) {
        return "Token CSRF inválido o expirado";
      }
    }

    return null;
  }

  async function listarArchivosCodigoClase(claseId) {
    if (!claseId || !CLASE_ID_REGEX.test(claseId)) return [];
    const dirCodigo = path.resolve(practicaRoot, claseId);
    if (!dirCodigo.startsWith(practicaRoot + path.sep)) return [];
    try {
      const entradas = await fs.readdir(dirCodigo, { withFileTypes: true });
      return entradas
        .filter((e) => e.isFile() && /\.(js|mjs|cjs|ts|tsx|sql|py)$/i.test(e.name))
        .map((e) => `${claseId}/${e.name}`);
    } catch {
      return [];
    }
  }

  function leerBodyLimites(req) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let total = 0;
      req.on("data", (chunk) => {
        total += chunk.length;
        if (total > MAX_BODY_BYTES) {
          reject(new Error("Payload excede el límite de 12 MB"));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      req.on("error", reject);
    });
  }

  async function manejadorPuente(req, res, next) {
    const rawUrl = req.url ?? "";
    const urlObj = new URL(rawUrl, "http://localhost:4321");
    // Normalizar tanto `/roadmap-dev/__puente-local/estado/` como `/__puente-local/estado`
    const rutaNorm = urlObj.pathname.replace(/^\/roadmap-dev(?=\/)/, "").replace(/\/+$/, "");

    if (!rutaNorm.startsWith("/__puente-local/")) {
      next();
      return;
    }

    if (req.method === "GET" && rutaNorm === "/__puente-local/estado") {
      const fallo = verificarPeticionLoopback(req, false);
      if (fallo) {
        responderJson(res, 403, { ok: false, error: fallo });
        return;
      }

      let existePractica = false;
      try {
        const st = await fs.stat(practicaRoot);
        existePractica = st.isDirectory();
      } catch {
        existePractica = false;
      }

      if (!existePractica) {
        responderJson(res, 200, { conectado: false });
        return;
      }

      const claseId = urlObj.searchParams.get("claseId") ?? "";
      const archivosCodigo = await listarArchivosCodigoClase(claseId);

      responderJson(res, 200, {
        conectado: true,
        token: tokenSesion,
        destinoBase: "roadmap-practica/entregas",
        archivosCodigo,
      });
      return;
    }

    if (req.method === "GET" && rutaNorm === "/__puente-local/evaluacion") {
      const fallo = verificarPeticionLoopback(req, false);
      if (fallo) {
        responderJson(res, 403, { ok: false, error: fallo });
        return;
      }

      const claseId = urlObj.searchParams.get("claseId") ?? "";
      if (!CLASE_ID_REGEX.test(claseId)) {
        responderJson(res, 200, { disponible: false });
        return;
      }

      const archivoEval = path.resolve(entregasRoot, claseId, "evaluacion.json");
      if (!archivoEval.startsWith(entregasRoot + path.sep)) {
        responderJson(res, 403, { disponible: false });
        return;
      }

      try {
        const raw = await fs.readFile(archivoEval, "utf8");
        const evaluacion = JSON.parse(raw);
        responderJson(res, 200, { disponible: true, evaluacion });
      } catch {
        responderJson(res, 200, { disponible: false });
      }
      return;
    }

    if (req.method === "POST" && rutaNorm === "/__puente-local/guardar") {
      const fallo = verificarPeticionLoopback(req, true);
      if (fallo) {
        responderJson(res, 403, { ok: false, error: fallo });
        return;
      }

      try {
        const rawBody = await leerBodyLimites(req);
        const body = JSON.parse(rawBody);
        const claseId = String(body?.claseId ?? "");
        if (!CLASE_ID_REGEX.test(claseId)) {
          responderJson(res, 400, { ok: false, error: "Identificador de clase inválido" });
          return;
        }

        const dirDestino = path.resolve(entregasRoot, claseId);
        if (!dirDestino.startsWith(entregasRoot + path.sep)) {
          responderJson(res, 403, { ok: false, error: "Ruta fuera del sandbox bloqueada" });
          return;
        }

        await fs.mkdir(dirDestino, { recursive: true });
        const guardados = [];

        if (typeof body.markdown === "string" && body.markdown.trim().length > 0) {
          await fs.writeFile(
            path.join(dirDestino, "entrega.md"),
            body.markdown.slice(0, 300_000),
            "utf8",
          );
          guardados.push(`entregas/${claseId}/entrega.md`);
        }

        if (body.datos && typeof body.datos === "object") {
          const metaSegura = {
            claseId,
            actualizadoEn: new Date().toISOString(),
            datos: body.datos,
          };
          await fs.writeFile(
            path.join(dirDestino, "entrega.json"),
            JSON.stringify(metaSegura, null, 2),
            "utf8",
          );
          guardados.push(`entregas/${claseId}/entrega.json`);
        }

        if (Array.isArray(body.audios) && body.audios.length > 0) {
          const dirAudios = path.join(dirDestino, "audios");
          await fs.mkdir(dirAudios, { recursive: true });

          for (const item of body.audios.slice(0, 20)) {
            const numero = Number(item?.numero);
            const base64 = String(item?.base64 ?? "");
            const mime = String(item?.mime ?? "audio/webm").toLowerCase();
            if (!Number.isInteger(numero) || numero < 1 || numero > 20 || !base64) continue;

            const ext = mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm";
            const nombreArchivo = `repregunta-${numero}.${ext}`;
            const rutaAudio = path.resolve(dirAudios, nombreArchivo);
            if (!rutaAudio.startsWith(dirAudios + path.sep)) continue;

            const buffer = Buffer.from(base64, "base64");
            if (buffer.length > 0 && buffer.length <= 6 * 1024 * 1024) {
              await fs.writeFile(rutaAudio, buffer);
              guardados.push(`entregas/${claseId}/audios/${nombreArchivo}`);
            }
          }
        }

        responderJson(res, 200, {
          ok: true,
          carpeta: `roadmap-practica/entregas/${claseId}`,
          guardados,
        });
      } catch {
        responderJson(res, 400, { ok: false, error: "No se pudo procesar la entrega local" });
      }
      return;
    }

    responderJson(res, 405, { ok: false, error: "Método no permitido" });
  }

  return {
    name: "roadmap-puente-entrega-local",
    hooks: {
      "astro:server:setup": ({ server }) => {
        // Insertar al inicio de la pila para interceptar antes de la redirección trailingSlash de Astro
        server.middlewares.stack.unshift({ route: "", handle: manejadorPuente });
      },
    },
  };
}
