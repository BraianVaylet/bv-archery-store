# Spec 003 — Explorar

> **Estado:** lista. **Diseño:** [`Main`](../../docs/diseno/mockups/Main.dc.html), [`Filtros`](../../docs/diseno/mockups/Filtros.dc.html), [`EscExplorar`](../../docs/diseno/mockups/EscExplorar.dc.html).

## Por qué

Es la pantalla de entrada. Un arquero sabe lo que busca («mira para compuesto, usada, en pesos»): tiene que llegar en segundos.

## Historias

- **US1** — Como comprador, quiero ver lo último publicado.
- **US2** — Como comprador, quiero filtrar por lo que me sirve.
- **US3** — Como comprador, quiero mandarle a un amigo una búsqueda ya filtrada.

## Criterios de aceptación

### Lista

- **EXP-A1** — Muestra las publicaciones activas, de la más nueva a la más vieja. Cada tarjeta lleva portada, precio, título, estado y localidad.
- **EXP-A2** — Se cargan de a 20. «Ver más» trae las siguientes, sin repetidos ni salteos aunque se publique algo en el medio.
- **EXP-A3** — Arriba de la lista dice «N publicaciones» o «1 publicación», y se anuncia al cambiar.

### Buscar

- **EXP-A4** — Busca en título, marca, modelo, descripción y localidad, sin distinguir mayúsculas ni acentos.
- **EXP-A5** — Tolera un error de tipeo en marca y título: «Shibuia» encuentra «Shibuya».
- **EXP-A6** — Espera 300 ms sin teclear antes de consultar. Una respuesta vieja nunca pisa a una nueva.

### Filtrar

- **EXP-A7** — Filtros: categoría, disciplina, estado, mano, precio con moneda, marca y provincia. Varios valores de un filtro se suman (uno u otro); entre filtros se combinan (uno y otro).
- **EXP-A8** — Filtrar «Diestro» o «Zurdo» incluye las de «Ambos».
- **EXP-A9** — Usar «Desde» o «Hasta» fija una moneda, pesos si no se eligió. Se avisa: «N publicaciones en dólares quedaron afuera», con un toque para cambiar.
- **EXP-A10** — Marca ofrece solo las que tienen publicaciones activas, sin duplicar por mayúsculas o acentos.
- **EXP-A11** — En el celular los filtros son una pantalla. El botón dice «Ver N publicaciones» y se actualiza al tocar. En escritorio son un panel lateral con efecto inmediato.
- **EXP-A12** — La tira de categorías de la portada es un atajo del mismo filtro y queda sincronizada.
- **EXP-A13** — El botón de filtros indica cuántos hay activos. «Limpiar» los quita todos.
- **EXP-A14** — Los filtros, la búsqueda y el orden viven en la dirección de la página: se comparten y sobreviven a una recarga.

### Ordenar

- **EXP-A15** — «Más recientes» (por defecto), «Menor precio», «Mayor precio». Los de precio aplican la regla de moneda de EXP-A9.

### Vacío

- **EXP-A16** — Sin resultados: «No hay publicaciones con esa búsqueda. Probá con otra palabra o mirá todas las categorías.», con «Ver todo».
- **EXP-A17** — Sin ninguna publicación en el sitio: «Todavía no hay publicaciones. Sé el primero en vender.», con «Vender».

## Casos borde

- «Desde» mayor que «Hasta»: se intercambian.
- Filtro inválido o desconocido en la dirección: se ignora, sin error.
- Búsqueda con comillas, `%`, `:` o `&`: se trata como texto.
- Búsqueda de más de 80 caracteres: se recorta.
- Una palabra que alguna publicación a la venta tiene tal cual no trae las parecidas: «arco» no muestra «marco» y «Cartel» no muestra «Carter».
- Búsqueda solo con símbolos o palabras vacías («%», «de»): sin resultados.
- Una publicación se vende mientras se ve la lista: al abrirla aparece como vendida.

## Fuera de alcance

Guardar búsquedas, alertas, distancia en kilómetros, mapa.
