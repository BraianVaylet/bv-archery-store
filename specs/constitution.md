# Constitución

Principios no negociables del proyecto. Toda spec, tarea y PR se verifica contra estos artículos. Se enmienda solo con una decisión explícita del autor, registrada al final y en [`docs/BITACORA.md`](../docs/BITACORA.md).

## Artículo I — Primero el celular

Cada pantalla se diseña y se prueba primero a 360 px, con una mano. El escritorio se adapta después. Si algo no funciona bien en el celular, no entra.

## Artículo II — La seguridad no se negocia

1. **Denegar por defecto.** Lo que no está permitido explícitamente se rechaza, en la API y en la base.
2. **Dos barreras independientes.** La API autoriza cada operación y la base la vuelve a verificar con RLS. Que falle una no alcanza para filtrar ni modificar datos.
3. **La identidad sale de la sesión.** Nunca de un `userId` que venga en el body, la query o la ruta.
4. **Toda entrada es hostil.** Pasa por un esquema Zod `.strict()` antes de tocar lógica o base. Las fotos se decodifican y se vuelven a codificar.
5. **SQL siempre parametrizado.** Sin concatenación, sin excepciones.
6. **El celular del vendedor no se entrega en masa.** No aparece en ningún JSON, HTML ni log. Única excepción: su propio dueño, al publicar o editar.
7. **Sin secretos en el repo ni en el bundle.** El repositorio es público.
8. **Ninguna regla de acceso sin test** del caso permitido y del denegado.

## Artículo III — El navegador solo habla con nuestra API

Un solo origen. El navegador no conoce la URL ni las claves de Supabase. La Data API de Supabase está apagada.

## Artículo IV — La confianza se gana con ventas reales

Solo califica quien recibió el link de una venta concreta, con cuenta verificada, una vez. Los números de un vendedor se calculan desde los datos: nadie los edita a mano, tampoco el vendedor.

## Artículo V — Las reglas de negocio viven en un lugar

Catálogos, límites, validaciones y formatos están en `@bas/shared`, puros y sin I/O. Cliente y servidor importan lo mismo. Un test verifica que las restricciones de la base coincidan.

## Artículo VI — Tests primero

1. Todo código con comportamiento nace de un test que falla por la razón correcta: rojo, verde, refactor.
2. Un bug se corrige escribiendo primero el test que lo reproduce.
3. Excepciones: estilos puros, assets y configuración sin lógica.
4. Los tests nunca corren contra el proyecto de producción.

## Artículo VII — Nada avanza con el gate roto

`pnpm lint && pnpm typecheck && pnpm test` en verde es condición para cerrar cualquier tarea, en local y en CI.

## Artículo VIII — Dependencias mínimas

Sin ORM, sin librerías de componentes ni de íconos. Cada dependencia nueva se justifica en la bitácora: qué aporta, por qué no se hace a mano, qué riesgo suma. Versión exacta y con al menos 14 días publicada.

## Artículo IX — Accesible y claro

WCAG 2.2 AA. Objetivos táctiles de 44 px como mínimo. Nada se comunica solo con color. Toda pantalla define sus estados de carga, vacío y error.

## Artículo X — Idioma

Interfaz en español rioplatense con voseo. Precios, números y fechas en formato `es-AR`. Los textos de las specs son literales: no se parafrasean.

## Historial de enmiendas

- **v1** (2026-12-29): versión inicial.
