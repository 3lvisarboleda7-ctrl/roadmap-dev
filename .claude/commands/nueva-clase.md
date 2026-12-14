---
description: Escribe una clase nueva siguiendo la plantilla y abre un pull request
argument-hint: "[número] [tema] [fase]"
---

Escribe la clase $ARGUMENTS siguiendo `CLAUDE.md` y `templates/clase.mdx`.

1. Crea una rama `clase-NN-tema`.
2. Copia la plantilla a `src/content/docs/fase-N/clase-NN.mdx` y escribe la clase completa, sin soluciones de ejercicios (usa `<Calentamiento />`, `<Cronometro id="..." />` por ejercicio propio, `<TrazaEjecucion />` o `<MicroQuiz />` solo sobre ejemplos conceptuales y `<ReporteEntrega />` en Entrega).
3. Ejecuta con `node` cada fragmento de "Predice la salida" y pon la salida exacta en `<Respuesta id="..." esperado={"..."} >`.
4. Incluye la sección `## Pistas paralelas de esta semana` con `<MisionParalela />` vinculada al bloque de Entrevistas y al curso/hito de Cloud (AWS) de esa semana según `inicio/roadmap.mdx`, además de `<PistasClawd />` socráticas al final.
5. Abre cada enlace de fuentes libres antes de ponerlo; quita los que no puedas comprobar.
6. Suma la clase al índice de su fase y a `inicio/progreso.mdx` (tabla y `<ProgresoLocal>`).
7. Corre `npm run check` hasta que pase.
8. Abre un pull request con un resumen de la clase y la duración total.
