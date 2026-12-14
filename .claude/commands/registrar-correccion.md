---
description: Evalúa como entrevistador el código, voz y papel entregados por Elvis y registra la corrección en un PR
argument-hint: "[clase-NN o proyecto-NN]"
---

Evalúa la entrega de $ARGUMENTS como entrevistador técnico estricto (Elvis no se autocalifica) y registra la corrección siguiendo `CLAUDE.md`:

1. Revisa su código (del paquete de entrega o en `../roadmap-practica`), corre `node --test` más casos borde propios, y evalúa sus transcripciones/audios de voz, tiempos y fotos de papel asignando `0`, `1` o `2` a cada ítem.
2. Crea una rama `correccion-$ARGUMENTS`.
3. Escribe la retroalimentación completa en `## Corrección` del `.mdx` correspondiente.
4. Actualiza `estadoRepo`, `minutosUsados`, `notaObtenida`, `notaMaxima` y `proximoRepaso` (primer sábado tras cualquier `0` o `1`) en `src/content/docs/inicio/progreso.mdx`.
5. Corre `npm run check` y abre el pull request para revisión de Elvis.
