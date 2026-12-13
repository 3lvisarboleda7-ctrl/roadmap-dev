---
name: registrar-correccion
description: Registra la corrección, nota, tiempos y fecha del próximo repaso de sábado de una clase o proyecto entregado por Elvis. Úsala después de evaluar una entrega de Elvis.
---

# Registrar la corrección de una entrega

Sigue las reglas de `CLAUDE.md` para documentar la retroalimentación tras el intento de Elvis.

## Pasos

1. Crea una rama `correccion-clase-NN` o `correccion-proyecto-NN` (nunca hagas push directo a `main`).
2. En el archivo `.mdx` de la clase o proyecto, reemplaza `"Pendiente de tu entrega."` dentro de `## Corrección` por la evaluación como entrevistador: qué salió bien, qué falló y por qué, tiempos observados y puntaje de cada ejercicio (0, 1 o 2).
3. En `src/content/docs/inicio/progreso.mdx`, actualiza tanto la tabla Markdown como el objeto correspondiente en `<ProgresoLocal>` (`estadoRepo`, `minutosUsados`, `notaObtenida`, `notaMaxima` y `proximoRepaso` en formato `YYYY-MM-DD`). Recuerda la regla de repetición espaciada: todo ejercicio con nota 0 o 1 se agenda para el primer sábado por la mañana posterior a la entrega (y luego siguiente sábado y tres sábados después).
4. Ejecuta `npm run check` hasta que formato, Markdown, enlaces y build pasen sin errores.
5. Sube la rama y abre un pull request para revisión de Elvis.
