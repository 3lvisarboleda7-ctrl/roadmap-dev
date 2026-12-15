---
name: nueva-clase
description: Escribe una clase nueva del roadmap siguiendo CLAUDE.md y templates/clase.mdx, valida el build y prepara una rama para pull request. Úsala cuando Elvis pida crear o redactar una nueva clase o proyecto de defensa.
---

# Crear una clase nueva

Fuente única de este flujo: Antigravity la usa como skill y Claude Code como `/nueva-clase`. Sigue siempre las reglas pedagógicas y de formato de `CLAUDE.md` y la estructura exacta de `templates/clase.mdx`.

## Pasos

1. Crea una rama `clase-NN-tema` desde `main` (nunca edites ni hagas push directo a `main`). El número `NN` es el siguiente correlativo según `src/data/clases.ts`.
2. Copia `templates/clase.mdx` a `src/content/docs/fase-N/clase-NN.mdx` y redacta la clase completa en español, **sin incluir soluciones de ejercicios** (solo enunciados, explicaciones, trazas conceptuales `<TrazaEjecucion />`, chequeos `<MicroQuiz />`, cronómetros `<Cronometro id="..." />` por ejercicio propio y tests únicamente del primer ejercicio propio).
3. Usa `<Calentamiento idCrono="cNN-calentamiento" sugerencia="..." />` en el calentamiento de 10 minutos para priorizar automáticamente la cola de repasos de sábado.
4. Ejecuta con `node` cada fragmento de **Predice la salida** y pasa la salida exacta tanto en el bloque interno como en `<Respuesta id="cNN-pred-bX" esperado={"..."} >`.
5. Verifica cada enlace externo de fuentes libres antes de incluirlo; descarta cualquiera que no responda o no sea el ejercicio exacto.
6. **Integra siempre las pistas paralelas dentro de la clase:** incluye la sección `## Pistas paralelas de esta semana` con `<MisionParalela />` conectada al hito de **Entrevistas** y al curso/hito de **Cloud (AWS)** que corresponde según `src/content/docs/inicio/roadmap.mdx`.
7. En `## Entrega`, usa los **mismos ids** en `<Cronometro id="...">` y en la lista `ejercicios` de `<ReporteEntrega />`: el entrevistador devuelve la nota de cada ejercicio con ese `ejercicioId`.
8. Calcula una duración realista (suma de cronómetros de la clase más lectura, tests y pistas paralelas; sugiere dividir en sesiones si supera las 3 horas).
9. Incluye `<PistasClawd ejercicios={[...]} />` al final con `pista1` (orientación conceptual) y `pista2` (estructura o caso borde) para cada ejercicio propio, **sin escribir jamás código de la solución**.
10. Registra la clase **solo** en `src/data/clases.ts` (`id`, `titulo`, `href`, `carpeta`, `fase`, `total` = ítems exactos del `<Checklist>`, `resumen` opcional y `estadoRepo: "Pendiente"`). El índice de la fase, el tablero de progreso, la tabla oficial y el botón de Coach Clawd se generan desde ahí.
11. Ejecuta `npm run format` y luego `npm run check` (formato, Markdown, tests, tipos y build) hasta que pase. `npm test` comprueba que `total` coincide con el `<Checklist>`.
12. Sube la rama y abre un pull request con el resumen de la clase y su duración total para que Elvis lo revise y apruebe.
