# Operaciones

Entornos, configuración, publicación, y qué hacer cuando algo falla.

---

## 1. Entornos

| Entorno | App | Base | Correo |
|---|---|---|---|
| Local | `localhost`, Vite y API | PGlite, o el proyecto de desarrollo | Se escribe en la consola |
| CI | Contenedor de prueba | PGlite | No manda |
| Desarrollo | Local | Proyecto Supabase `dev` | SMTP propio, a tu casilla |
| Producción | Railway | Proyecto Supabase `prod` | SMTP propio |

El plan gratuito permite dos proyectos activos por cuenta: uno para cada uno. Todo corre en Virginia: Supabase en `us-east-1` y Railway en US East ([ADR-011](adr/011-base-y-api-en-virginia.md)).

## 2. Variables

La lista vive en [`.env.example`](../.env.example), sin valores. La API las valida al arrancar y se niega a iniciar si falta alguna de las que ya usa. En tu máquina, `pnpm dev` toma los valores de `.env.example` y, si existe, los de `.env` encima. Una línea vacía en `.env` también pisa: si no tenés base, borrá la de `DATABASE_URL`.

Sin base, la API arranca igual y responde 503 en lo que la necesita. La cookie de sesión es `Secure`: en `http://localhost` la aceptan Chrome y Firefox; Safari puede rechazarla.

| Variable | Secreta | Para |
|---|---|---|
| `APP_URL` | No | Origen público. Se compara contra `Origin` |
| `DATABASE_URL` | **Sí** | Pooler en modo transacción, usuario `app_api.<proyecto>`, sin parámetros al final |
| `DATABASE_CA_CERT` | No | Certificado raíz de Supabase, entero, para verificar la conexión. Obligatorio salvo en `localhost` |
| `SUPABASE_URL` | No | Auth y Storage |
| `SUPABASE_SECRET_KEY` | **Sí** | Clave `sb_secret_…`. Saltea RLS |
| `RATING_LINK_SECRET` | **Sí** | Firma de los links de calificación |
| `IP_HASH_SECRET` | **Sí** | HMAC de la IP en los límites, los logs y los reportes. Al menos 32 bytes. Vacía en `localhost`, se inventa una por arranque |
| `CLIENT_IP_HEADER` | No | Cabecera del proxy con la IP real. En Railway, `x-real-ip`. Obligatoria salvo en `localhost`, donde no hay proxy |
| `MEDIA_CACHE_DIR`, `MEDIA_CACHE_MAX_MB` | No | Copia de fotos en disco |
| `LOG_LEVEL`, `PORT` | No | |

`DATABASE_ADMIN_URL`, con el dueño de las tablas, solo se usa desde tu máquina. Es la del «Session pooler», puerto 5432. **No se carga en Railway.** La de `.env` es siempre la de `dev`, para `pnpm test:supabase`. Cómo se modera en `prod` sin dejar ahí la suya se define en `BE-13`.

**Generar un secreto:** 32 bytes al azar, uno distinto para cada variable y cada entorno.

```
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

**Cambiar un secreto:** se carga el nuevo en Railway y se vuelve a desplegar. Cambiar `RATING_LINK_SECRET` invalida los links pendientes; el vendedor puede compartir el nuevo desde «Mis ventas». Al cambiar `IP_HASH_SECRET`, la misma red aparece en los logs con otro `ipHash`: no hacerlo en medio de un incidente.

## 3. Publicar una versión

1. CI en verde sobre `main`.
2. Si hay migraciones, van primero, de a un proyecto (§9): `dev`, `pnpm test:supabase`, y recién después `prod`.
3. Railway construye el [`Dockerfile`](../Dockerfile) y cambia de versión cuando `/api/health` responde.
4. `pnpm sitio https://…`: mira desde afuera las cabeceras, la web, los 404 y el control de `Origin`.
5. Verificar a mano: entrar, buscar, abrir una publicación y `GET /api/keepalive`.

**Ajustes del servicio en Railway.** Van en el panel o por su conector, no en un archivo: `railway.json` deja de leerse el 1 de enero de 2027 y su reemplazo pide otro paquete y otra herramienta para un solo servicio.

| Ajuste | Valor | Por qué |
|---|---|---|
| Región | `us-east4-eqdc4a`, una réplica | Junto a la base ([ADR-011](adr/011-base-y-api-en-virginia.md)). Una sola, porque los límites de uso se cuentan en memoria |
| Control de salud | `/api/health` | Sin él, cambia de versión antes de que la nueva responda |
| Tiempo de apagado | 10 segundos | La API se da 8 para terminar los pedidos en curso |
| Comando de arranque | Vacío | Con uno propio, Node puede no recibir la señal de apagado |
| CDN | Apagada | Los archivos que se pueden guardar ya lo dicen en su cabecera |

**Volver atrás:** desde Railway se restaura el despliegue anterior. Las migraciones no se revierten: por eso las que rompen van en dos pasos ([`MODELO_DE_DATOS.md`](MODELO_DE_DATOS.md) §6).

## 4. Que la base no se pause

Supabase pausa los proyectos gratuitos con poca actividad en 7 días. Su [documentación](https://supabase.com/docs/guides/platform/free-project-pausing) habla de «unas pocas consultas por día» como lo que suele alcanzar.

**Pediste un cron cada 2 o 3 días. El plan usa dos veces por día,** porque con menos frecuencia puede no alcanzar. Hay un [caso reportado](https://github.com/orgs/supabase/discussions/53090) de aviso de pausa con una consulta trivial varias veces al día. Por eso, además, la consulta lee y escribe una tabla de verdad ([ADR-007](adr/007-mantener-la-base-despierta.md)).

| Capa | Qué hace | Si falla |
|---|---|---|
| Uso real | Cada visita consulta la base | |
| GitHub Actions, 9:17 y 21:17 UTC | `GET /api/keepalive`: lee y actualiza `app.heartbeat` | El workflow queda en rojo y GitHub avisa por correo |
| La propia API, cada 8 horas | Lo mismo, desde adentro | Queda en el log |

El workflow no tiene secretos: llama a una dirección pública que no devuelve datos.

**Atención:** en repositorios públicos GitHub [desactiva los cron](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) tras 60 días sin actividad en el repo. Avisa por correo; se reactiva desde la pestaña Actions. La capa interna sigue funcionando mientras tanto.

**Nada de esto es una garantía.** Lo único que evita la pausa con seguridad es el plan Pro, US$ 25 por mes.

### Si igual se pausó

1. Síntoma: la app muestra «El servicio no responde» y el workflow está en rojo.
2. Entrar al panel de Supabase y tocar «Restore project». Se puede hasta un año después de la pausa.
3. Verificar `GET /api/keepalive` y que las fotos cargan.
4. Anotar la fecha y la causa en la bitácora.

## 5. Copias de seguridad

El plan gratuito no las incluye.

- **Base:** `pg_dump` semanal, cifrado antes de salir de la máquina que lo genera, en un **repositorio privado aparte**. Se conservan las últimas 8.
- **Nunca** como artefacto de este repositorio: es público y la copia tiene correos y celulares.
- **Fotos:** no entran en `pg_dump`. Un script las baja una vez por mes.
- **Prueba de restauración** antes del lanzamiento y cada tres meses, en un proyecto vacío. Una copia que nunca se restauró no cuenta.

## 6. Costos

| Servicio | Plan | Costo |
|---|---|---|
| Supabase | Gratuito | US$ 0 |
| GitHub Actions | Repo público | US$ 0 |
| Railway | [Hobby](https://docs.railway.com/reference/pricing/plans) | US$ 5 por mes, con US$ 5 de uso incluidos |
| Correo | Gratuito de un proveedor SMTP | US$ 0 |
| Dominio | Según `DEC-6` | Pago anual |

## 7. Qué mirar

| Señal | Dónde | Actuar si |
|---|---|---|
| Espacio de archivos | Panel de Supabase | Pasa de 700 MB |
| Transferencia | Panel de Supabase | Pasa de 3,5 GB en el mes |
| Correos enviados | Proveedor SMTP | Pasa del 70 % del cupo diario |
| Errores 5xx | Logs de Railway | Más de 5 en una hora |
| Reportes abiertos | `pnpm moderar listar` | Hay alguno de más de 24 horas |

Los logs de Supabase duran un día en el plan gratuito. Los propios quedan en Railway.

## 8. Incidentes

**Se filtró un secreto**
1. Cambiarlo ya en el proveedor, antes de investigar.
2. Desplegar con el nuevo y dar de baja el viejo.
3. Si fue `SUPABASE_SECRET_KEY` o `DATABASE_URL`, asumir que se leyó todo: cerrar todas las sesiones y revisar los logs.
4. Avisar a los usuarios si hubo datos personales expuestos. Qué exige la ley se define en `DEC-4`.

**Alguien está juntando celulares**
1. En los logs, buscar los pedidos con `route` igual a `/p/:shortId/whatsapp` y agruparlos por `ipHash`. Es la red con hash: dice si es una sola o muchas, no cuál.
2. Bajar el límite en `limits.ts` y desplegar.
3. Si sigue, pedir cuenta para contactar. Es un cambio de spec (DET-A5).

**Muchos reciben 429 sin haber hecho nada**
1. Mirar `ipHash` en los logs. Si es `null` en todos, la cabecera no llega y todos comparten una cuenta: revisar `CLIENT_IP_HEADER`.
2. Si es el mismo en todos, hay un proxy nuevo adelante y la cabecera trae su IP ([`SEGURIDAD.md`](SEGURIDAD.md) §8).

**Se agotó el cupo de correo**
1. Nadie nuevo puede registrarse; los que ya tienen cuenta ingresan igual.
2. Revisar si son registros falsos. Si lo son, activar el control antirrobots (`BL-1`).

**Hay un arreglo de seguridad urgente en una dependencia**
1. Dependabot abre el PR sin esperar los 14 días, pero la instalación lo rechaza por la misma regla.
2. Leer el aviso y confirmar que la versión es la que lo corrige.
3. Agregar `paquete@versión`, exacta, en `minimumReleaseAgeExclude` de `pnpm-workspace.yaml`, en ese mismo PR.
4. Quitar la excepción cuando la versión cumpla los 14 días.

**Subió algo que no debe estar**
1. `pnpm moderar ocultar <shortId> --motivo "…"`.
2. Responder a quien avisó, si dejó contacto.

## 9. Configurar un proyecto de Supabase

Una vez en cada uno, en este orden. Lo que no se puede guardar en el repositorio está acá, para poder repetirlo.

| Paso | Dónde | Cómo se comprueba |
|---|---|---|
| Apagar la Data API | Integrations › Data API › «Enable Data API» | `GET /rest/v1/nada` contesta `PGRST002`. Prendida contesta `PGRST205`: busca esa tabla y no la encuentra |
| Migrar | Ver abajo | La lista de versiones es la de `supabase/migrations/` |
| Marcar la base, **solo en `dev`** | `comment on database postgres is 'desarrollo:<proyecto>'` | Sin la marca, `pnpm test:supabase` no corre |
| Contraseña de `app_api` | `pnpm clave-base` y SQL Editor | La API entra por el pooler |
| Exigir conexión cifrada | Database › Settings › SSL Configuration | En `dev`, `pnpm test:supabase`; en `prod`, a la vista. El panel avisa que la base se reinicia, y al activarlo no se reinició |
| Correo obligatorio | Authentication › Sign In / Providers › Email › «Confirm email» | `mailer_autoconfirm` es `false` |
| Código de 6 dígitos, 900 segundos | El mismo panel: «Email OTP Length» y «Email OTP Expiration» | En `dev`, `pnpm test:supabase`; en `prod`, a la vista |
| Reenvío de IP | Authentication › Rate Limits › «Enable IP address forwarding» | A la vista |
| Deshabilitar `anon` y `service_role` | Settings › API Keys › Legacy | Responden 401. La `sb_secret_…` sigue andando |
| Borrar la clave `sb_publishable_…`, al final | Settings › API Keys | Nadie la usa: el navegador no habla con Supabase |

El bucket `photos` no está en la lista porque lo crea una migración: así es igual en los dos.

**Migrar.** Las aplica Claude Code con el conector de Supabase, de a un proyecto y con tu aprobación cada vez. Cada una queda anotada en `supabase_migrations.schema_migrations` con la versión de su archivo, y se compara su texto con el del repositorio. Como el registro es el mismo que usa la herramienta oficial, `supabase db push` también sirve. El conector puede pedir una confirmación en pantalla: vence a los 10 minutos y, si vence, esa migración no se aplicó.

**Comprobar `prod`.** `pnpm test:supabase` no corre ahí, a propósito. Esta consulta, de solo lectura, tiene que devolver `true` en todo:

```sql
select
  (select bool_and(relrowsecurity and relforcerowsecurity and relowner = 'postgres'::regrole)
   from pg_class where relnamespace = 'app'::regnamespace and relkind = 'r') as tablas_protegidas,
  (select not (rolsuper or rolbypassrls or rolcreaterole or rolcreatedb)
   from pg_roles where rolname = 'app_api') as rol_sin_privilegios,
  (select bool_and(not has_schema_privilege(r, 'app', 'usage'))
   from unnest(array['anon', 'authenticated', 'service_role', 'authenticator']) r) as esquema_cerrado,
  (select not public from storage.buckets where id = 'photos') as bucket_privado,
  not exists (select 1 from pg_policies where schemaname = 'storage') as sin_politicas,
  (select shobj_description(oid, 'pg_database') not like 'desarrollo%'
   from pg_database where datname = current_database()) as sin_marca_de_desarrollo;
```

**La contraseña de `app_api` no se escribe en un `alter role`.** Supabase anota en sus logs cada cambio de ese tipo, completo. `pnpm clave-base` la inventa, la cifra en tu máquina y deja en el portapapeles el SQL, que ya no sirve para entrar, y después la línea `DATABASE_URL`. No muestra nada secreto en la pantalla. Si usás el historial del portapapeles (Win + V) o lo sincronizás entre dispositivos, borralo al terminar.
