---
description: Escribe una clase nueva siguiendo la plantilla y abre un pull request
argument-hint: "[número] [tema] [fase]"
---

Escribe la clase $ARGUMENTS siguiendo `CLAUDE.md` y `templates/clase.mdx`.

1. Crea una rama `clase-NN-tema`.
2. Copia la plantilla a `src/content/docs/fase-N/clase-NN.mdx` y escribe la clase completa, sin soluciones de ejercicios.
3. Ejecuta con `node` cada fragmento de "Predice la salida" y pon la salida exacta dentro de `<Respuesta>`.
4. Abre cada enlace de fuentes libres antes de ponerlo; quita los que no puedas comprobar.
5. Suma la clase al índice de su fase y a `inicio/progreso.mdx` (tabla y `<ProgresoLocal>`).
6. Corre `npm run check` hasta que pase.
7. Abre un pull request con un resumen de la clase y la duración total.
