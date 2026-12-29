# Spec 002 — Publicar

> **Estado:** lista. **Diseño:** [`Publicar`](../../docs/diseno/mockups/Publicar.dc.html), [`PublicarDetalles`](../../docs/diseno/mockups/PublicarDetalles.dc.html), [`Publicada`](../../docs/diseno/mockups/Publicada.dc.html), [`EscVender`](../../docs/diseno/mockups/EscVender.dc.html). Cambios respecto de la maqueta: [`DISENO.md`](../../docs/DISENO.md) §6.

## Por qué

Publicar tiene que ser rápido desde el celular y dar los datos justos para que el comprador filtre. Por eso lo obligatorio va primero y lo opcional explica para qué sirve.

## Historias

- **US1** — Como vendedor, quiero publicar en un par de minutos desde el celular.
- **US2** — Como vendedor, quiero cargar datos extra para que me encuentren.
- **US3** — Como vendedor, quiero compartir la publicación apenas sale.

## Criterios de aceptación

### Paso 1, obligatorio

- **PUB-A1** — En el celular son dos pasos, «1 de 2» y «2 de 2». En escritorio, una sola página con las mismas secciones.
- **PUB-A2** — **Fotos:** de 1 a 4, desde la cámara o la galería. Contador «3 de 4». Con 4 desaparece «Agregar fotos».
- **PUB-A3** — La primera foto es la portada, con la etiqueta «Portada». Se puede elegir otra portada, reordenar y quitar, también con teclado.
- **PUB-A4** — Cada foto muestra su progreso. Si una falla: «No pudimos subir esta foto», con «Reintentar» solo para esa.
- **PUB-A5** — Se aceptan JPEG, PNG y WebP de hasta 10 MB. Otro formato: «Usá una foto JPG, PNG o WebP.».
- **PUB-A6** — **Título:** 5 a 60 caracteres. Ayuda: «Qué es, marca y modelo. Te quedan N caracteres.».
- **PUB-A7** — **Descripción:** 10 a 2.000 caracteres. Texto plano; los saltos de línea se respetan y los links no se vuelven clicables.
- **PUB-A8** — **Precio:** selector «$ Pesos» / «US$ Dólares», pesos por defecto. Entero de 1 a 999.999.999, con separador de miles mientras se escribe.
- **PUB-A9** — **Ubicación:** provincia (las 23 y CABA) y localidad de 2 a 60 caracteres.
- **PUB-A10** — **Celular:** se acepta escrito como lo escribe la gente (`0291 15 456-7890`, `+54 9 291 4567890`) y se guarda normalizado. Ayuda: «Los compradores te escriben a este número por WhatsApp. No se muestra en la publicación.».
- **PUB-A11** — El celular se completa solo con el de la última publicación.

### Paso 2, opcional

- **PUB-A12** — Título «Más datos, más fácil de encontrar». Una diana se completa a medida que se cargan datos, con el texto «N de 7 datos. Son opcionales y alimentan los filtros.». Los 7 son categoría, disciplina, estado, mano, marca, modelo y año.
- **PUB-A13** — Categoría, estado y mano admiten un valor; tocar el elegido lo quita. Disciplina admite varios. Valores en [`FUNCIONAL.md`](../../docs/FUNCIONAL.md) §5.
- **PUB-A14** — Marca (hasta 40) sugiere las ya usadas. Modelo hasta 60. Año entre 1950 y el próximo.
- **PUB-A15** — «Agregar otro dato» suma pares nombre y valor (30 y 60 caracteres), hasta 6. Sugiere Material, Color, Potencia, Apertura y Talle.
- **PUB-A16** — Se puede publicar sin completar nada del paso 2.

### Publicar

- **PUB-A17** — Al publicar se ve «Publicada», con «Compartir por WhatsApp», «Ver publicación» y «Vender otra cosa».
- **PUB-A18** — La publicación aparece en Explorar de inmediato.
- **PUB-A19** — Un doble toque o un reintento por mala señal no crea dos publicaciones.
- **PUB-A20** — Volver del paso 2 al 1, o recargar, conserva lo escrito en ese dispositivo hasta publicar o descartar. El celular no se guarda en el borrador.

### Límites

- **PUB-A21** — Hasta 10 publicaciones nuevas por día: «Llegaste al límite de publicaciones por hoy.». Hasta 50 activas por cuenta: «Tenés 50 publicaciones activas. Marcá vendida o borrá alguna.».

## Casos borde

- Foto con ubicación GPS: se elimina siempre, junto con el resto de los metadatos.
- Foto rotada por la cámara: se guarda derecha.
- Archivo que dice ser una imagen y no lo es: se rechaza.
- Imagen chica en bytes y enorme en píxeles: se rechaza antes de decodificarla.
- Foto HEIC de iPhone: el selector pide JPG y Safari la convierte. Si llega HEIC igual, aplica PUB-A5.
- Fotos subidas sin publicar: se borran a las 24 horas.
- Precio 0 o «a convenir»: no se permite.
- Celular de otro país, incompleto o sin código de área: «Revisá el celular: código de área y número, sin 0 ni 15.».
- Teléfono fijo: se acepta, porque en Argentina tiene la misma forma que un celular y no hay cómo distinguirlos por el número.
- Un enlace en el título: se rechaza.

## Fuera de alcance

Video, borradores en el servidor, publicar varias unidades, vencimiento automático.
