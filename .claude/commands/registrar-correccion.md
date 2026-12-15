---
description: Evalúa como entrevistador el código, voz y papel entregados por Elvis y registra la corrección en un PR
argument-hint: "[clase-NN o proyecto-NN]"
---

Evalúa la entrega de $ARGUMENTS como entrevistador técnico estricto (Elvis nunca se autocalifica) y registra la corrección siguiendo `CLAUDE.md`:

1. Lee primero la entrega sincronizada en `../roadmap-practica/entregas/$ARGUMENTS/` (`entrega.json`, `entrega.md` y escucha todos los audios en `audios/repregunta-*.webm`), además del código en `../roadmap-practica/$ARGUMENTS/` (`ejercicios.js` y `ejercicios.test.js`) ejecutando `node --test` y probando casos borde propios.
2. Califica cada ejercicio o repregunta de `0` a `2` y actualiza `../roadmap-practica/entregas/$ARGUMENTS/evaluacion.json` para que el dictamen se vea también dentro de la página local.
3. Si es una entrega oficial cerrada, crea una rama `correccion-$ARGUMENTS` en `Roadmap-dev` (nunca hagas push directo a `main`).
4. Escribe la retroalimentación completa en `## Corrección` del `.mdx` correspondiente.
5. Actualiza `estadoRepo`, `minutosUsados`, `notaObtenida`, `notaMaxima` y `proximoRepaso` (primer sábado tras cualquier `0` o `1`, ciclo `1.º → 2.º → +3 sábados`) en `src/content/docs/inicio/progreso.mdx`.
6. Corre `npm run check` y abre el pull request para revisión de Elvis.
