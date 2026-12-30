# 003 — SQL directo con rol propio y RLS

**Contexto.** La API necesita transacciones, búsqueda y consultas con varias tablas. La clave secreta de Supabase saltea RLS: usarla para datos dejaría una sola barrera.

**Decisión.** La API se conecta con `pg` y un rol `app_api` con permisos mínimos, que no puede saltear RLS. Cada transacción declara el usuario con `set_config('app.user_id', …, true)` y las políticas lo leen. Lo que RLS oculta y hace falta igual, como el celular al contactar, pasa por funciones puntuales.

**Alternativas**

- **`supabase-js` con la clave secreta.** Simple, pero un `where` olvidado expone todo.
- **`supabase-js` con el token del usuario.** Mantiene RLS, sin transacciones, y obliga a prender la Data API.
- **ORM.** Oculta el SQL que acá conviene ver, y suma una dependencia grande.

**Consecuencias.** Las consultas se escriben a mano y se prueban contra Postgres real. El valor tiene que ser local a la transacción: con el pooler, uno de sesión pasaría a otro usuario.

## Lo que se comprobó en `SPK-1`

**Aislamiento y permisos** (2026-12-30, `archery-dev`, Postgres 17). Con una tabla de dos filas, una por usuario, RLS forzada y un rol sin permisos especiales. Las tres transacciones corrieron en la misma conexión:

| Transacción | `app.user_id` | Filas que ve el rol | Filas que ve la función elevada |
|---|---|---|---|
| 1. Declara el usuario A con `true` | A | 1 | 2 |
| 2. La siguiente, sin declarar nada | vacío | 0 | 2 |
| 3. Después de una que declaró A con `false` | **A** | **1** | 2 |

- El valor local muere con su transacción. El de sesión pasa a la siguiente, como se temía.
- La función `security definer` ve las filas aunque RLS esté forzada porque su dueño es `postgres`, que en Supabase tiene `BYPASSRLS`. Con otro dueño dejaría de verlas.

**Certificado del pooler** (puerto 6543, sin iniciar sesión):

```
raíz de Supabase                 entra
raíces públicas                  no entra: SELF_SIGNED_CERT_IN_CHAIN
otra autoridad                   no entra: SELF_SIGNED_CERT_IN_CHAIN
raíz de Supabase, otro nombre    no entra: ERR_TLS_CERT_ALTNAME_INVALID
```

La raíz de Supabase vence el 26 de abril de 2031.

**Demora.** Desde Argentina, un viaje al pooler tarda 169 ms (mediana de 15).

**Falta confirmar:** que un rol propio inicia sesión por el pooler. Supabase lo documenta, con el usuario `[ROL].[PROYECTO]` ([documentación](https://supabase.com/docs/guides/database/connecting-to-postgres)). Si no lo aceptara, el plan B es la conexión de sesión en el puerto 5432.
