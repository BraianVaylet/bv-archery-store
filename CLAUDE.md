# CLAUDE.md

Plataforma web para comprar y vender equipo de tiro con arco en Argentina. React + Hono + Supabase, monorepo con pnpm. **Este repositorio es público.**

Estado: fase 1 en curso. La próxima tarea es la primera sin marcar de [`docs/ACTION_PLAN.md`](docs/ACTION_PLAN.md).

## Antes de tocar algo

1. La tarea en `docs/ACTION_PLAN.md`: objetivo, referencia, dependencias y «Listo cuando».
2. [`specs/constitution.md`](specs/constitution.md). No es negociable.
3. La spec que cita la tarea y las secciones de `docs/` que enlaza.

Si algo no está definido o dos documentos se contradicen, preguntar. No completar con una suposición.

## Prioridades

Correcto > Seguro > Legible > Probado > Accesible > Rápido. Cuando dos chocan, nombrar el conflicto y recomendar.

## Reglas que más se rompen

- **El navegador nunca importa `@supabase/*`** ni conoce su URL.
- **El usuario sale de la sesión,** nunca del cuerpo, la query o la ruta.
- **Toda consulta con datos de usuario va dentro de `withUser`.** `set_config` siempre con `true`: local a la transacción.
- **SQL solo en `repositories/`,** siempre con parámetros.
- **La clave secreta de Supabase solo en `infra/`** para Auth y Storage. Nunca para leer datos.
- **El celular del vendedor** no va en respuestas, HTML ni logs. Está en `listing_contacts` para que no se cuele en un `select`.
- **Recurso ajeno = 404,** igual que inexistente.
- **Endpoint con dueño nuevo = `describeOwnership` nuevo.**
- **Texto blanco sobre cyan, prohibido:** contraste 2,09.
- **Los textos entre comillas de las specs son literales.**

## Convenciones

- Código, tablas y columnas en inglés. Interfaz, comentarios, tests, commits y documentos en español.
- Vocabulario: ver el glosario en [`docs/FUNCIONAL.md`](docs/FUNCIONAL.md) §10. Una publicación es `listing`, no `post` ni `product`.
- Límites y catálogos solo en `@bas/shared`. Nada de números sueltos.
- Nombre de la app solo desde `brand.ts`.
- Node ejecuta el TypeScript sin compilar: imports con extensión `.ts`, sin `enum` ni `namespace`.
- Carpeta nueva en `packages/api/src`: primero su regla en `scripts/layers.ts`.
- Comentarios solo para un porqué que no se ve en el código.
- Test primero, con el ID del criterio en el nombre: `it('CAL-A5: …')`.
- Commits: Conventional Commits en español con el ID: `feat(api): BE-6 alta de publicaciones`.

## Comandos

```
pnpm dev          API en 3000 y web en 5173
pnpm format       corrige formato e imports
pnpm lint         Biome, capas y colores
pnpm typecheck
pnpm test         dominio, base (PGlite), API e interfaz
pnpm test:e2e     Playwright, en celular y escritorio, con axe
pnpm test:supabase
                  contra `archery-dev`. Usa `.env`: la corre el autor
```

Gate para cerrar cualquier tarea: `pnpm lint && pnpm typecheck && pnpm test`.

## Permisos

- Al cerrar una tarea: commit, push de su rama y PR contra `main`, sin preguntar. Unir los PR es del autor.
- No desplegar, migrar una base real ni cambiar ajustes de GitHub sin un pedido explícito.
- No crear cuentas ni cargar credenciales: las tareas con 👤 las hace el autor.
- No leer `.env`. Para saber qué variables hay, `.env.example`.
- No escribir en el repo secretos, correos, celulares ni datos reales, tampoco en tests o documentos.
- Dependencia nueva: justificarla antes (constitución, artículo VIII).

## Modo de trabajo

El autor está aprendiendo mientras construye. En las tareas con ✍️ hay una parte marcada para que la escriba: preparar el archivo, la firma, los tests y las opciones, y pedirle esas 5 a 10 líneas.

Al terminar, `/cerrar-tarea <ID>`. Para cambios en sesión, base, fotos, contacto o calificaciones, pasar antes el agente `security-reviewer`.

## Dónde está cada cosa

| Necesito | Está en |
|---|---|
| Qué hace una función | `specs/NNN-*/spec.md` |
| Capas y stack | [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) |
| Tablas y RLS | [`docs/MODELO_DE_DATOS.md`](docs/MODELO_DE_DATOS.md) |
| Endpoints y errores | [`docs/API.md`](docs/API.md) |
| Amenazas y controles | [`docs/SEGURIDAD.md`](docs/SEGURIDAD.md) |
| Tokens y componentes | [`docs/DISENO.md`](docs/DISENO.md) |
| Cómo probar | [`docs/TESTING.md`](docs/TESTING.md) |
| Variables, deploy, fallas | [`docs/OPERACIONES.md`](docs/OPERACIONES.md) |
| Por qué se eligió algo | [`docs/adr/`](docs/adr/README.md) |
| Qué pasó antes | [`docs/BITACORA.md`](docs/BITACORA.md) |
