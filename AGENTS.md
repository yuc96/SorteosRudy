<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Guía para agentes

Monolito Next.js + TypeScript + Bun. Arquitectura hexagonal. MongoDB es un adapter, no el modelo del dominio.

Antes de escribir código, lee [docs/architecture.md](docs/architecture.md) y [docs/conventions.md](docs/conventions.md).

## Dónde va cada cosa

| Quieres… | Va en… |
| --- | --- |
| Página, layout, route handler, server action | `src/app` |
| Cablear un caso de uso con adapters reales | `src/composition` |
| Regla de negocio, entidad, port | `src/modules/<modulo>/domain` |
| Caso de uso | `src/modules/<modulo>/application` |
| Mongo, APIs, mappers | `src/modules/<modulo>/infrastructure` |
| Cliente Mongo, env | `src/shared/infrastructure` |

## Qué no hacer

- No importar `mongodb`, `next` ni React desde `domain` o `application`.
- No instanciar adapters en `src/app`. Usa una factory de `src/composition`.
- No filtrar documentos Mongo (`_id`) hacia la UI. Mapea a tipos de dominio.
- No meter lógica de sorteos u otro negocio en `health`. Ese módulo solo comprueba dependencias.
- No copiar código de `docs/references`. Esas guías son consulta.

## Flujo mínimo

`src/app` -> `src/composition` -> caso de uso -> port -> adapter.

El ejemplo vivo es `CheckHealth` + `GET /api/health`.

## Comandos

```bash
docker compose up -d
bun --bun run dev
bun test
bun run lint
bun run seed
bun run worker
bun run refs:fetch
```
