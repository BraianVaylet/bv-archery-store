# Seguridad

Qué protegemos, de quién y con qué. La lista de §10 tiene que estar completa antes de cada versión en producción.

---

## 1. Amenazas

| Qué se protege | Amenaza | Impacto | Control |
|---|---|---|---|
| Celulares de vendedores | Recolección masiva para spam o estafas | **Crítico** | §4 |
| Publicaciones | Editar, borrar o vender las de otro | **Crítico** | §3 |
| Reputación | Calificaciones inventadas o borradas | Alto | §5 |
| Cuentas | Contraseñas robadas o probadas en masa | Alto | §2 |
| Ubicación del vendedor | GPS en los metadatos de una foto | Alto | §6 |
| Servidor | Imagen maliciosa, inyección, XSS | Alto | §6, §7 |
| Correo | Agotar el cupo con registros falsos | Medio | §8 |
| Compradores | Estafa con una publicación falsa | Alto | Fuera del control técnico: reputación, reportes y consejos en la publicación |

El atacante más probable no es un experto: es alguien que quiere juntar números de WhatsApp, inflar su reputación o molestar a un vendedor.

## 2. Cuentas y sesiones

- Supabase Auth guarda las contraseñas y manda los códigos. Nosotros no guardamos ninguna.
- Contraseña de 8 caracteres a 72 **bytes**, el tope de bcrypt. Se compara contra filtraciones conocidas mandando solo los primeros 5 caracteres del hash. Si ese servicio no responde, el registro sigue.
- Correo verificado obligatorio. Códigos de 6 dígitos en vez de links: los filtros de correo abren links y los gastan.
- Cookie `__Host-bas_session`: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`. 32 bytes al azar; en la base solo está su SHA-256. Un valor con otra forma se descarta sin consultar la base.
- Vence a los 30 días sin uso y a los 90 siempre. Lo decide la base, no la fecha de la cookie.
- `/api/my/*` pide sesión antes de llegar a la ruta: un endpoint nuevo nace cerrado.
- La sesión se renueva al ingresar, al verificar y al cambiar la contraseña. Cambiarla cierra todas las demás.
- Mensajes y tiempos iguales exista o no el correo (CTA-A4, A9, A13).
- El destino después de ingresar viaja en `?volver=` y se valida como ruta interna, ya resuelto por el navegador. Nunca una dirección completa, `//` ni `\`.

## 3. Autorización

Dos barreras que no dependen una de la otra:

1. **Servicio:** el usuario sale de la sesión y toda operación se pide «de este dueño».
2. **Base:** RLS con el rol `app_api`, que no la puede saltear.

La clave secreta de Supabase sí saltea RLS. Solo la usan `infra/supabaseAuth` e `infra/storage`; ninguna consulta de datos pasa por ella. La Data API está apagada.

La API no arranca si `DATABASE_URL` entra con un rol que no sea `app_api`, trae parámetros (`sslmode` puede apagar la verificación del certificado) o, fuera de la propia máquina, si falta el certificado contra el que se verifica el servidor.

**Prueba obligatoria por cada endpoint con dueño:** el usuario B pide el recurso de A y recibe 404, y la misma consulta directa a la base como B no devuelve filas.

## 4. Celular del vendedor

- Vive en una tabla aparte que solo lee su dueño. Una consulta de publicaciones no puede traerlo por error.
- El botón apunta a `/p/:shortId/whatsapp`; el servidor responde con la redirección ([ADR-006](adr/006-whatsapp-por-redireccion.md)).
- Límite: 20 por hora y 60 por día por IP. `robots.txt` y `nofollow` para buscadores.
- Los logs guardan que hubo una redirección, no el destino.

**Lo que no se puede evitar:** quien toca el botón ve el número en WhatsApp. El objetivo es que juntar todos sea lento, no imposible.

## 5. Calificaciones

- El link lleva el identificador de la venta y una firma HMAC-SHA256 con una clave del servidor. No se guarda en ningún lado y una filtración de la base no permite fabricar links ([ADR-005](adr/005-link-de-calificacion-firmado.md)).
- La firma se compara en tiempo constante. Firma mala y venta inexistente dan la misma respuesta.
- Todos los controles de `submit_rating` ocurren en una sola transacción.
- `/calificar/*` lleva `Referrer-Policy: no-referrer` y `noindex`. El token se tacha en los logs.

## 6. Fotos

1. Tope de 10 MB, cortado mientras se recibe.
2. Tipo por contenido, no por nombre ni cabecera. Solo JPEG, PNG y WebP. **SVG nunca.**
3. Dimensiones leídas antes de decodificar: máximo 50 megapíxeles.
4. Se vuelve a codificar siempre, sin metadatos. El archivo original no se guarda.
5. Dos procesos a la vez como máximo y 15 segundos por foto.
6. Nombre generado por el servidor. Se sirve con su tipo exacto, `nosniff` y `Content-Security-Policy: default-src 'none'`.

## 7. Entrada y salida

- Zod estricto en cuerpo, ruta y cursor. La búsqueda es la excepción: lee solo los parámetros que conoce e ignora lo inválido (EXP, casos borde).
- Las respuestas públicas pasan por su esquema, y un test revisa que ninguno tenga un campo para celular, correo o claves.
- SQL con parámetros. Los nombres de columna para ordenar salen de una lista fija, nunca del pedido.
- React escapa por defecto. `dangerouslySetInnerHTML` está prohibido por lint.
- Los metadatos OG se insertan con una única función de escape, probada con `"`, `<`, `>`, `&` y `'`.
- Los mensajes de WhatsApp se arman con `encodeURIComponent`.
- Se quitan caracteres de control, invisibles y de dirección de texto (`U+202E` y similares), que sirven para disfrazar nombres o dejarlos en blanco.
- Zod corre con `jitless`: por defecto genera código con `new Function`, que la CSP bloquea.

Cabeceras de todas las respuestas de la app. Un pedido mal formado lo corta antes el servidor HTTP, con un 400 vacío y sin ellas:

```
Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self';
  img-src 'self' blob:; font-src 'self'; connect-src 'self'; manifest-src 'self';
  form-action 'self'; base-uri 'none'; frame-ancestors 'none'
Strict-Transport-Security: max-age=63072000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Cross-Origin-Opener-Policy: same-origin
```

La cámara se abre desde el selector de archivos, que no necesita ese permiso.

**CSRF:** `SameSite=Lax` más `Origin` obligatorio en todo lo que modifica. Ningún `GET` cambia datos de un usuario.

**Logs:** cada pedido anota el patrón de la ruta, nunca la dirección, y de qué red vino, con hash (§8). Antes de escribir, cada línea pasa por un filtro que tacha correos, celulares, sesiones, firmas y claves, estén donde estén. De los errores de Postgres no se guarda `detail`, que trae los valores de la fila.

**Cuerpo:** hasta 64 kB. Las fotos tienen su propio tope (§6).

## 8. Límites de uso

| Acción | Límite | Clave |
|---|---|---|
| Ingresar, fallidos | 5 cada 15 min | Correo + IP |
| Ingresar, fallidos | 30 cada 15 min | IP |
| Registro, reenvío, recuperación | 5 por hora | IP |
| Mandar código | 1 por minuto, 5 por día | Correo |
| Probar código | 5 cada 15 min | Correo + IP |
| Contacto por WhatsApp | 20 por hora, 60 por día | IP |
| Subir fotos | 40 por hora | Usuario |
| Publicar | 10 por día, 50 activas | Usuario |
| Reportar | 10 por día | IP |
| Búsqueda | 120 por minuto | IP |

- Los números viven en `USAGE`, en `limits.ts`. Un test los compara con esta tabla.
- La ventana corre con cada uso: en ningún tramo de esa duración entran más de los permitidos. El 429 dice en `Retry-After` cuántos segundos faltan.
- **«Fallidos»:** el intento se anota antes de probarlo y se borra si salió bien. Anotarlo después dejaría pasar cien a la vez.
- **«IP» es la red:** la IPv4 entera, o los primeros 64 bits de una IPv6. Un proveedor le da esa parte completa a cada casa: contar por dirección no frenaría a nadie. Quienes comparten una IPv4 comparten el límite.
- **Sin una IP válida,** todos comparten una sola cuenta. Esconderla no sirve para esquivar el límite.
- La red se guarda como HMAC-SHA256 con `IP_HASH_SECRET`, recortado a 16 caracteres. Sin secreto alcanzaría con probar todas las IPv4.
- **Se guardan en memoria:** hay un solo proceso. Con más de uno habría que moverlos a la base. Reiniciar los vacía. Cada límite recuerda hasta 10.000 claves; al llenarse olvida la que hace más que no se usa.
- **La IP real** viene de `X-Real-IP`, que el proxy de Railway pisa siempre ([comprobado](adr/003-rol-propio-y-rls.md)). Las demás se pueden falsear. Con otro proxy adelante, como un CDN, traería la IP de ese proxy: habría que volver a elegir.
- **Supabase Auth también limita por IP** y ve la de nuestro servidor. Hay que reenviar la del usuario con `Sb-Forwarded-For` y la clave secreta, y activarlo en el proyecto ([comprobado](adr/003-rol-propio-y-rls.md)). Si no, una sola persona registrándose en masa bloquea a todos ([documentación](https://supabase.com/docs/guides/auth/rate-limits)).

## 9. Riesgos aceptados

| Riesgo | Por qué se acepta | Qué lo limita |
|---|---|---|
| Un vendedor se califica con otra cuenta | Sin verificar identidad no se puede impedir | Una por venta, correo verificado, y cada calificación dice qué se compró |
| Un vendedor infla sus ventas | Las declara él, como pide el producto | Tope de publicaciones; la calificación va primero y con su cantidad |
| Alguien junta celulares de a poco | El contacto sin cuenta es parte del producto | Límites por IP |
| El proyecto de Supabase se pausa | Es el plan gratuito | [`OPERACIONES.md`](OPERACIONES.md) §4 |

## 10. Antes de cada versión

- [ ] `/security-review` sobre los cambios y agente `security-reviewer` sin hallazgos altos.
- [ ] Escaneo de Aikido sin hallazgos altos.
- [ ] Tests de aislamiento de todos los endpoints con dueño en verde.
- [ ] `pnpm audit --prod` sin vulnerabilidades altas.
- [ ] Data API apagada y claves `anon`/`service_role` antiguas deshabilitadas.
- [ ] El bundle del navegador no contiene `supabase`, `sb_` ni la URL del proyecto. Lo verifica `pnpm bundle` en cada PR.
- [ ] Cabeceras verificadas contra el sitio publicado.
- [ ] Una foto con GPS subida y descargada no conserva metadatos.
- [ ] Copia de seguridad restaurada al menos una vez.

## 11. Datos personales

Guardamos nombre, correo y celular, solo para lo que hace falta. La política de privacidad lo dice en palabras simples, y «Borrar mi cuenta» los elimina. Antes de publicar hay que revisar qué exige la ley argentina de datos personales (25.326): `DEC-4`.

Los logs no llevan correo, celular, contraseñas, códigos, cookies ni tokens. La app nunca guarda la IP: en los logs y en los reportes va su HMAC.

**Railway sí la guarda.** Su registro HTTP anota la [dirección pedida y la IP](https://docs.railway.com/cli/logs#http-json-output) de cada visita, 7 días en el plan Hobby. Ahí van a quedar también los links de calificación. Qué hacer se decide antes de `BE-11`.
