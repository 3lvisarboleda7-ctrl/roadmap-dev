---
description: Registra la corrección de una entrega en la clase y en Progreso
argument-hint: "[clase] [nota] [tiempo]"
---

Registra la corrección de $ARGUMENTS siguiendo `CLAUDE.md`.

1. Crea una rama `correccion-clase-NN`.
2. Reemplaza "Pendiente de tu entrega." en la sección `## Corrección` de la clase por la corrección: qué salió bien, qué falló y por qué, y la nota de cada ejercicio.
3. En `inicio/progreso.mdx`, actualiza Estado, Tiempo usado, Nota y Próximo repaso (sábado). Los ejercicios con 0 o 1 van a repaso: el primer sábado después de la entrega.
4. Corre `npm run check` y abre un pull request.
