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
const MAX_BODY_BYTES = 12 * 1024 * 1024; // 12 MB máx.

/**
 * Integración Astro exclusiva de desarrollo (`astro:server:setup` en `astro dev`).
 * - Optimizada para evaluación incremental de baja latencia (~10s):
 *   1) Pre-carga en Node (`1 ms`) `entrega.json` y `evaluacion.json` para ahorrar turnos del agente.
 *   2) Si se grabó una sola repregunta nueva (`indiceEvaluar`), ordena escuchar ÚNICAMENTE ese
 *      nuevo archivo `.webm` y fusionarlo con los ítems ya evaluados, sin re-escuchar audios viejos.
 *   3) Detecta la escritura de `evaluacion.json` al instante por `mtimeMs > iniciadoMs` sin esperar
 *      el cierre conversacional del hilo auxiliar, archivándolo luego en segundo plano.
 */
export function puenteEntregaLocal() {
  const tokenSesion = crypto.randomBytes(32).toString("hex");
  const bufTokenSesion = Buffer.from(tokenSesion, "utf8");

  const roadmapRoot = process.cwd();
  const practicaRoot = path.resolve(roadmapRoot, "../roadmap-practica");
  const entregasRoot = path.resolve(practicaRoot, "entregas");

  /** Seguimiento en RAM por claseId: { convId, iniciadoMs, mtimePrevio, pendienteIndice } */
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

  async function leerJsonSeguro(ruta) {
    try {
      const txt = await fs.readFile(ruta, "utf8");
      return JSON.parse(txt);
    } catch {
      return null;
    }
  }

  async function obtenerMtime(ruta) {
    try {
      const st = await fs.stat(ruta);
      return st.mtimeMs;
    } catch {
      return 0;
    }
  }

  async function construirPromptRapido(claseId, indiceEvaluar) {
    const dirEntrega = path.join(entregasRoot, claseId);
    const dirCodigo = path.join(practicaRoot, claseId);
    const rutaEval = path.join(dirEntrega, "evaluacion.json");
    const entregaObj = await leerJsonSeguro(path.join(dirEntrega, "entrega.json"));
    const evalPrevia = await leerJsonSeguro(rutaEval);

    const respuestas = Array.isArray(entregaObj?.datos?.respuestas)
      ? entregaObj.datos.respuestas
      : [];

    // Modo ultrarrápido incremental: solo escuchar el audio recién grabado
    if (typeof indiceEvaluar === "number" && indiceEvaluar >= 0) {
      const respTarget = respuestas.find((r) => r.indice === indiceEvaluar);
      if (respTarget) {
        const num = indiceEvaluar + 1;
        const rutaAudioUnico = path.join(dirEntrega, "audios", `repregunta-${num}.webm`);
        const itemsPreviosSinEste = Array.isArray(evalPrevia?.items)
          ? evalPrevia.items.filter((it) => it.indice !== indiceEvaluar)
          : [];

        return [
          `MODO RÁPIDO (2 llamadas a herramientas en total, cero exploración extra):`,
          `Evalúa como entrevistador técnico senior estricto ÚNICAMENTE la repregunta #${num} recién grabada por Elvis para "${claseId}".`,
          `- Categoría: ${respTarget.categoria}`,
          `- Pregunta: ${respTarget.enunciado}`,
          `- Transcripción preliminar del navegador: ${JSON.stringify(respTarget.transcripcion || "")}`,
          ``,
          `PASO 1 (única lectura): Llama a read_file sobre "${rutaAudioUnico}" para escuchar su voz real (verifica términos técnicos, unidades exactas, métricas, trade-offs y fluidez). NO leas ningún otro archivo.`,
          `PASO 2 (única escritura): Llama inmediatamente a write_file (Overwrite=true) sobre "${rutaEval}" conservando intactos estos ítems previos ya evaluados y agregando/ordenando por "indice" tu evaluación nueva (puntaje 0, 1 o 2 sobre maximo 2):`,
          `Ítems previos a conservar sin cambios:`,
          JSON.stringify(itemsPreviosSinEste),
          ``,
          `Formato exacto de "${rutaEval}":`,
          `{"claseId":"${claseId}","esPrueba":true,"evaluadoEn":"YYYY-MM-DD HH:mm","resumenGeneral":"1-2 frases directas sobre el conjunto de ítems","items":[{"indice":${indiceEvaluar},"titulo":"${respTarget.categoria} (repregunta-${num}.webm · M:SS)","puntaje":1,"maximo":2,"aciertos":"...","porMejorar":"..."}]}`,
          `PROHIBIDO editar "${roadmapRoot}" o correr git. Tras write_file responde únicamente "OK".`,
        ].join("\n");
      }
    }

    // Modo completo (para código con node --test o reevaluación total)
    return [
      `MODO DIRECTO (mínimos pasos, sin exploración innecesaria):`,
      `Evalúa como entrevistador técnico senior estricto la entrega "${claseId}" de Elvis.`,
      `Datos ya cargados de entrega.json:`,
      JSON.stringify(entregaObj ?? {}),
      `Evaluación previa (si existe):`,
      JSON.stringify(evalPrevia ?? null),
      `1. Si hay audios nuevos en "${path.join(dirEntrega, "audios")}" que no estén en la evaluación previa, escúchalos con read_file.`,
      `2. Si existe código en "${dirCodigo}" (ejercicios.js / ejercicios.test.js), léelo y ejecuta "node --test" en "${dirCodigo}". Jamás regales código de solución de ejercicios no intentados.`,
      `3. Escribe "${rutaEval}" (Overwrite=true) con {"claseId":"${claseId}","esPrueba":true,"evaluadoEn":"YYYY-MM-DD HH:mm","resumenGeneral":"...","items":[{"indice":0,"titulo":"...","puntaje":0,"maximo":2,"aciertos":"...","porMejorar":"..."}]}.`,
      `PROHIBIDO editar "${roadmapRoot}" o correr git. Tras write_file responde únicamente "OK".`,
    ].join("\n");
  }

  function archivarEnSegundoPlano(convId) {
    setTimeout(async () => {
      for (let i = 0; i < 12; i++) {
        const conv = await llamarConversationService("GetConversation", {
          conversationId: convId,
        }).catch(() => null);
        if (!conv || conv?.state?.runState !== "RUN_STATE_RUNNING") {
          await llamarConversationService("UpdateConversation", {
            conversationId: convId,
            annotations: { archived: true },
          }).catch(() => {});
          return;
        }
        await new Promise((r) => setTimeout(r, 2500));
      }
    }, 1500);
  }

  async function lanzarEvaluacionAutomatica(claseId, indiceEvaluar = null) {
    if (!tieneMotorAntigravity() || !CLASE_ID_REGEX.test(claseId)) {
      return { lanzado: false };
    }

    const actual = evaluacionesActivas.get(claseId);
    if (actual) {
      const estado = await verificarEstadoEvaluacion(claseId);
      if (estado.evaluando) {
        actual.reevaluarAlTerminar = true;
        actual.pendienteIndice = indiceEvaluar;
        return { lanzado: true, enCola: true };
      }
    }

    const rutaEval = path.join(entregasRoot, claseId, "evaluacion.json");
    const mtimePrevio = await obtenerMtime(rutaEval);
    const promptTexto = await construirPromptRapido(claseId, indiceEvaluar);

    const reqBody = {
      title: `Evaluador rápido · ${claseId}`,
      model: "flash",
      tags: ["evaluador-roadmap", claseId],
      prompt: [{ text: promptTexto }],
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
        mtimePrevio,
        reevaluarAlTerminar: false,
        pendienteIndice: null,
      });
      return { lanzado: true, enCola: false };
    } catch {
      return { lanzado: false };
    }
  }

  async function verificarEstadoEvaluacion(claseId) {
    const reg = evaluacionesActivas.get(claseId);
    if (!reg) return { evaluando: false };

    const rutaEval = path.join(entregasRoot, claseId, "evaluacion.json");
    const mtimeActual = await obtenerMtime(rutaEval);

    // Detección instantánea: apenas evaluacion.json se escribe en disco, liberamos la espera del navegador sin aguardar el cierre del turno LLM
    if (mtimeActual > reg.mtimePrevio && mtimeActual >= reg.iniciadoMs - 500) {
      evaluacionesActivas.delete(claseId);
      archivarEnSegundoPlano(reg.convId);
      if (reg.reevaluarAlTerminar) {
        void lanzarEvaluacionAutomatica(claseId, reg.pendienteIndice);
        return { evaluando: true };
      }
      return { evaluando: false };
    }

    try {
      const conv = await llamarConversationService("GetConversation", {
        conversationId: reg.convId,
      });
      const runState = conv?.state?.runState ?? "";
      if (runState === "RUN_STATE_RUNNING") {
        return { evaluando: true };
      }

      evaluacionesActivas.delete(claseId);
      void llamarConversationService("UpdateConversation", {
        conversationId: reg.convId,
        annotations: { archived: true },
      }).catch(() => {});

      if (reg.reevaluarAlTerminar) {
        void lanzarEvaluacionAutomatica(claseId, reg.pendienteIndice);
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
    if (!LOOPBACK_IPS.has(remoteIp)) return "Socket no loopback bloqueado";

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
      if (!ORIGINS_PERMITIDOS.has(origin)) return "Origin no autorizado";

      const ct = String(req.headers["content-type"] ?? "").toLowerCase();
      if (!ct.startsWith("application/json")) return "Content-Type inválido";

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
          const idx =
            typeof body.indiceEvaluar === "number" && Number.isInteger(body.indiceEvaluar)
              ? body.indiceEvaluar
              : null;
          const ev = await lanzarEvaluacionAutomatica(claseId, idx);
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
