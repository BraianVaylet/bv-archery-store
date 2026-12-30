# 011 — La base y la API en Virginia

**Contexto.** El plan ponía la base en São Paulo, cerca de los usuarios. Railway no tiene región en Sudamérica ([documentación](https://docs.railway.com/reference/regions)). El navegador nunca habla con la base: solo la API.

**Decisión.** Los dos proyectos de Supabase en `us-east-1` y el servicio de Railway en US East, los dos en Virginia.

**Alternativas**

| Opción | A favor | En contra |
|---|---|---|
| Base en São Paulo, API en Virginia | Ninguna para el usuario | Unos [114 ms](https://www.economize.cloud/resources/aws/latency/sa-east-1-vs-us-east-1/) por viaje. Una búsqueda hace cinco dentro de su transacción: cerca de 0,6 s |
| Todo en São Paulo | La menor demora | Railway no tiene región ahí y Fly.io [ya no acepta aplicaciones nuevas](https://docs.fly.io/reference/regions) |
| **Todo en Virginia** | Un solo viaje largo por pedido, del navegador a la API | Los datos quedan en Estados Unidos |

**Consecuencias.** La región de un proyecto de Supabase no se cambia: mudarse es migrar a otro. La política de privacidad tiene que decir dónde están los datos (`DEC-4`).

**Demora medida en `SPK-1`** (2026-12-30, medianas):

| Trayecto | Un viaje |
|---|---|
| Railway en Virginia → pooler | 2 ms |
| Railway en San Francisco → pooler | 65 ms |
| Argentina → pooler | 169 ms |
| Argentina → API en Railway, con la conexión abierta | 173 ms |

Los cinco viajes de una búsqueda suman unos 10 ms desde Virginia y unos 325 ms desde San Francisco. **Railway elige San Francisco si nadie le dice otra cosa:** la región se fija a mano, `us-east4-eqdc4a`. Desde Argentina, una transacción de cuatro viajes tardó 690 ms: sin los viajes quedan 17. En Virginia serían unos 25 ms, estimados: no se midió ahí para no llevar una clave a Railway.
