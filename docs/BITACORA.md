# Bitácora

Registro de decisiones y desvíos, lo más nuevo arriba. No repite lo que ya cuenta el código ni la lista de archivos: cuenta por qué.

**Formato de una entrada**

```
## AAAA-MM-DD · `ID` — Título
**Autor:** … · **Estado:** cerrada | parcial
**Decisiones:** qué se eligió y por qué
**Desvíos:** qué cambió respecto de la spec o el plan
**Tests:** cuántos y qué nivel; qué quedó sin probar
**Deuda:** qué queda pendiente y en qué tarea
```

Las secciones vacías se omiten.

---

## 2026-12-29 · `INF-1` — Monorepo

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- Node 24 ejecuta el TypeScript de la API y de los scripts sin compilar. Se evitan `tsx`, un paso de build y los mapas de origen. A cambio, solo sintaxis borrable, y el contenedor no puede dejar los paquetes propios dentro de `node_modules` (anotado en `INF-6`).
- El control de capas funciona por lista de lo permitido: una carpeta nueva de la API sin regla hace fallar el lint.
- `shared` se compila sin tipos de Node ni del navegador. Usar `fetch` o `process` ahí es un error de tipos, no una convención.
- Las versiones que comparten los paquetes están en el catálogo de pnpm. Solo se instaló lo que esta tarea usa; el resto del stack entra con la tarea que lo necesite.

**Desvíos:** Playwright pasó a `UI-4`. La vista previa del editor levanta API y web por separado, porque define `PORT` y las dos chocaban.

**Tests:** 49: 47 del control de capas, 1 de API y 1 de interfaz. A mano se comprobó que un import prohibido hace fallar `pnpm lint` y que `pnpm dev` levanta las dos partes.

**Deuda:** el control de capas lee los imports con expresiones regulares, no con un analizador. El reloj y el azar en `shared` todavía dependen de la revisión.

---

## 2026-12-29 · `DEC-1` — Arquitectura, specs y plan

**Autor:** Braian, con Claude Code · **Estado:** cerrada

**Decisiones del autor**

- API Node propia delante de Supabase, en lugar de hablar directo desde el navegador ([ADR-001](adr/001-api-node-propia.md)).
- El link de calificación sirve una vez y requiere cuenta ([ADR-005](adr/005-link-de-calificacion-firmado.md)).
- Las preguntas públicas, que estaban en la maqueta, quedan para después de la v1.

**Decisiones propuestas por Claude, a revisar**

- El cron corre dos veces por día y no cada 2 o 3 días ([ADR-007](adr/007-mantener-la-base-despierta.md)).
- Hace falta un proveedor de correo propio: el incluido manda 2 por hora y solo al equipo ([ADR-008](adr/008-correo-con-smtp-propio.md)).
- Ingreso con contraseña, como en la maqueta, y códigos de 6 dígitos para verificar.
- La disciplina admite varios valores.
- Pesos y dólares no se convierten ([ADR-010](adr/010-dos-monedas-sin-conversion.md)).
- «Publicaciones» de un vendedor son las activas más las ventas.
- Moderación mínima, que no estaba en el pedido (`DEC-5`).
- Solo tema claro en la v1.

**Desvíos de la maqueta:** listados en [`DISENO.md`](DISENO.md) §6.

**Tests:** no hay código de producto. Se calcularon los contrastes de la paleta, se revisaron enlaces e IDs entre documentos (126 criterios, todos con tarea) y se ejecutó el SQL de las tablas, índices y funciones `fold` y `uid` de [`MODELO_DE_DATOS.md`](MODELO_DE_DATOS.md) en PGlite, con pruebas de restricciones, RLS y borrado en cascada. Sin escribir ni probar: los triggers y las funciones `security definer`, que son de `INF-3`.

**Deuda:** sin comprobar en la práctica: el rol propio por el pooler, la IP real detrás de Railway y su reenvío a Supabase Auth (`SPK-1`), y la entrega de correos (`SPK-2`).
