# Contrato de la API

Los esquemas viven en `@bas/shared/schemas`. Si este documento y el esquema difieren, manda el esquema y se corrige el documento en el mismo PR.

---

## 1. Convenciones

- JSON en `camelCase`. Fechas ISO 8601 en UTC. Precio: `{ "amount": 285000, "currency": "ARS" }`.
- Sesión por cookie. No hay tokens en cabeceras ni en el cuerpo.
- `POST`, `PATCH` y `DELETE` exigen `Origin` igual al de la app y `Content-Type: application/json`, salvo la subida de fotos.
- Campos desconocidos en el cuerpo: 400. En la query de búsqueda: se ignoran (EXP, casos borde).
- Un recurso ajeno responde igual que uno inexistente: 404.
- Respuestas con datos de sesión: `Cache-Control: no-store`.

Error:

```json
{ "error": { "code": "VALIDATION", "fields": { "title": "TOO_SHORT" }, "requestId": "k3v9q1" } }
```

La API manda códigos; los textos los pone el cliente. En `fields`, la clave es la ruta del campo (`price.amount`, `extras.0.name`) y el valor, uno de estos:

| Código | Cuándo |
|---|---|
| `REQUIRED` | Falta o está vacío |
| `TOO_SHORT` | No llega al mínimo |
| `TOO_LONG` | Pasa el máximo |
| `TOO_MANY` | Más elementos que los permitidos |
| `HAS_LINK` | Un enlace en el título |
| `INVALID` | Otro valor no permitido |
| `UNKNOWN` | El campo no existe |

Los textos se limpian antes de validar y se guardan limpios. El largo se cuenta por carácter, como `char_length` en la base: un emoji cuenta uno.

Las respuestas pasan por su esquema antes de salir. Un campo que no está en el contrato se descarta, aunque el repositorio lo haya traído.

## 2. Cuenta

| Método y ruta | Cuerpo | Respuesta |
|---|---|---|
| `GET /api/session` | | `{ user: { id, displayName, email } \| null }` |
| `POST /api/auth/register` | `displayName, email, password, acceptTerms` | 202 siempre |
| `POST /api/auth/verify` | `email, code` | 200 + cookie |
| `POST /api/auth/resend` | `email` | 202 siempre |
| `POST /api/auth/login` | `email, password` | 200 + cookie |
| `POST /api/auth/logout` | | 204 |
| `POST /api/auth/recover` | `email` | 202 siempre |
| `POST /api/auth/reset` | `email, code, password` | 200 + cookie |
| `PATCH /api/account` | `displayName` | 200 |
| `DELETE /api/account` | `password` | 204 |

## 3. Publicaciones

| Método y ruta | Cuenta | Notas |
|---|---|---|
| `GET /api/listings` | No | Query abajo. `{ items, nextCursor, total, otherCurrencyTotal }` |
| `GET /api/listings/:shortId` | No | Detalle con vendedor y `isOwner` |
| `GET /api/brands` | No | Marcas con publicaciones activas y cantidad |
| `POST /api/photos` | Sí | `multipart/form-data`, un archivo. `{ id, width, height }` |
| `DELETE /api/photos/:id` | Dueño | Solo sin publicar |
| `POST /api/listings` | Sí | 201 `{ id, shortId }`. `photoIds` en orden; la primera es la portada |
| `GET /api/my/listings` | Sí | Incluye estado de la calificación |
| `GET /api/my/contact` | Sí | `{ phone \| null }`: el de la última publicación propia (PUB-A11) |
| `GET /api/my/listings/:id` | Dueño | Datos para editar, incluido el celular propio |
| `PATCH /api/my/listings/:id` | Dueño | Solo activa. Mismo cuerpo que al crear, completo |
| `DELETE /api/my/listings/:id` | Dueño | |
| `POST /api/my/listings/:id/sell` | Dueño | Devuelve `{ ratingUrl }`. Repetir devuelve lo mismo |
| `POST /api/my/listings/:id/reopen` | Dueño | 409 `ALREADY_RATED` |
| `GET /api/my/listings/:id/rating-link` | Dueño | `{ url, expiresAt }`, siempre el mismo |
| `POST /api/listings/:shortId/reports` | No | 202 |

**Repetir `POST /api/listings`** con las mismas fotos no crea otra: devuelve la que ya existe, con 200.

Query de búsqueda; los de varios valores se repiten (`category=bows&category=arrows`):

| Parámetro | Valores |
|---|---|
| `q` | Hasta 80 caracteres |
| `category`, `discipline`, `condition`, `hand`, `brand`, `province` | Uno o varios |
| `currency` | `ARS` o `USD` |
| `min`, `max` | Enteros. Implican `currency`, `ARS` si falta |
| `sort` | `recent`, `price_asc`, `price_desc`. Los de precio implican `currency` |
| `cursor` | Opaco. Atado al orden con que se generó: con otro da 400 |

`otherCurrencyTotal` es cuántas quedaron afuera por estar en la otra moneda. Respeta los otros filtros y no mira el rango de precio: los números de una moneda no dicen nada de la otra.

**Lo que nunca aparece** en estas respuestas: celular (salvo al dueño en `/api/my`), correo, `hidden_at`, claves de Storage.

## 4. Vendedores y calificaciones

| Método y ruta | Cuenta | Notas |
|---|---|---|
| `GET /api/sellers/:id` | No | Nombre, alta, localidad, `stats` |
| `GET /api/sellers/:id/listings` | No | Activas, con cursor |
| `GET /api/sellers/:id/ratings` | No | De a 10, con cursor |
| `GET /api/rating-links/:token` | No | `{ state, sellerName, listingTitle }`. `state`: `open`, `own`, `used`, `expired`. Inválido o anulado: 404 |
| `POST /api/rating-links/:token` | Sí | `score, comment?` → 201 |

## 5. Páginas y servicio

| Ruta | Qué hace |
|---|---|
| `GET /p/:shortId/:slug?` | SPA con metadatos de la publicación. 404 si no existe |
| `GET /p/:shortId/whatsapp` | 302 a `wa.me` con el mensaje. Si no está activa, 302 a la publicación. Pasado el límite, 429 con una página simple y el texto de DET-A7 |
| `GET /media/:photoId/:variant` | Foto. Pública si la publicación es visible; si no, solo el dueño |
| `GET` de otra pantalla de la [spec 000](../specs/000-fundaciones/spec.md) | La SPA. Si no está en el mapa, la SPA con estado 404 |
| `GET /assets/*` | Archivos de la SPA, con hash en el nombre: se guardan un año. Si no existe, 404 en JSON |
| `GET /api/health` | El proceso responde. No toca la base |
| `GET /api/keepalive` | Lee y escribe en la base. `{ db: "ok" }`. Como máximo una vez por minuto; entre medio devuelve el último resultado |
| `GET /robots.txt`, `GET /sitemap.xml` | Publicaciones activas. Excluye `/calificar` y `/p/*/whatsapp` |

## 6. Errores

| Código | HTTP | Texto en la interfaz |
|---|---|---|
| `VALIDATION` | 400 | Por campo, según la spec |
| `UNAUTHENTICATED` | 401 | «Ingresá para seguir.» |
| `BAD_CREDENTIALS` | 401 | «Correo o contraseña incorrectos.» |
| `BAD_ORIGIN` | 403 | «Algo salió mal. Probá de nuevo.» |
| `EMAIL_NOT_VERIFIED` | 403 | Va a `/verificar` |
| `OWN_RATING_LINK` | 403 | «Este link es para quien te compró.» |
| `NOT_FOUND` | 404 | Según la pantalla |
| `ALREADY_RATED` | 409 | «Esta venta ya tiene su calificación.» |
| `INVALID_TRANSITION` | 409 | «La publicación cambió. Actualizá la página.» |
| `LINK_EXPIRED` | 410 | «Este link venció.» |
| `PHOTO_TOO_LARGE` | 413 | «La foto pesa más de 10 MB.» |
| `PHOTO_UNSUPPORTED` | 415 | «Usá una foto JPG, PNG o WebP.» |
| `CODE_INVALID` | 422 | «El código no es correcto o venció.» |
| `PASSWORD_LEAKED` | 422 | «Esa contraseña apareció en filtraciones. Elegí otra.» |
| `RATE_LIMITED` | 429 | Según la acción. Incluye `Retry-After` |
| `DAILY_LIMIT` | 429 | «Llegaste al límite de publicaciones por hoy.» |
| `ACTIVE_LIMIT` | 409 | «Tenés 50 publicaciones activas. Marcá vendida o borrá alguna.» |
| `INTERNAL` | 500 | «Algo salió mal. Probá de nuevo.» + código |
| `UNAVAILABLE` | 503 | «El servicio no responde. Probá en unos minutos.» |

`CODE_INVALID` no distingue incorrecto de vencido.
