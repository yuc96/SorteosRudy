# Arquitectura

Este proyecto es un monolito Next.js. No hay un backend separado: las páginas, los Server Actions y los Route Handlers son adaptadores de entrada. El dominio no conoce Next, React ni MongoDB.

## Capas

```text
src/app                 adaptadores de entrada (UI, route handlers, actions)
src/composition         cableado: ports -> adapters -> casos de uso
src/modules/<modulo>
  domain                entidades, value objects, errores, ports
  application           casos de uso
  infrastructure        adapters (Mongo, memoria, APIs externas)
src/shared
  domain                errores y tipos transversales
  infrastructure        cliente Mongo, env
```

## Regla de dependencias

Las dependencias apuntan hacia adentro:

1. `domain` no importa Next, React, Mongo ni `infrastructure`.
2. `application` solo importa `domain` y ports.
3. `infrastructure` implementa ports y traduce documentos (`_id`) a tipos de dominio.
4. `composition` es el único sitio que instancia adapters concretos.
5. `app` llama casos de uso a través de `composition`. No abre colecciones ni crea `MongoClient`.

ESLint (`eslint-plugin-boundaries`) hace cumplir esta regla.

## Flujo de una petición

```text
Browser / cliente
  -> src/app (page o route handler)
    -> src/composition
      -> caso de uso
        -> port
          -> adapter Mongo
```

El módulo `health` es el ejemplo vivo de este flujo. `CheckHealth` pregunta a `HealthProbe`. En producción el adapter hace `ping` a MongoDB. En tests se inyecta un probe falso.

## MongoDB

- Driver oficial `mongodb`, sin Mongoose.
- Un `MongoClient` por proceso, reutilizado en HMR.
- Variables: `MONGODB_URI`, `MONGODB_DB`.
- Local: `docker compose up -d` publica Mongo en el puerto `27018` del host.

## Cómo añadir un módulo

1. Crear `src/modules/<nombre>/{domain,application,infrastructure}`.
2. Definir ports en `domain`.
3. Escribir el caso de uso en `application`.
4. Implementar adapters en `infrastructure`.
5. Exportar una factory en `src/composition`.
6. Consumir esa factory desde `src/app`.
7. Cubrir el caso de uso con `bun test` usando un fake del port.
