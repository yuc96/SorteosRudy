# Convenciones

Estas normas salen de práctica habitual en TypeScript/Node y de las guías clonadas en `docs/references`. El código del proyecto manda; las guías se consultan, no se copian.

## Nombres

- Archivos en kebab-case: `check-health.ts`, `mongo-health-probe.ts`.
- Casos de uso como verbo: `CheckHealth`, `CreateRaffle`.
- Ports como capacidad: `HealthProbe`, `RaffleRepository`.
- Adapters con tecnología: `MongoHealthProbe`, `InMemoryHealthProbe`.
- Un caso de uso por archivo.

## TypeScript

- `strict` activo. Evitar `any`.
- Tipos de dominio sin `ObjectId`, `Db` ni documentos Mongo.
- Errores con nombre y mensaje útil. No tragar excepciones en silencio, salvo en un adapter que traduce un fallo externo a un resultado de dominio (`ping` -> `false`).

## Funciones y módulos

- Una función hace una cosa.
- Preferir composición e inyección por constructor frente a imports ocultos de infraestructura.
- No crear helpers globales para saltarse una capa.

## Next.js

- `src/app` es adaptador. La lógica de negocio no vive en `page.tsx` ni en `route.ts`.
- Con Cache Components, el dato fresco va dentro de `Suspense` y se pide en tiempo de request (`connection()` si hace falta).
- Leer `node_modules/next/dist/docs/` antes de usar APIs de Next: esta versión puede diferir de lo memorizado.

## Tests

- El caso de uso se prueba contra el port, no contra Mongo.
- Nombre del test: comportamiento observable (`returns degraded when the probe is down`).
- Un adapter se prueba aparte si traduce datos o errores.

## Cambios

- Diff pequeño y con un propósito.
- Si una regla de fronteras estorba, se corrige el diseño o se documenta la excepción. No se silencia el lint para salir del paso.
