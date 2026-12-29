---
name: cerrar-tarea
description: Cierra una tarea del plan de acción. Verifica el gate y los criterios, marca la tarea, escribe la entrada de la bitácora y abre el PR. Usar cuando el autor escribe /cerrar-tarea <ID> o pide cerrar una tarea.
---

# Cerrar tarea

Recibe un ID de `docs/ACTION_PLAN.md`, por ejemplo `BE-6`. Sin ID, usar la tarea marcada `[~]`; si hay más de una, preguntar.

## Pasos

1. **Leer** la tarea y la spec que referencia.
2. **Gate.** Correr `pnpm lint && pnpm typecheck && pnpm test` y leer la salida. Si falla, parar y mostrar el error. No cerrar.
3. **Criterios.** Por cada punto de «Listo cuando» y cada criterio citado, encontrar el test que lo cubre (`grep` por ID). Lo que no tenga test se informa; no se da por hecho.
4. **Seguridad.** Si la tarea tocó sesión, base, fotos, contacto o calificaciones, confirmar que `security-reviewer` corrió sobre estos cambios.
5. **Datos sensibles.** Revisar el diff: sin secretos, correos, celulares ni datos reales. El repositorio es público.
6. **Marcar** la tarea `[x]` con la fecha y una nota de una línea en cursiva si hubo un desvío.
7. **Documentos.** Si cambió un contrato, una tabla o una variable, el documento correspondiente tiene que estar actualizado en el mismo cambio.
8. **Bitácora.** Agregar la entrada arriba de todo en `docs/BITACORA.md`, con el formato que figura ahí.
9. **Commit, push y PR** contra `main`, en Conventional Commits, en español y con el ID. En el cuerpo: qué trae, qué mirar con atención, desvíos y verificación. Si depende de otro PR abierto, decir cuál unir antes. No unirlo: lo hace el autor.
10. **Decir** cuál es la próxima tarea habilitada según las dependencias.

## Formato de la respuesta

- Resultado del gate, con la cantidad de tests.
- Criterios sin test, si hay.
- Link del PR.
- Próxima tarea.
