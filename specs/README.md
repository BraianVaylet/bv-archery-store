# Specs

Cada carpeta describe **qué** hace una función y **por qué**, con criterios de aceptación numerados. El **cómo** común a todas está en [`docs/`](../docs/README.md).

| Spec | Prefijo | Estado |
|---|---|---|
| [000 · Fundaciones](000-fundaciones/spec.md) | `FUN` | Lista |
| [001 · Cuenta](001-cuenta/spec.md) | `CTA` | Lista |
| [002 · Publicar](002-publicar/spec.md) | `PUB` | Lista |
| [003 · Explorar](003-explorar/spec.md) | `EXP` | Lista |
| [004 · Publicación](004-publicacion/spec.md) | `DET` | Lista |
| [005 · Mis ventas](005-mis-ventas/spec.md) | `MIS` | Lista |
| [006 · Calificaciones](006-calificaciones/spec.md) | `CAL` | Lista |
| [007 · Perfil del vendedor](007-perfil-vendedor/spec.md) | `PER` | Lista |
| [008 · Moderación](008-moderacion/spec.md) | `MOD` | Propuesta: no estaba en el pedido, falta tu visto bueno |
| [009 · Preguntas públicas](009-preguntas/spec.md) | `PRE` | Backlog, después de la v1 |

## Cómo se trabaja una spec

1. **Leer** [`constitution.md`](constitution.md), la spec y los documentos que enlaza.
2. **Resolver dudas antes de codear.** Una duda abierta se marca `[A DEFINIR]` y bloquea la tarea.
3. **Trazar.** Cada criterio tiene al menos un test con su ID en el nombre: `it('CAL-A5: el vendedor no puede calificarse')`.
4. **Implementar con TDD**, tarea por tarea, según [`docs/ACTION_PLAN.md`](../docs/ACTION_PLAN.md).
5. **Cerrar** con `/cerrar-tarea <ID>`.

## Cómo se cambia una spec

Primero la spec, después el código, en el mismo PR. El cambio va a la bitácora. Los IDs no se reutilizan: un criterio eliminado queda tachado con la fecha.

## Formato

`Por qué` · `Historias` · `Criterios de aceptación` · `Casos borde` · `Fuera de alcance`. Los textos entre comillas son literales de la interfaz.
