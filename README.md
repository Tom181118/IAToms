# IAToms

Varias apps y juegos en un solo proyecto Next.js, con un solo enlace de Vercel. Cada app vive en su ruta.

```
src/app/helicoptero/  -> /helicoptero  (juego con ranking)
src/app/sarten/       -> /sarten       (juego con ranking)
src/app/api/          -> backend
src/server/           -> código que solo corre en el servidor
src/shared/           -> componentes y utilidades comunes
```

## Uso

```
npm install
npm run dev        # http://localhost:3000
npm test
npm run typecheck
npm run build
```

## Publicar una versión

- `main` es la versión pública: cada subida a `main` actualiza https://iatoms.vercel.app.
- Las demás ramas generan un enlace privado para probar antes de publicar.
- Para volver atrás, en Vercel: **Deployments** → la versión anterior → **Promote to Production**.

## Añadir una app

1. Crea `src/app/<slug>/page.tsx`. La URL será `/<slug>`.
2. Añádela a `src/shared/apps.ts` para que salga en la portada.
3. Si es un juego con ranking, añádelo a `src/shared/games/config.ts` y usa `<Leaderboard game="<slug>" score={...} />`. Para que cada nombre sea de una sola persona, añádelo también a `namedGames` (`src/shared/games/names.ts`) y usa `src/shared/games/player.ts`.

Lo que solo use una app va en su carpeta; lo que usen varias, en `src/shared`.

## Base de datos

Sin configurar nada, los puntajes se guardan en memoria y se pierden. En producción se conservan en un
almacén privado de Vercel Blob (`iatoms-puntajes`, un archivo por juego). Si se conecta Upstash Redis desde **Storage**, se usa
ese en su lugar. Variables en `.env.example`.

Los puntajes los envía el navegador, así que un jugador podría falsificarlos.
