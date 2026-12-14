---
name: nueva-clase
description: Escribe una clase nueva del roadmap siguiendo CLAUDE.md y templates/clase.mdx, valida el build y prepara una rama para pull request. Úsala cuando Elvis pida crear o redactar una nueva clase o proyecto de defensa.
---

# Crear una clase nueva

Sigue siempre las reglas pedagógicas y de formato de `CLAUDE.md` y la estructura exacta de `templates/clase.mdx`.

## Pasos

1. Crea una rama `clase-NN-tema` (nunca edites ni hagas push directo a `main`).
2. Copia `templates/clase.mdx` a `src/content/docs/fase-N/clase-NN.mdx` y redacta la clase completa en español, **sin incluir soluciones de ejercicios** (solo enunciados, explicaciones, trazas conceptuales `<TrazaEjecucion />`, chequeos `<MicroQuiz />`, cronómetros `<Cronometro id="..." />` por ejercicio propio y tests únicamente del primer ejercicio propio).
3. Usa `<Calentamiento idCrono="cNN-calentamiento" sugerencia="..." />` en el calentamiento de 10 minutos para priorizar automáticamente la cola de repasos de sábado.
4. Ejecuta con `node` cada fragmento de **Predice la salida** y pasa la salida exacta tanto en el bloque interno como en `<Respuesta id="cNN-pred-bX" esperado={"..."} >`.
5. Verifica cada enlace externo de fuentes libres antes de incluirlo; descarta cualquiera que no responda o no sea el ejercicio exacto.
6. **Integra siempre las pistas paralelas dentro de la clase:** incluye la sección `## Pistas paralelas de esta semana` con `<MisionParalela />` conectada al hito de **Entrevistas** y al curso/hito de **Cloud (AWS)** que corresponde según `src/content/docs/inicio/roadmap.mdx` (por ejemplo, en Clase 02 toca Curso 2 `aws-2-ec2` y cierre/simulacro de Proyecto 01).
7. Calcula una duración realista (suma de cronómetros de la clase más lectura, tests y pistas paralelas; sugiere dividir en sesiones si supera las 3 horas).
8. Incluye `<ReporteEntrega />` en `## Entrega` y `<PistasClawd ejercicios={[...]} />` al final con `pista1` (orientación conceptual) y `pista2` (estructura o caso borde) para cada ejercicio propio, **sin escribir jamás código de la solución**.
9. Registra la nueva clase en el `index.mdx` de su fase y en `src/content/docs/inicio/progreso.mdx` (tanto en la tabla Markdown como en `<ProgresoLocal>`, indicando `fase`, `total` exacto de ítems de `<Checklist>` y `estadoRepo: "Pendiente"`).
10. Ejecuta `npm run format`, `npm run lint:md` y el build completo de Astro y corrige cualquier fallo.
11. Sube la rama y abre un pull request con el resumen de la clase y su duración total para que Elvis lo revise y apruebe.
