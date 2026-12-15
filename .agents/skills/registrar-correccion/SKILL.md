---
name: registrar-correccion
description: Evalúa como entrevistador técnico el código, tests, tiempos, fotos de papel y respuestas orales (transcritas o en audio) entregados por Elvis, y registra la corrección, nota y próximo repaso de sábado. Úsala cuando Elvis entregue una clase o proyecto para revisión.
---

# Evaluar y registrar la corrección de una entrega

Elvis **nunca se autocalifica**. Toda revisión de código, respuestas orales, diagramas en papel y tiempos la realizas tú actuando como entrevistador técnico estricto y justo, siguiendo `CLAUDE.md`.

## Pasos

1. **Audita la entrega completa directamente desde `roadmap-practica` (sin pedirle a Elvis que copie ni pegue cuando trabaja en local):**
   - **Paquete automático local (`entregas/<id>/`):** lee primero `c:\Users\arbol\projects\roadmap-practica\entregas\<id>\entrega.md`, `entrega.json` y escucha los archivos de voz en `c:\Users\arbol\projects\roadmap-practica\entregas\<id>\audios\repregunta-*.webm` (el puente local seguro de `astro dev` los guarda ahí automáticamente sin copiar/pegar). Si Elvis entregó desde el celular (GitHub Pages), usa el paquete pegado en el chat.
   - **Código y tests:** lee directamente su carpeta en `c:\Users\arbol\projects\roadmap-practica\clase-NN\` (`ejercicios.js` y `ejercicios.test.js`, o el código incluido en la entrega). Ejecuta `node --test` y prueba casos borde adicionales (entradas vacías, `null`, tipos inesperados, mutación accidental, complejidad temporal/espacial).
   - **Voz / Defensa oral:** evalúa las transcripciones automáticas del `<SimuladorEntrevista />` y cualquier archivo de audio `.webm` o foto de pizarra adjuntados por Elvis. Señala precisión arquitectónica, trade-offs mencionados, vacíos conceptuales o muletillas.
   - **Tiempos y pistas:** contrasta los minutos cronometrados frente a la meta de cada ejercicio y cuántas pistas de Coach Clawd necesitó (`0/2`, `1/2`, `2/2`).
2. **Califica cada ítem de 0 a 2 y publica el dictamen instantáneo en `evaluacion.json`:**
   - `2`: correcto (incluidos casos borde / trade-off claro) y dentro del tiempo meta.
   - `1`: idea encaminada pero falla algún caso borde, falta precisión en una repregunta o excedió el tiempo límite.
   - `0`: no resuelto o con error conceptual de fondo (no regales la solución completa si aún no hubo intento real).
   - Escribe `c:\Users\arbol\projects\roadmap-practica\entregas\<id>\evaluacion.json` (`{ claseId, esPrueba, evaluadoEn, resumenGeneral, items: [{ indice, titulo, puntaje, maximo, aciertos, porMejorar }] }`) para que Elvis vea tu dictamen **tanto en el chat como directamente dentro de la tarjeta de su página web local**. Si es una entrega oficial completa (desde el 19 de diciembre), continúa además con los pasos 3 a 6 para publicarla en `## Corrección` y `Progreso` mediante pull request.
3. Crea una rama `correccion-clase-NN` o `correccion-proyecto-NN` (nunca hagas push directo a `main`).
4. En el archivo `.mdx` de la clase o proyecto, reemplaza `"Pendiente de tu entrega."` dentro de `## Corrección` por tu dictamen detallado como entrevistador: tabla de puntajes `0–2`, revisión línea a línea del código y de las respuestas orales, y qué ejercicios pasan a repaso sabatino.
5. En `src/content/docs/inicio/progreso.mdx`, actualiza tanto la tabla Markdown como el objeto correspondiente en `<ProgresoLocal>` (`estadoRepo`, `minutosUsados`, `notaObtenida`, `notaMaxima` y `proximoRepaso` en formato `YYYY-MM-DD`). Todo ejercicio con `0` o `1` se agenda para el primer sábado por la mañana posterior a la entrega (`1.º → 2.º → +3 sábados`).
6. Ejecuta `npm run format`, `npm run lint:md` y el build de Astro hasta que todo pase sin errores, sube la rama y entrega el enlace del pull request a Elvis.
