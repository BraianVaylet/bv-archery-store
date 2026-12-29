# bv-archery-store

Plataforma web para comprar y vender equipo de tiro con arco en Argentina, de arquero a arquero. Pensada primero para el celular.

> **Estado:** en desarrollo, fase 1 de 7. Todavía no hay nada para usar.

- **Vendé** en dos pasos: fotos, precio en pesos o dólares y tu WhatsApp.
- **Encontrá** por categoría, disciplina, mano, estado, marca, precio y provincia.
- **Hablá directo** con el vendedor por WhatsApp, sin que su número quede publicado.
- **Confiá** en calificaciones que solo puede dejar quien recibió el link de una venta.

## Stack

TypeScript · React y Vite · Hono sobre Node · Supabase (Postgres, Auth, archivos) · Railway · GitHub Actions

## Correrlo

Hace falta Node 24 y pnpm 11.

```
pnpm install
pnpm dev
```

La web queda en `http://localhost:5173`.

## Por dónde empezar

| Para | Leé |
|---|---|
| Entender el producto | [`docs/FUNCIONAL.md`](docs/FUNCIONAL.md) |
| Entender el sistema | [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) |
| Ver qué sigue | [`docs/ACTION_PLAN.md`](docs/ACTION_PLAN.md) |
| Trabajar con un agente de IA | [`CLAUDE.md`](CLAUDE.md) |
| Todo lo demás | [`docs/README.md`](docs/README.md) |

## Seguridad

Si encontrás una vulnerabilidad, no abras un issue público: usá «Report a vulnerability» en la pestaña Security del repositorio.
