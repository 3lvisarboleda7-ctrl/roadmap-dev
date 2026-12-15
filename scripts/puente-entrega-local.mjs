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
 * - Conecta la pestaña local del navegador con `../roadmap-practica/entregas/<claseId>/`
 *   y dispara automáticamente un agente evaluador en segundo plano mediante el servicio local
 *   oficial `ConversationService` de Antigravity cuando Elvis graba un audio o envía su código,
 *   archivando el hilo auxiliar al terminar para no ensuciar su barra lateral.
 */
export function puenteEntregaLocal() {
  const tokenSesion = crypto.randomBytes(32).toString("hex");
  const bufTokenSesion = Buffer.from(tokenSesion, "utf8");

  const roadmapRoot = process.cwd();
  const practicaRoot = path.resolve(roadmapRoot, "../roadmap-practica");
  const entregasRoot = path.resolve(practicaRoot, "entregas");

  /** Seguimiento en RAM de evaluaciones activas por claseId: { convId, reevaluarAlTerminar } */
  const evaluacionesActivas = new Map();

  function tieneMotorAntigravity() {
    return Boolean(process.env.ANTIGRAVITY_LS_ADDRESS && process.env.ANTIGRAVITY_CSRF_TOKEN);
  }

  async function llamarConversationService(metodo, payload) {
    const addr = process.env.ANTIGRAVITY_LS_ADDRESS;
    const csrf = process.env.ANTIGRAVITY_CSRF_TOKEN;
    if (!addr || !csrf) return null;

    const resp = await fetch(`http://${addr}/product.v1.ConversationService/${metodo}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Connect-Protocol-Version": "1",
        "x-antigravity-csrf-token": csrf,
      },
      body: JSON.stringify(payload),
    });
    if (!resp.ok) return null;
    return resp.json();
  }

  function construirPromptEvaluador(claseId) {
    const dirEntrega = path.join(entregasRoot, claseId);
    const dirCodigo = path.join(practicaRoot, claseId);
    const rutaEval = path.join(dirEntrega, "evaluacion.json");

    return [
      `Actúa como entrevistador técnico senior estricto evaluando la entrega local de Elvis para "${claseId}".`,
      `Reglas estrictas:`,
      `1. Lee "${path.join(dirEntrega, "entrega.json")}" y "${path.join(dirEntrega, "entrega.md")}".`,
      `2. Si existen archivos de audio en "${path.join(dirEntrega, "audios")}" (por ejemplo repregunta-1.webm, repregunta-2.webm, etc.), ESCÚCHALOS TODOS con read_file para evaluar lo que Elvis dijo realmente con su voz (no confíes ciegamente en errores del dictado automático; detecta titubeos, unidades equivocadas como bits vs dimensiones o caracteres vs tokens, y trade-offs omitidos).`,
      `3. Si existe código en "${dirCodigo}" (por ejemplo ejercicios.js y ejercicios.test.js), léelo y ejecuta "node --test" en esa carpeta, probando mentalmente casos borde adicionales. NUNCA escribas código de solución completo para ejercicios que Elvis aún no haya intentado.`,
      `4. Si ya existe "${rutaEval}", léelo para conservar/actualizar los ítems previos y agregar cualquier nueva repregunta o ejercicio recién grabado.`,
      `5. Escribe ÚNICAMENTE el archivo JSON válido en "${rutaEval}" (con Overwrite=true) usando exactamente esta estructura:`,
      `{`,
      `  "claseId": "${claseId}",`,
      `  "esPrueba": true,`,
      `  "evaluadoEn": "YYYY-MM-DD HH:mm (audios/código revisados)",`,
      `  "resumenGeneral": "Síntesis directa de 1-2 frases como entrevistador.",`,
      `  "items": [`,
      `    {`,
      `      "indice": 0,`,
      `      "titulo": "Nombre de la repregunta o ejercicio (con duración si es audio)",`,
      `      "puntaje": 0,`,
      `      "maximo": 2,`,
      `      "aciertos": "Qué respondió o programó bien y con qué claridad.",`,
      `      "porMejorar": "Qué faltó, qué unidad o caso borde falló y cómo subir a 2/2 (sin regalar código de solución)."`,
      `    }`,
      `  ]`,
      `}`,
      `6. PROHIBIDO editar archivos dentro de "${roadmapRoot}" ni ejecutar comandos git. Termina inmediatamente después de guardar "${rutaEval}".`,
    ].join("\n");
  }

  async function lanzarEvaluacionAutomatica(claseId) {
    if (!tieneMotorAntigravity() || !CLASE_ID_REGEX.test(claseId)) {
      return { lanzado: false, motivo: "sin-motor" };
    }

    const actual = evaluacionesActivas.get(claseId);
    if (actual) {
      const estado = await verificarEstadoEvaluacion(claseId);
      if (estado.evaluando) {
        actual.reevaluarAlTerminar = true;
        return { lanzado: true, enCola: true };
      }
    }

    const reqBody = {
      title: `Evaluador · ${claseId}`,
      model: "flash",
      tags: ["evaluador-roadmap", claseId],
      prompt: [{ text: construirPromptEvaluador(claseId) }],
    };
    if (process.env.ANTIGRAVITY_PROJECT_ID) {
      reqBody.projectId = process.env.ANTIGRAVITY_PROJECT_ID;
    }

    try {
      const creado = await llamarConversationService("CreateConversation", reqBody);
      const convId = creado?.conversation?.id;
      if (!convId) return { lanzado: false };
      evaluacionesActivas.set(claseId, {
        convId,
        iniciadoMs: Date.now(),
        reevaluarAlTerminar: false,
      });
      return { lanzado: true, enCola: false };
    } catch {
      return { lanzado: false };
    }
  }

  async function verificarEstadoEvaluacion(claseId) {
    const reg = evaluacionesActivas.get(claseId);
    if (!reg) return { evaluando: false };

    try {
      const conv = await llamarConversationService("GetConversation", {
        conversationId: reg.convId,
      });
      const runState = conv?.state?.runState ?? "";
      if (runState === "RUN_STATE_RUNNING") {
        return { evaluando: true };
      }

      // Terminó: archivar conversación auxiliar para mantener limpia la barra lateral de Elvis
      evaluacionesActivas.delete(claseId);
      void llamarConversationService("UpdateConversation", {
        conversationId: reg.convId,
        annotations: { archived: true },
      }).catch(() => {});

      if (reg.reevaluarAlTerminar) {
        void lanzarEvaluacionAutomatica(claseId);
        return { evaluando: true };
      }
      return { evaluando: false };
    } catch {
      evaluacionesActivas.delete(claseId);
      return { evaluando: false };
    }
  }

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
        autoEvaluador: tieneMotorAntigravity(),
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
        responderJson(res, 200, { disponible: false, evaluando: false });
        return;
      }

      const { evaluando } = await verificarEstadoEvaluacion(claseId);
      const archivoEval = path.resolve(entregasRoot, claseId, "evaluacion.json");
      if (!archivoEval.startsWith(entregasRoot + path.sep)) {
        responderJson(res, 403, { disponible: false, evaluando: false });
        return;
      }

      try {
        const raw = await fs.readFile(archivoEval, "utf8");
        const evaluacion = JSON.parse(raw);
        responderJson(res, 200, { disponible: true, evaluando, evaluacion });
      } catch {
        responderJson(res, 200, { disponible: false, evaluando });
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

        let evaluando = false;
        if (body.evaluarAhora === true) {
          const ev = await lanzarEvaluacionAutomatica(claseId);
          evaluando = Boolean(ev.lanzado);
        }

        responderJson(res, 200, {
          ok: true,
          evaluando,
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
        server.middlewares.stack.unshift({ route: "", handle: manejadorPuente });
      },
    },
  };
}
