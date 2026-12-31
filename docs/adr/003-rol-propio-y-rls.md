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

**IP real detrás de Railway** (una función mínima, ya borrada). Se mandaron siete cabeceras con la IP inventada `203.0.113.7`:

| Cabecera | Lo que recibió la función |
|---|---|
| `X-Real-IP` | **La IP real** |
| `X-Forwarded-For` | La IP real y la del proxy. La inventada se descarta |
| `X-Envoy-External-Address`, `X-Client-IP`, `CF-Connecting-IP`, `True-Client-IP`, `Forwarded` | La inventada, sin tocar |

- `X-Real-IP` resistió también repetida, con una lista, vacía y pidiendo al proxy que la borre. En 20 pedidos con 20 IP inventadas llegó siempre la real, que coincide con la que ve un tercero.
- `X_Real_IP`, con guion bajo, pasa sin tocar. Un servidor que junte guion y guion bajo confundiría las dos; Node no lo hace.

**Rol propio por el pooler y reenvío de la IP** (con las claves del autor, desde su máquina). La salida, sin recortar:

```
✔ 1. Un rol propio entra por el pooler (6543), verificando el certificado
    entró como spk1_api; saltea RLS: no
✔ 1. Con el certificado de otra autoridad no entra
    SELF_SIGNED_CERT_IN_CHAIN self-signed certificate in certificate chain
✔ 3. Supabase Auth cuenta por la IP de Sb-Forwarded-For
    primera IP: 403, y 429 en el intento 31; segunda IP enseguida: 403
✔ 2. El usuario de una transacción no pasa a la siguiente
    20 pares, 20 en la misma conexión de la base, 0 con datos ajenos
✔ 2. Tampoco con 320 transacciones de dos usuarios, de a 40 a la vez
    16 conexiones de la base, 16 usadas por los dos, 0 respuestas ajenas
✔ 2. Una función security definer ve las filas que RLS oculta
    hay 2 filas; el rol ve 0 y la función 2
· 4. Desde esta máquina (medianas)
    un viaje 168.5 ms; una transacción de 4 viajes 690.4 ms; sin los viajes quedan 16.5 ms
· 2. Contraste: con set_config de sesión (false en vez de true)
    el otro cliente recibió el usuario ajeno 20 de 20 veces
```

- El usuario es `[ROL].[PROYECTO]` ([documentación](https://supabase.com/docs/guides/database/connecting-to-postgres)).
- El reenvío necesita la clave secreta y «Enable IP address forwarding» activado en el proyecto. Verificar un código admite 30 intentos seguidos por IP.
- El contraste muestra lo que evita el `true` de `set_config`: con `false`, el usuario se filtró siempre.
