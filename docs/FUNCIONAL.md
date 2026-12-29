# Documento funcional

Qué hace la plataforma, para quién y con qué reglas. El detalle verificable de cada función está en [`specs/`](../specs/README.md); este documento da la visión completa.

---

## 1. Qué es

Plataforma web para comprar y vender equipo de tiro con arco en Argentina, de arquero a arquero. El vendedor publica, el comprador filtra y la conversación sigue por WhatsApp.

**La plataforma no interviene en la operación:** no cobra, no envía y no guarda pagos. Su trabajo es que el equipo correcto aparezca rápido y que se pueda saber si el vendedor es confiable.

## 2. Para quién

| Rol | Tiene cuenta | Qué hace |
|---|---|---|
| **Visitante** | No | Explora, filtra, abre publicaciones, escribe por WhatsApp, comparte |
| **Vendedor** | Sí | Todo lo anterior, más publicar y administrar sus publicaciones |
| **Comprador que califica** | Sí | Entra con el link que le mandó el vendedor y deja una calificación |
| **Moderador** (el autor) | Fuera de la app | Oculta publicaciones reportadas con un comando |

No hay tipos de cuenta: cualquier persona con cuenta puede vender y calificar.

## 3. Qué se puede hacer

| Función | Spec |
|---|---|
| Crear cuenta, ingresar, recuperar la contraseña, borrar la cuenta | [001](../specs/001-cuenta/spec.md) |
| Publicar un artículo con fotos, datos obligatorios y opcionales | [002](../specs/002-publicar/spec.md) |
| Buscar, filtrar y ordenar publicaciones | [003](../specs/003-explorar/spec.md) |
| Ver una publicación, escribir por WhatsApp y compartirla | [004](../specs/004-publicacion/spec.md) |
| Editar, borrar, marcar vendida y volver a publicar | [005](../specs/005-mis-ventas/spec.md) |
| Calificar a un vendedor con el link de una venta | [006](../specs/006-calificaciones/spec.md) |
| Ver la reputación y las publicaciones de un vendedor | [007](../specs/007-perfil-vendedor/spec.md) |
| Reportar una publicación y ocultarla | [008](../specs/008-moderacion/spec.md) |
| Preguntas públicas en la publicación (después de la v1) | [009](../specs/009-preguntas/spec.md) |

## 4. Recorridos principales

**Vender**
1. Toca «Vender». Si no ingresó, ingresa o crea la cuenta y vuelve al formulario.
2. Paso 1, obligatorio: fotos, título, descripción, precio con moneda, ubicación y celular.
3. Paso 2, opcional: categoría, disciplinas, estado, mano, marca, modelo, año y otros datos.
4. Publica y comparte el link por WhatsApp.

**Comprar**
1. Entra, busca o filtra.
2. Abre la publicación y mira fotos, ficha y reputación del vendedor.
3. Toca «Escribir por WhatsApp»: se abre el chat con un mensaje ya escrito.

**Cerrar la venta y calificar**
1. El vendedor entra a «Mis ventas» y toca «Marcar vendida».
2. Aparece «Pedir calificación»: abre WhatsApp con el link para el comprador.
3. El comprador abre el link, ingresa con su correo y califica del 1 al 5, con comentario opcional.
4. La calificación queda visible en el perfil del vendedor y en todas sus publicaciones.

## 5. Datos de una publicación

### Obligatorios

| Campo | Regla |
|---|---|
| Fotos | De 1 a 4. La primera es la portada |
| Título | De 5 a 60 caracteres |
| Descripción | De 10 a 2.000 caracteres |
| Precio | Entero mayor que 0, en **pesos argentinos** o **dólares** |
| Ubicación | Provincia (lista) y localidad (texto) |
| Celular | Número argentino con WhatsApp |

### Opcionales, alimentan los filtros

| Campo | Valores |
|---|---|
| **Categoría** (una) | Arcos · Flechas · Miras · Scopes · Estabilizadores · Disparadores · Rest · Bolsos · Accesorios para arcos compuestos · Accesorios para arcos · Accesorios para el arquero · Pesos · Otros |
| **Disciplina** (una o varias) | Compuesto Libre · Compuesto Cazador · Raso · Recurvo · Tradicional · Longbow |
| **Estado** (uno) | Nuevo · Como nuevo · Usado |
| **Mano** (una) | Diestro · Zurdo · Ambos |
| **Marca** | Texto, con sugerencias |

### Opcionales, solo se muestran

Modelo, año y hasta 6 datos libres con nombre y valor: material, color, potencia, apertura, talle.

La disciplina admite varias porque una mira o un carcaj sirven para más de una. El resto de las listas admite un solo valor.

## 6. Estados de una publicación

```
             Marcar vendida
  ┌────────┐ ─────────────► ┌─────────┐
  │ activa │                │ vendida │
  └────────┘ ◄───────────── └─────────┘
      │      Volver a publicar   │
      │      (solo sin           │
      │       calificación)      │
      └────────► eliminada ◄─────┘
```

| Estado | En Explorar | Con el link directo | WhatsApp |
|---|---|---|---|
| Activa | Sí | Sí | Sí |
| Vendida | No | Sí, con la marca «Vendida» | No |
| Eliminada | No | «Esta publicación ya no está» | No |
| Oculta por moderación | No | «Esta publicación ya no está» | No |

«Oculta» no es un estado del ciclo: es una marca aparte que solo pone o saca el moderador.

## 7. Reputación del vendedor

Se muestra en cada publicación y en su perfil:

| Dato | Cómo se calcula |
|---|---|
| **Calificación** | Promedio de sus calificaciones, con un decimal: «4,9». Sin calificaciones: «Sin calificaciones todavía» |
| **Ventas** | Publicaciones marcadas como vendidas y no anuladas. Borrar una vendida no la descuenta |
| **Publicaciones** | Activas + ventas. Así nunca es menor que las ventas |

Las ventas las declara el vendedor, así que pueden inflarse. Por eso la calificación, que depende de otra persona, siempre se muestra primero y con la cantidad al lado. Ver [`SEGURIDAD.md`](SEGURIDAD.md) §9.

## 8. Reglas que cruzan varias pantallas

- **Precio en dos monedas.** No se convierte. Filtrar por rango u ordenar por precio obliga a elegir una moneda; si no se eligió, son pesos. La pantalla avisa cuántas publicaciones quedaron afuera por estar en la otra.
- **Mano «Ambos».** Aparece tanto al filtrar «Diestro» como «Zurdo».
- **Datos opcionales vacíos.** Una publicación sin disciplina no aparece al filtrar por disciplina. El paso 2 del formulario lo explica.
- **Celular.** Nunca se muestra escrito. Solo se usa para abrir WhatsApp.
- **Nombre visible.** En las calificaciones, el comprador figura como «Carla M.».

## 9. Fuera de alcance de la v1

Pagos y envíos · chat propio · preguntas públicas (spec 009) · favoritos y alertas · conversión de moneda · notificaciones push · ingreso con Google · tema oscuro · app en las tiendas · subastas o permutas · panel de administración web.

## 10. Glosario

| Término | Significado | En el código |
|---|---|---|
| Publicación | Un artículo en venta | `listing` |
| Venta | Registro que nace al marcar vendida | `sale` |
| Link de calificación | Link único de una venta | `rating link` |
| Calificación | Puntaje de 1 a 5 con comentario opcional | `rating` |
| Rest | Apoyaflecha | `rests` |
| Scope | Lente o visor de la mira de compuesto | `scopes` |
| Disparador | Suelta mecánica | `releases` |
| Raso | Disciplina *barebow* | `barebow` |
