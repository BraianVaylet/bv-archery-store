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

## 2026-12-31 · `INF-6` — El contenedor

**Autor:** Claude Code · **Estado:** parcial. Falta cargar las variables en Railway y desplegar

**Decisiones**

- La API lee la web construida al arrancar y la guarda en memoria; cada archivo y cada pantalla es una ruta. El `serveStatic` de Hono busca en el disco lo que pide cada visita; acá lo que no estaba al arrancar no existe. De paso, los logs anotan `/calificar/:token` y no el link.
- El mapa de pantallas pasa a `@bas/shared`: el servidor lo necesita para responder 404 en una dirección inventada (FUN-A4). Dos tests lo comparan con la spec y con las rutas de la web.
- `Cache-Control: no-store` pasa a ser lo normal en toda respuesta, no solo en `/api`. Lo que se puede guardar lo dice.
- La imagen parte de Node 24.24.0, fijado por digest. La versión tiene 24 días y trae arreglos de seguridad; la reconstrucción de la imagen, 12. La alternativa con más de 14 en las dos cosas era 24.23.0, sin esos arreglos.
- `.dockerignore` es una lista de lo que entra, no de lo que queda afuera.
- `/calificar/*` lleva `no-referrer` y `noindex` desde ahora. Se ponen por fuera de `etag()`: en la segunda visita, el 304 pierde las cabeceras propias de la ruta y el navegador se queda con las generales. Lo encontró `security-reviewer`, y vale también para las fotos (`BE-5`).
- Si dos rutas coinciden, el log anota la primera, que es la que responde. Antes, una redirección a WhatsApp habría quedado como visita a la publicación.
- Los ajustes de Railway quedan en una tabla (OPERACIONES §3). `railway.json` deja de leerse el 1 de enero de 2027, y su reemplazo pide un paquete y una herramienta más.

**Desvíos**

- En la máquina del autor no hay Docker. La imagen se construye y se prueba en CI, en un trabajo nuevo. Acá se repitieron sus pasos en una carpeta temporal.
- Se sumó `pnpm sitio <dirección>`, que mira la app desde afuera. Lo usa CI contra el contenedor y sirve después contra la dirección pública.

**Tests:** 57 nuevos, de API, documentos y del verificador. Se rompió el código de 15 formas y los tests lo notaron en 14; la otra mostró que calcular la etiqueta de cada archivo sobraba, y se quitó. Con la misma estructura de la imagen y variables de producción inventadas, la web abrió en un Chromium de celular sin bloqueos de la política de contenido. **Sin probar acá:** la imagen en sí, arrancar sin root y la señal de apagado. Lo hace el trabajo «Contenedor» de CI.

**Deuda**

- Railway anota por su cuenta la dirección y la IP de cada visita, incluidos los links de calificación. Se decide antes de `BE-11`.
- Al desplegar, todavía en `INF-6`: cabeceras desde la dirección pública, si Railway comprime las respuestas de la API, límites detrás de su proxy, y mirar Safari, los íconos y la fuente de respaldo en un celular.

---

## 2026-12-31 · `INF-4` — Configurar Supabase

**Autor:** Claude Code; el autor hizo los pasos del panel y puso las contraseñas · **Estado:** cerrada

**Decisiones**

- La contraseña de `app_api` se cifra antes de mandarla (`pnpm clave-base`). Supabase anota en sus logs cada `alter role` completo, y ahí quedaría en texto. Es lo que hace `\password` de psql, que no está instalado.
- El bucket se crea con una migración y no en el panel: así los dos proyectos son iguales y sale solo al restaurar una copia. Admite WebP y JPEG, lo que genera la API, y hasta 10 MB, el tope de subida que ya existía.
- Las funciones de la base pasan de `search_path = ''` a `pg_catalog, pg_temp`. Con la ruta vacía, quien ejecutara SQL como `app_api` podía crear un tipo `uuid` falso y correr código como el dueño de las tablas, salteando RLS. Lo encontró `security-reviewer`; el ataque quedó como test. Se corrigió en los archivos porque todavía no estaban aplicados en ningún lado.
- `pnpm test:supabase` solo corre si la base dice que es la de desarrollo de ese proyecto. Una lista de proyectos prohibidos falla abierta el día que nadie la actualiza; una marca que falta, no.
- Las migraciones las aplica el conector de Supabase. La alternativa, `supabase db push`, pide otra herramienta y la clave de administración de producción en esta máquina.

**Desvíos**

- Se sumó exigir conexión cifrada, que no estaba en los pasos. La API ya verifica el certificado; esto cubre a cualquier otro programa que use la contraseña.
- El conector anota cada migración con la hora en que la aplica. Se le puso la versión del archivo, después de comprobar que el texto era el mismo.
- `archery-dev` todavía acepta las claves `anon` y `service_role` antiguas. En `archery-prod` ya responden 401.

**Tests:** 26 contra `archery-dev`, por el pooler y con `app_api`: permisos, 40 transacciones de dos personas mezcladas, cuatro carreras, Auth y fotos. Pasaron. Después se agregó el de conexión cifrada y se ajustó el de la Data API, que se conformaba con cualquier error: falta correrlos con las claves. Las dos bases se compararon entre sí —columnas, permisos, políticas, funciones, índices, restricciones y disparadores— y son iguales. En `prod`, el largo y el vencimiento del código y el reenvío de IP los confirmó el autor mirando el panel.

**Deuda**

- Un test de `pnpm test` falló una vez y no quedó anotado cuál. Después pasó en más de doce corridas, seis con la máquina cargada. Sospecha sin confirmar: `scripts/bundle.test.ts`, que borra carpetas temporales. Si vuelve, guardar la salida completa.
- Cómo se modera en `prod` sin dejar su `DATABASE_ADMIN_URL` en `.env`: se define en `BE-13`.

---

## 2026-12-30 · `BE-1` — Límites de uso

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- La ventana corre con cada uso, en lugar de reiniciarse cada tanto. Con una fija, dos tandas pegadas al borde pasan las dos. Cuesta guardar la hora de cada uso: 17 MB con la búsqueda llena.
- Lo que solo cuenta si falla se anota antes y se deshace si salió bien. Al revés, cien contraseñas probadas a la vez pasarían todas.
- En IPv6 se cuenta la red /64, no la dirección: cada casa tiene trillones para rotar.
- Sin una IP válida, todos comparten una cuenta. La alternativa, no limitar, premia a quien la esconde.
- Los límites y los logs ven la red con hash, nunca la IP. El hash lleva secreto porque las IPv4 se pueden probar todas.
- Publicada, la API no arranca sin `CLIENT_IP_HEADER` e `IP_HASH_SECRET`, y rechaza `X-Forwarded-For` y `Forwarded`: son listas, y parte la puede escribir quien pide.
- Las marcas de los filtros comparten la cuenta de la búsqueda.

**Desvíos**

- Se cerró con `SPK-1` abierta. Lo que necesitaba de ahí, qué cabecera trae la IP real, ya está comprobado.

**Tests:** 60 nuevos, de API y de documentos. Se rompió el código de 22 formas: los tests atraparon 20, una no cambia nada y la otra mostró que faltaba un caso, ya agregado. Con el servidor real, 130 pedidos a la vez con otra `X-Forwarded-For` cada uno: pasaron 120. Falta verlo detrás de Railway, en `INF-6`.

**Deuda**

- Al pasar el límite de la búsqueda se ve «Algo salió mal. Probá de nuevo.»: ninguna spec dice qué mostrar. Decide el autor.
- Los logs guardan ahora la red con hash. Sumarlo a la política de privacidad, en `DEC-4`.
- El test de punta a punta `EXP-A9`, de `FE-6`, falló una vez en escritorio: al pasar a dólares, el «Desde» en pesos quedó en la dirección. Después pasó 30 de 30, y no se reprodujo frenando la CPU ni bloqueando la página. Sospecha sin confirmar: el reloj de 300 ms de `useDraft`. Si es eso, también le puede pasar a una persona.

---

## 2026-12-30 · `SPK-1` — Conexión, permisos e IP real

**Autor:** Claude Code; el autor corrió las pruebas con claves · **Estado:** cerrada

**Decisiones**

- La IP del usuario sale de `X-Real-IP`, y a Supabase Auth se le reenvía en `Sb-Forwarded-For`.
- La conexión es la planeada: rol propio, pooler en modo transacción y certificado verificado. El plan B, en modo sesión, se descarta.
- Lo que no necesita clave se probó con los conectores de Supabase y Railway. El rol y el esquema de prueba en `archery-dev` y la función en Railway se borraron al terminar.
- La demora se midió con el pedido de cifrado de Postgres, que se contesta antes de iniciar sesión. Así no hizo falta llevar una clave a Railway.

**Desvíos**

- La cuarta pregunta pedía el tiempo de una transacción. Se midió el de un viaje, y la transacción se estima.

**Fallas encontradas**

- Un test de punta a punta de `UI-4` apretaba Tab antes de que React dibujara la página y falló en CI. Ahora espera.
- El test del ícono de 180 px pasaba los 5 segundos con todos los archivos a la vez: convertía el color en cada una de sus dos millones de muestras. Ahora lo convierte una vez; solo, bajó de 0,7 a 0,3 s.
- La prueba con claves se cortó la primera vez. Lanzaba 150 transacciones juntas por cliente y desde Argentina la cola superaba los 5 segundos que espera el pool. De a 20 pasan. No afecta a la API: en Virginia el viaje es 80 veces más corto.

**Tests:** ninguno nuevo: era código descartable y ya se borró. Antes de correrla con claves se ensayó contra un pooler simulado con PGlite y TLS, también roto a propósito de dos formas, y las detectó.

**Deuda**

- `archery-dev` ya tiene activado el reenvío de IP. Falta en `archery-prod`, en `INF-4`.

---

## 2026-12-30 · `DEC-3` — Región de la base

**Autor:** el autor decide, Claude Code documenta · **Estado:** parcial, falta confirmar la verificación en dos pasos y las contraseñas en el gestor

**Decisiones**

- La base va en Virginia, al lado de la API ([ADR-011](adr/011-base-y-api-en-virginia.md)).
- Los dos proyectos de Supabase quedaron en `us-east-1`, con Postgres 17, y el de Railway está creado. Se comprobó mirándolos, sin cambiar nada.

**Desvíos**

- El plan decía São Paulo. Se eligió sin mirar en qué regiones corre Railway.

**Deuda**

- El 21 de octubre de 2026 Railway tuvo un incidente: se descifraron variables de hasta el 1,85 % de los espacios de trabajo ([informe](https://blog.railway.com/p/incident-report-october-security-incident)). Sigue en el plan. Antes de cargar las claves en `INF-6`, volver a mirar si hubo novedades.

---

## 2026-12-29 · `FE-6` — Filtros

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- En el celular lo elegido vive en la dirección de `/filtros` y pasa a la lista recién al aplicar. Cerrar no tiene nada que deshacer, y esa dirección también se puede compartir.
- Cada toque en esa pantalla reemplaza al anterior en el historial. «Atrás» sale de los filtros; no deshace de a uno. En el panel de escritorio, donde el efecto es inmediato, sí deshace.
- «Ver en dólares» borra el rango. La cuenta del aviso no lo mira, y con él puesto no aparecerían las que se anuncian.
- «Limpiar» deja la búsqueda y el orden: no son filtros.
- «Ambos» no se ofrece en «Mano»: esas publicaciones ya vienen con «Diestro» y con «Zurdo».
- «Desde» y «Hasta» se intercambian recién al salir de los dos. Antes, cambiaría el número que se está por corregir.
- Las marcas van últimas y ordenadas por cantidad. Es la única lista que se baja, y al llegar no mueve a las demás.

**Desvíos**

- El encabezado de Filtros no queda fijo, a diferencia de la maqueta.
- El panel aparece desde 1024 px. Entre 768 y 1023 se usa la pantalla del celular: con el panel quedaría una sola columna de fotos cómoda.

**Fallas encontradas**

- Con el dedo, escribir un precio y tocar enseguida «Ver N publicaciones» perdía el precio. Salir del campo y tocar el botón pasan antes de que React vuelva a dibujar, así que el segundo cambio partía de una dirección vieja. Ahora `useSearch` guarda la última que escribió.
- Un link abierto en la misma pestaña empezaba en el punto donde había quedado la página anterior. Venía de `UI-4`: el enrutador usa la misma clave para toda página recién abierta.

**Tests:** 43 más, 881 en total, y 86 en el navegador. Queda sin probar con marcas y publicaciones reales.

**Deuda**

- El JavaScript inicial quedó en 122,7 kB de 130. `FE-7` tiene que cargarse aparte.

---

## 2026-12-29 · `FE-5` — Explorar

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- La dirección es el único lugar donde vive la búsqueda. Cada cambio toca solo su parámetro y parte de la dirección, no de la búsqueda ya leída: ahí la moneda puede venir puesta por la regla de EXP-A9, y al volver a «Más recientes» quedaría elegida sin que nadie la eligiera.
- Buscar y elegir una categoría se deshacen con «Atrás». Corregir lo ya buscado, no: sería un paso por palabra.
- La lista queda guardada 30 minutos, con todas las páginas que se hayan traído. Es lo que permite volver al mismo punto.
- Mientras llega una búsqueda nueva sigue a la vista la anterior, atenuada. Un esqueleto en cada cambio haría saltar la página.
- La primera tarjeta va destacada según el total, no según lo cargado: si no, «Ver más» correría todo.
- «Ver más» lleva el foco a la primera publicación nueva, salvo que la persona ya esté en otro lado.
- Chrome no corre la tira de categorías si el botón que recibe el foco ya se ve en parte. La corremos nosotros, y solo con teclado: con el dedo, moverla a mitad del toque lo perdería.

**Desvíos**

- Salir del buscador también busca, sin esperar los 300 ms. Si no, tocar el botón de filtros perdía lo escrito.
- Los íconos de las categorías que no están en la maqueta son nuevos.

**Tests:** 41 más, 837 en total, y 73 en el navegador. Ahí se comprueba que «Atrás» vuelve al mismo punto con 40 publicaciones cargadas y que las fotos no mueven nada al llegar.

**Deuda**

- Las fotos se ven recién con `BE-5`. Hasta entonces queda el marco gris.
- Con el orden por precio, las de la otra moneda quedan afuera sin aviso hasta `FE-6`.
- El JavaScript inicial quedó en 119,6 kB de 130: las próximas pantallas públicas tienen que cargarse aparte.

---

## 2026-12-29 · `BE-7` — Búsqueda y filtros

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- El parecido se usa solo en las palabras que ninguna publicación a la venta tiene tal cual. Ningún umbral alcanza por sí solo: «Cartel» y «Carter» son dos marcas y se parecen 0,71; «Shibuia» y «Shibuya», 0,63.
- El umbral es 0,4, elegido por el autor con la tabla de `repositories/typos.test.ts`: encuentra 32 de 33 palabras mal escritas y trae 5 publicaciones de más. Con 0,55 no trae ninguna de más, pero encuentra 22.
- La búsqueda por texto va en una función con permisos elevados. Con RLS, Postgres no usa los índices de texto por más filas que haya. La función devuelve solo identificadores de publicaciones a la venta.
- El cursor guarda la fecha en microsegundos. Con los milisegundos de JavaScript se saltearían publicaciones del mismo instante.
- Un cursor dañado o de otro orden da 400. Ignorarlo empezaría de nuevo y repetiría lo que ya se vio.
- La cuenta de la otra moneda respeta los otros filtros y no mira el rango.
- `createServices(db)` arma todos los servicios: agregar uno no cambia la firma de `createApp`.

**Desvíos**

- Se sumaron dos casos borde a la spec 003: la palabra exacta que no trae parecidas, y la búsqueda solo con símbolos.
- El índice de `disciplines` no se usa, por RLS. Con los volúmenes previstos no hace falta.
- `FE-5` avanzó con un valor provisorio en la parte marcada para el autor. Quedó confirmado al cerrar `FE-6`.

**Tests:** 66 más, 796 en total. Con 1.000 publicaciones se comprueba qué índices usa cada búsqueda, contados por Postgres.

**Deuda**

- El límite de 120 búsquedas por minuto llega con `BE-1`.
- Una publicación con la marca mal escrita hace que esa palabra cuente como conocida, y deja de traer las parecidas.

---

## 2026-12-29 · `BE-2` — Sesiones

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- La API no arranca si `DATABASE_URL` entra con un rol que no sea `app_api`. Con el dueño de las tablas todo andaría igual y RLS no frenaría nada: no habría forma de notarlo.
- Tampoco si la dirección trae parámetros: `pg` les da prioridad sobre la configuración, y `sslmode=no-verify` apagaría la verificación del certificado.
- `/api/my/*` pide sesión en un solo lugar. Un endpoint nuevo ahí nace cerrado, y uno que no existe también da 401.
- `GET /api/session` no borra la cookie si la sesión venció: otra pestaña pudo haber ingresado mientras tanto, y se borraría la nueva.
- Sin sesión no se consulta la base. Tampoco con una cookie que no tiene la forma de las nuestras.
- Si una consulta falla y alguien calla el error, Postgres deshace al confirmar y no avisa. Ahora es un error.
- Un corte de la base a mitad de un pedido cerraba el proceso entero: el pool no escucha las conexiones en uso. Ahora falla solo ese pedido.
- Un 503 también va al log, con su causa.
- Dependencias: `pg` 8.23.1, prevista en `ARQUITECTURA.md` §2, y sus tipos. El protocolo de Postgres no es algo para escribir a mano.

**Desvíos**

- `.env.example` ahora trae una `DATABASE_URL` local, para que `pnpm dev` arranque sin base. Es el único valor de esa lista que apunta a algo que puede no existir.

**Tests:** 39 más, 730 en total. El cliente `pg` se prueba de verdad, contra PGlite detrás de un socket. Se rompió el código a propósito de doce formas y los tests atraparon once; la otra es una segunda defensa ante un corte, que el pool ya cubre. La verificación del certificado se probó una vez a mano, con otra CA y con otro nombre: no se manda ni un dato. No quedó como test porque haría falta subir claves privadas.

**Revisión de seguridad:** hecha por quien escribió el código, con la lista de `security-reviewer`. Sin hallazgos. No reemplaza a una revisión independiente.

**Deuda**

- Sin probar contra Supabase: el rol por el pooler, su certificado y un tope de tiempo por consulta (`SPK-1`).
- Al ingresar hay que cerrar la sesión anterior de ese navegador (`BE-3`).
- `PATCH` y `DELETE /api/account` quedan fuera de `/api/my/*`: tienen que pedir la sesión por su cuenta (`BE-4`).
- `describeOwnership` y el test que recorre las rutas llegan con el primer endpoint con dueño (`BE-5`).

---

## 2026-12-29 · `UI-4` — Navegación y cliente de la API

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- El destino de vuelta se valida después de resolverlo como lo haría el navegador. Comparar el texto deja pasar `/.//otro.com`, que recién al resolver los puntos queda como `//otro.com`.
- Sin red, TanStack Query deja las consultas en pausa y la pantalla carga para siempre. Se cambió para que fallen y digan «Sin conexión».
- Sin reintentos callados: el error se ve enseguida, con «Reintentar».
- Si una consulta responde 401, la sesión se vacía y se pide ingresar. Una acción no lo hace: sacaría a la persona del formulario y perdería lo escrito.
- Una pantalla que no se pudo bajar ofrece recargar: después de una versión nueva, los archivos de la anterior ya no están.
- Son dos `<nav>`, barra y encabezado, y siempre hay uno solo visible. Así el orden del teclado sigue al de la vista.
- Dependencias: `react-router` 8.5.4 y `@tanstack/react-query` 5.108.7, previstas en `ARQUITECTURA.md` §2. De prueba, `@playwright/test` 1.66.0 y `@axe-core/playwright` 4.14.1.

**Desvíos**

- FUN-A10 pide un código en todo error inesperado. Solo lo llevan los de la API: uno del navegador no queda en ningún log, así que el código no serviría para buscarlo.
- Playwright encontró una falla de `UI-2`: con el mouse encima, «Borrar» y los botones de texto bajaban a contraste 4,2. Ahora se oscurecen.

**Tests:** 64 más, 691 en total, y 58 de punta a punta: las 17 pantallas con axe y a 320 px, en celular y escritorio.

**Deuda**

- El JavaScript inicial quedó en 115 kB de 130. Todo lo que no sea Explorar tiene que cargarse aparte, desde `FE-1`.
- El estado 404 de FUN-A4 lo pone el servidor, en `BE-8`.
- «Atrás» se probó con una página larga de mentira; falta con la lista real, en `FE-5`.
- Safari no está probado; la muesca del iPhone tampoco. Va en `INF-6`.

---

## 2026-12-29 · `UI-3` — Diana y logo

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- En la entrada, los controles son cinco radios nativos y los aros son sus `<label>`. Tocar la diana y usar el teclado cambian el mismo valor sin código que los sincronice.
- Los íconos se generan con `pnpm iconos` desde los radios del logo y los tokens. Un test compara cada píxel: si cambia el logo y no el ícono, falla. Sin dependencias nuevas: el PNG se arma con `node:zlib`.
- El ícono de la pantalla de inicio va opaco sobre blanco, porque iOS pinta de negro lo transparente.
- El promedio se redondea en `@bas/shared` y siempre lleva un decimal: «5,0», no «5».

**Desvíos:** `DISENO.md` pedía una variante para fondo oscuro. En la maqueta es la misma que sobre blanco, así que quedaron tres tonos de logo.

**Tests:** 29 nuevos, 627 en total. En el navegador, a 320 px: cada aro elige su puntaje, flechas, foco visible y axe con contraste. axe pide revisar a mano que cada radio tenga dos `<label>`; el nombre lo da `aria-label`, que manda sobre los dos.

**Deuda:** falta ver los íconos en un iPhone y un Android, en `INF-6`.

---

## 2026-12-29 · `UI-2` — Componentes base

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- En curso, el botón usa `aria-disabled` y no `disabled`: deshabilitado perdería el foco. Cancelar su clic también frena el envío con Enter.
- El foco al primer error lo resuelve `Form`, no cada pantalla. Si el foco ya estaba en ese campo, el lector no lo relee: ahí el error se anuncia aparte.
- El contador avisa que sobran caracteres, no corta. Un texto pegado no pierde el final sin aviso.
- `/gallery.html` muestra todos los componentes en desarrollo. axe corre sobre esa página, y `UI-4` la va a usar con Playwright.
- Dependencias de prueba: `@testing-library/user-event` 14.6.15, porque imita el teclado de verdad, y `axe-core` 4.14.1, ya prevista. Ninguna llega al navegador.

**Desvíos**

- `DISENO.md` pedía campos con forma de píldora. En la maqueta solo lo es el buscador; los demás llevan radio 14. Se siguió la maqueta.
- `DISENO.md` pedía radio para los chips de un solo valor, pero `PUB-A13` dice que tocar el elegido lo quita, y un radio no puede. Quedó radio solo donde siempre hay uno elegido.

**Tests:** 46 nuevos, 598 en total. En el navegador, a 360 px: axe con contraste, diálogo con teclado, vuelta del foco y objetivos de 44 px.

**Deuda:** falta escucharlo con un lector de pantalla real, en `REL-1`.

---

## 2026-12-29 · `UI-1` — Tokens y fuentes

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- La paleta, los radios y los tamaños de Tailwind están borrados. Sin eso, `text-gray-500` pinta un gris que nadie midió.
- El foco visible y «reducir movimiento» van fuera de las capas de Tailwind: ninguna clase puede apagarlos.
- Las tablas de `DISENO.md` ahora nombran el token de cada valor, y el test lee de ahí. Un color que se cambia en un solo lado falla.
- Los tamaños van en `rem` y la página sigue el tamaño de letra del sistema. Hoy lo respetan Chrome y Edge.
- Con peso 800, Windows reemplaza la fuente de títulos por Arial Black, 18 % más ancha, hasta que baja la propia. Se nombra Arial Bold al 97 % para que el texto no salte.

**Desvíos:** `pnpm bundle` también rechaza `data:` en los estilos. La CSP los bloquea y en desarrollo no se nota.

**Tests:** 57 nuevos, 552 en total. En el navegador se midieron los tamaños a 320, 375 y 1280 px, el foco sobre `outline-none` y «reducir movimiento».

**Deuda:** la fuente de respaldo se midió en Windows; falta mirarla en un celular, en `INF-6`.

---

## 2026-12-29 · `INF-5` — Esqueleto de la API

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- Los logs se tachan sobre la línea terminada y no campo por campo. Así no importa si un correo vino en un mensaje de error o en un objeto que nadie previó.
- El log anota `/api/rating-links/:token`, no la dirección. Ahí viajan los links de calificación y lo que la gente busca.
- Cada variable de entorno se vuelve obligatoria en la tarea que la usa. Exigirlas todas hoy obligaba a inventar claves para levantar la app.
- `pnpm dev` usa `.env.example` de base: funciona recién clonado. En producción no hay valores por defecto para lo que importa.
- Un cuerpo JSON de más de 64 kB se corta. No estaba en los documentos; ninguna publicación llega a 20.

**Tests:** 51 nuevos, 495 en total. Además se levantó el servidor real y se probaron cabeceras, origen ajeno, señal de apagado y error fuera de un pedido.

**Deuda:** la señal se probó emitiéndola dentro del proceso, porque Windows no la entrega. Se confirma en el contenedor, en `INF-6`. El log todavía no lleva la IP con hash: depende de `SPK-1` y quedó anotado en `BE-1`.

---

## 2026-12-29 · `INF-3` — Migraciones y banco de pruebas

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- Los tests aplican las migraciones con un rol que imita al `postgres` de Supabase: crea roles y saltea RLS, pero no es superusuario. Con uno, un permiso faltante recién aparecería al desplegar.
- Los errores de negocio salen de la base con SQLSTATE `BAS01` y el código de la API como mensaje. Nadie tiene que interpretar un texto.
- «Vendida» y «tiene una venta vigente» se controlan juntas al confirmar. Sin eso, un repositorio podía reabrir una publicación calificada salteando la venta.
- Eliminar borra el celular y las fotos desde un trigger. No depende de que la API se acuerde.
- El último uso de una sesión se anota como mucho una vez por hora, para no escribir en cada pedido.

**Desvíos**

- Una publicación oculta tampoco se puede marcar vendida ni volver a publicar. La spec 008 dice «puede borrarla, no editarla» y se tomó literal.
- Si un link de calificación está usado y además es propio, se informa «usado». CAL-A5 y CAL-A11 no decían cuál gana.
- [`MODELO_DE_DATOS.md`](MODELO_DE_DATOS.md) ya no repite el SQL: manda el de las migraciones.

**Tests:** 121 nuevos, 444 en total. Corrieron en Postgres 19 y 17. Se rompieron 11 reglas a propósito, una por vez, y las 11 hicieron fallar algún test. Dos transacciones a la vez no se pueden probar con PGlite.

**Deuda**

- Falta definir quién crea el perfil al registrarse (`BE-3`) y la función que limpia fotos sin publicar (`BE-5`).
- El adaptador de `pg` llega con la primera ruta que use la base (`BE-2`).
- La revisión de seguridad la hizo la misma sesión que escribió el código, con la lista de `security-reviewer`. Conviene una aparte antes de `INF-4`.

---

## 2026-12-29 · `SH-5` — Esquemas compartidos

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- El largo se cuenta por carácter y no con `length`. Un título de tres emojis mide 6 para JavaScript y 3 para Postgres: pasaba la validación y explotaba en la base.
- Las entradas rechazan campos desconocidos; las salidas los descartan. Si un repositorio trae de más un celular, se pierde en el camino en lugar de salir. Un test recorre todas las respuestas públicas buscando campos privados, y las nuevas entran solas.
- Editar manda la publicación completa, con las mismas reglas que crear. Con un cuerpo parcial había que distinguir «no lo toqué» de «lo borré» en cada opcional.
- La búsqueda no usa Zod: nunca da error y Explorar, que es la portada, no paga su peso. Los esquemas suman unos 30 kB comprimidos y van en una entrada aparte, para las pantallas con formularios.
- El año máximo depende de la fecha, así que el esquema de una publicación recibe la hora. El paquete sigue sin reloj.

**Desvíos**

- [`SEGURIDAD.md`](SEGURIDAD.md) §7 pedía validación estricta también en la búsqueda; contradecía la spec 003, que pide ignorar lo inválido. Manda la spec.
- Los reportes van en `BE-13` con sus motivos, y la forma del cursor en `BE-7`.

**Tests:** 164 nuevos, 323 en total. El paquete armado para el navegador corrió con la generación de código prohibida, como con la CSP.

**Deuda:** los emojis compuestos, como 👨‍👩‍👧, se separan, porque el carácter que los une es invisible.

---

## 2026-12-29 · `SH-4` — Mensajes de WhatsApp y direcciones

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- Una publicación llamada «WhatsApp» va sin slug: `/p/:shortId/whatsapp` es la redirección al vendedor y el título no puede ocupar ese lugar.
- Un título sin letras latinas también va sin slug. La publicación se busca por `shortId`; el resto de la dirección es decorativo.
- Un emoji cortado a la mitad se reemplaza antes de codificar. Sin eso, `encodeURIComponent` tira un error y el botón no funciona.

**Tests:** 19 nuevos, 159 en total.

---

## 2026-12-29 · `SH-3` — Precios y fechas

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- Leer un precio es estricto. `350.00` se rechaza en lugar de leerse como 35.000: publicar cien veces el precio es peor que pedirlo de nuevo. Los puntos de miles que se acomodan mientras se escribe son del campo del formulario (`FE-4`), no de esta función.
- Si el texto pegado trae la moneda, se devuelve, para que el formulario pueda cambiar el selector.
- El día cambia a la medianoche de Argentina, sin importar dónde corra el servidor o el navegador.
- Una fecha apenas futura, por un reloj desfasado, se muestra como «Hoy».

**Tests:** 40 nuevos, 140 en total. Los de fechas corrieron también con la máquina en hora de Tokio.

---

## 2026-12-29 · `SH-2` — Celular argentino

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- Sin código de área se rechaza. Completarlo con la provincia puede mandar a los compradores al WhatsApp de otra persona.
- El 15 se busca según el largo del código de área, no por la primera aparición. No hizo falta una lista de códigos: con 12 dígitos, las posiciones posibles no se confunden entre sí.
- Se quitan los caracteres invisibles: WhatsApp los agrega al copiar un número desde un contacto.

**Desvíos:** la spec 002 pedía rechazar los teléfonos fijos. En Argentina tienen la misma forma que un celular, así que se aceptan y la spec lo dice.

**Tests:** 33 nuevos, 100 en total.

**Deuda:** un fijo publicado por error deja un botón de WhatsApp que no lleva a nadie. Dependabot ya no propone otra versión mayor de los tipos de Node que la que corre la app.

---

## 2026-12-29 · `SH-1` — Catálogos, límites y errores

**Autor:** Claude Code · **Estado:** cerrada

**Decisiones**

- Un catálogo es un objeto de código a texto. De ahí salen el tipo, la lista para validar y el orden en pantalla, sin repetir nada.
- Un test compara catálogos y errores con las tablas de [`FUNCIONAL.md`](FUNCIONAL.md) §5 y [`API.md`](API.md) §6. Cambiar uno sin el otro hace fallar el gate.
- Los errores cuyo texto depende de la pantalla llevan `null`: el tipo obliga a resolverlo donde se usan.
- `10 MB` son 10 × 1024 × 1024 bytes, el valor más permisivo de los dos posibles.

**Desvíos:** los límites de uso por IP y correo quedan para `BE-1`, donde se decide su forma. Los motivos de reporte esperan a `DEC-5`, así que sus tablas pasan de `INF-3` a `BE-13`.

**Tests:** 9 nuevos, 67 en total.

---

## 2026-12-29 · `INF-2` — CI y seguridad del repositorio

**Autor:** Claude Code · **Estado:** parcial

**Decisiones**

- El CI no usa secretos y solo puede leer. El repositorio es público y cualquiera puede abrir un PR.
- La revisión de dependencias va en un trabajo aparte: una vulnerabilidad recién publicada pone eso en rojo, no el gate de un PR que no la causó.
- `pnpm bundle` mide solo lo que baja la primera pantalla. También busca rastros de Supabase en todo lo construido, como segunda barrera del control de capas. El nombre suelto se admite, porque lo va a citar la política de privacidad.
- Los arreglos de seguridad urgentes chocan con la espera de 14 días. La excepción es manual y con versión exacta: [`OPERACIONES.md`](OPERACIONES.md) §8.

**Desvíos:** el PR de `INF-1` estaba apilado sobre el de documentación y se unió a esa rama cuando ya había pasado a `main`. `INF-1` llega a `main` con este PR. Desde ahora cada PR sale de `main`.

**Tests:** 9 del control del bundle. El workflow corrió en GitHub, en verde: 33 segundos el gate y 12 la revisión de dependencias.

**Deuda:** faltan los ajustes del repositorio, que hace el autor. Hasta entonces, un PR en rojo se puede unir igual.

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
