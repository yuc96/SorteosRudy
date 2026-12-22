# Sorteo Generador de Boletos

Monolito Next.js + TypeScript + Bun con arquitectura hexagonal. El frontend y el backend viven en la misma aplicación. MongoDB es el adaptador de persistencia.

## Requisitos

- [Bun](https://bun.sh)
- Docker y Docker Compose

## Arranque

```bash
cp .env.example .env.local
docker compose up -d
bun install
bun run seed
bun --bun run dev
```

En otra terminal: `bun run worker`.

Abre [http://localhost:3000](http://localhost:3000). El panel admin está en `/admin/login`. El estado del sistema está en `/health` y `/api/health`.

Usuario inicial: `rudy`. La contraseña se lee de `ADMIN_SEED_PASSWORD` y se guarda hasheada.

## Scripts

| Script | Qué hace |
| --- | --- |
| `bun --bun run dev` | Servidor de desarrollo |
| `bun test` | Tests de casos de uso |
| `bun run lint` | ESLint, incluidas las fronteras hexagonales |
| `bun run seed` | Crea el admin `rudy` si no existe |
| `bun run worker` | Recordatorios y cancelación de pedidos |
| `bun run refs:fetch` | Clona las guías de referencia en `docs/references` |

## Arquitectura

Lee [AGENTS.md](AGENTS.md) y [docs/architecture.md](docs/architecture.md) antes de añadir código. Las normas de estilo están en [docs/conventions.md](docs/conventions.md).
