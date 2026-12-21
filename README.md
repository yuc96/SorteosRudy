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
bun --bun run dev
```

Abre [http://localhost:3000](http://localhost:3000). El endpoint de salud está en [http://localhost:3000/api/health](http://localhost:3000/api/health).

## Scripts

| Script | Qué hace |
| --- | --- |
| `bun --bun run dev` | Servidor de desarrollo |
| `bun test` | Tests de casos de uso |
| `bun run lint` | ESLint, incluidas las fronteras hexagonales |
| `bun run refs:fetch` | Clona las guías de referencia en `docs/references` |

## Arquitectura

Lee [AGENTS.md](AGENTS.md) y [docs/architecture.md](docs/architecture.md) antes de añadir código. Las normas de estilo están en [docs/conventions.md](docs/conventions.md).
