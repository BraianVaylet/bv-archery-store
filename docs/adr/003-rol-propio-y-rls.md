# 003 — SQL directo con rol propio y RLS

**Contexto.** La API necesita transacciones, búsqueda y consultas con varias tablas. La clave secreta de Supabase saltea RLS: usarla para datos dejaría una sola barrera.

**Decisión.** La API se conecta con `pg` y un rol `app_api` con permisos mínimos, que no puede saltear RLS. Cada transacción declara el usuario con `set_config('app.user_id', …, true)` y las políticas lo leen. Lo que RLS oculta y hace falta igual, como el celular al contactar, pasa por funciones puntuales.

**Alternativas**

- **`supabase-js` con la clave secreta.** Simple, pero un `where` olvidado expone todo.
- **`supabase-js` con el token del usuario.** Mantiene RLS, sin transacciones, y obliga a prender la Data API.
- **ORM.** Oculta el SQL que acá conviene ver, y suma una dependencia grande.

**Consecuencias.** Las consultas se escriben a mano y se prueban contra Postgres real. El valor tiene que ser local a la transacción: con el pooler, uno de sesión pasaría a otro usuario.

**Falta confirmar en `SPK-1`:** que un rol propio entra por el pooler y que las funciones con permisos elevados ven las filas. Si el pooler no acepta el rol, el plan B es la conexión de sesión en el puerto 5432.
