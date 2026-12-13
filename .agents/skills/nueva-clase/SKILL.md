---
name: nueva-clase
description: Escribe una clase nueva del roadmap siguiendo CLAUDE.md y templates/clase.mdx, valida el build y prepara una rama para pull request. Úsala cuando Elvis pida crear o redactar una nueva clase o proyecto de defensa.
---

# Crear una clase nueva

Sigue siempre las reglas pedagógicas y de formato de `CLAUDE.md` y la estructura exacta de `templates/clase.mdx`.

## Pasos

1. Crea una rama `clase-NN-tema` (nunca edites ni hagas push directo a `main`).
2. Copia `templates/clase.mdx` a `src/content/docs/fase-N/clase-NN.mdx` y redacta la clase completa en español, **sin incluir soluciones de ejercicios** (solo enunciados, explicaciones, cronómetros y tests del primer ejercicio propio).
3. Ejecuta con `node` cada fragmento de **Predice la salida** y coloca la salida exacta dentro de `<Respuesta>`.
4. Verifica cada enlace externo de fuentes libres antes de incluirlo; descarta cualquiera que no responda o no sea el ejercicio exacto.
5. Calcula una duración realista (suma de cronómetros más lectura y escritura de tests; sugiere dividir en sesiones si supera las 3 horas).
6. Al final de la clase incluye `<PistasClawd ejercicios={[...]} />` con `pista1` (orientación conceptual) y `pista2` (estructura o caso borde) para cada ejercicio propio, **sin escribir jamás código de la solución**.
7. Registra la nueva clase en el `index.mdx` de su fase y en `src/content/docs/inicio/progreso.mdx` (tanto en la tabla Markdown como en `<ProgresoLocal>`, indicando `fase`, `total` de ítems de `<Checklist>` y `estadoRepo: "Pendiente"`).
8. Ejecuta `npm run check` (Prettier, `markdownlint-cli2`, validación de enlaces y `astro build`) y corrige cualquier fallo.
9. Sube la rama y abre un pull request con el resumen de la clase y su duración total para que Elvis lo revise y apruebe.
