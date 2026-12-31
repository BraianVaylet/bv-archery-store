# Pruebas

## 1. Qué se prueba y dónde

| Nivel | Herramienta | Qué cubre | Cuándo corre |
|---|---|---|---|
| Dominio | Vitest | `@bas/shared`: celular, precios, esquemas, mensajes | Siempre |
| Base | Vitest + PGlite | Migraciones, RLS, funciones, triggers, búsqueda | Siempre |
| API | Vitest + `app.request()` de Hono + PGlite | Contrato, autorización, límites, errores | Siempre |
| Interfaz | Vitest + Testing Library | Formularios, estados, accesibilidad por rol | Siempre |
| Punta a punta | Playwright, celular y escritorio, con axe | Recorridos de [`FUNCIONAL.md`](FUNCIONAL.md) §4 | CI |
| Contenedor | Docker y `pnpm sitio` | Que la imagen arranque sin root, sirva la web, tenga las cabeceras y se apague bien | CI |
| Contra Supabase real | Vitest, proyecto de desarrollo | Auth, Storage, pooler y carreras entre dos conexiones | A mano, antes de cada versión |

**PGlite** es Postgres compilado para correr dentro de Node. Permite probar RLS de verdad sin Docker, que no está instalado en tu máquina ([ADR-009](adr/009-tests-con-pglite.md)).

**Lo que PGlite no prueba:** el pooler, los roles propios de Supabase, Auth, Storage y dos transacciones a la vez, porque usa una sola conexión. Por eso existe el último nivel.

**El cliente `pg`** se prueba aparte, contra PGlite detrás de un socket (`test/wire.ts`): confirmar, deshacer, cortes de conexión y cifrado. No devuelven todo igual: un `count(*)` es texto en `pg` y número en PGlite. En las consultas, convertirlo con `::int`.

**Nunca corre contra producción.** Las tres direcciones de `.env` tienen que ser del mismo proyecto, y su base tiene que decir que es la de desarrollo de ese proyecto ([`OPERACIONES.md`](OPERACIONES.md) §9). Es al revés de una lista de proyectos prohibidos: si alguien se olvida de marcar, no corre.

## 2. Reglas

- El nombre del test empieza con el ID del criterio: `it('MIS-A13: no se puede reabrir una venta calificada')`.
- Reloj y azar se inyectan. Ningún test depende de la hora ni espera con `sleep`.
- Supabase Auth, Storage y el servicio de contraseñas filtradas se reemplazan en el borde (`infra/`). La base **no** se reemplaza nunca.
- Interfaz: se busca por rol y nombre accesible. `data-testid` solo si no hay otra forma.
- jsdom no implementa `<dialog>` ni calcula estilos: el foco real y el contraste se prueban con Playwright, en `e2e/`.
- Una pantalla nueva se suma a la lista de `e2e/navegacion.spec.ts`: axe y 320 px sin scroll horizontal.
- Datos con fábricas (`buildListing({ status: 'sold' })`), sin nombres ni celulares reales.

## 3. Aislamiento entre usuarios

La prueba más importante del proyecto. Un helper la aplica a cada endpoint con dueño:

```ts
describeOwnership('PATCH /api/my/listings/:id', {
  asOwner: 200,
  asOther: 404,
  asAnonymous: 401,
});
```

Un test recorre las rutas registradas y falla si una de `/api/my/*` no está en la lista. Así no se puede agregar un endpoint sin su prueba.

Del lado de la base, con el rol `app_api`:

- sin `app.user_id`, no se puede escribir nada;
- como B, las filas privadas de A no aparecen y modificarlas afecta 0 filas;
- después de confirmar una transacción, `app.uid()` vuelve a ser nulo.

## 4. Casos que no pueden faltar

| Tema | Casos |
|---|---|
| Celular | `0291 15 456-7890`, `+54 9 291 4567890`, `2914567890`, sin código de área, de otro país, con letras, pegado desde un contacto |
| Precio | 1, máximo, 0, decimales, `1e9`, pegado con puntos |
| Fotos | Con GPS, rotada, SVG con extensión `.jpg`, archivo cortado, 10 MB + 1 byte, bomba de píxeles |
| Link de calificación | Firma cambiada, de otra venta, usado, vencido justo a los 90 días, anulado, dos envíos a la vez |
| Transiciones | Todas las combinaciones de estado, válidas e inválidas |
| Texto | `<script>`, `"><img>`, emojis, `U+202E`, `%`, `'`, `\0` |
| Búsqueda | Sin acentos, con error de tipeo, cursor con altas en el medio, filtro inventado |
| Vuelta al destino | `//otro.com`, `/\otro.com`, `https://otro.com`, `javascript:` |

## 5. Cobertura

`@bas/shared` al 100 % de ramas. En servicios y repositorios, 90 %. En interfaz no hay un número: se cubren criterios. La cobertura señala huecos; no es el objetivo.

## 6. Comandos

| Comando | Qué hace | Desde |
|---|---|---|
| `pnpm lint` | Biome, capas y colores literales | `INF-1` |
| `pnpm typecheck` | TypeScript en los tres paquetes y los scripts | `INF-1` |
| `pnpm test` | Dominio, base, API e interfaz | `INF-1` |
| `pnpm bundle` | Después de `pnpm build`: tamaño del JavaScript inicial, rastros de Supabase, `data:` en los estilos y fuentes precargadas de más | `INF-2` |
| `pnpm test:e2e` | Playwright contra `pnpm dev`, en celular y escritorio, con axe. La primera vez: `pnpm exec playwright install --only-shell chromium` | `UI-4` |
| `pnpm test:supabase` | Contra el proyecto de desarrollo, con las claves de `.env`. Crea cuentas `@suite.ejemplo.test` y las borra; no manda correos | `INF-4` |
