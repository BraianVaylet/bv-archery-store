# 004 — Las fotos entran y salen por la API

**Contexto.** Las fotos de celular traen ubicación GPS, pesan varios megas y pueden ser un archivo malicioso. El plan gratuito da 1 GB de espacio y 5 GB de transferencia por mes.

**Decisión.** Las fotos se suben a la API, que las decodifica y las vuelve a codificar sin metadatos. El bucket es privado. Se sirven por `/media/…` con caché de un año en el navegador y una copia en el disco del servidor.

**Alternativas**

- **Subida directa con URL firmada.** Ahorra trabajo al servidor, pero el archivo original queda guardado, con su GPS, hasta que alguien lo procese.
- **Bucket público.** Más simple y con CDN, pero cada visita consume transferencia de Supabase, y la foto de una publicación borrada sigue accesible con su dirección.

**Consecuencias.** El servidor usa memoria al procesar: se limita a dos fotos a la vez. La copia en disco se pierde en cada despliegue y se rearma sola. La política de contenido queda en `img-src 'self'`.

**Límite honesto:** una foto ya vista puede seguir en la caché del navegador de quien la vio, aunque se borre la publicación.
