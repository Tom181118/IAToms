# IAToms

Varias apps y juegos en un solo proyecto Next.js, con un solo enlace de Vercel. Cada app vive en su ruta.

```
src/app/app1/      -> /app1  (Tareas)
src/app/app2/      -> /app2  (Reflejos, juego con ranking)
src/app/api/       -> backend
src/server/        -> código que solo corre en el servidor
src/shared/        -> componentes y utilidades comunes
```

## Uso

```
npm install
npm run dev        # http://localhost:3000
npm test
npm run typecheck
npm run build
```

## Añadir una app

1. Crea `src/app/<slug>/page.tsx`. La URL será `/<slug>`.
2. Añádela a `src/shared/apps.ts` para que salga en la portada.
3. Si es un juego con ranking, añádelo a `src/shared/games/config.ts` y usa `<Leaderboard game="<slug>" score={...} />`.

Lo que solo use una app va en su carpeta; lo que usen varias, en `src/shared`.

## Base de datos

Sin configurar nada, los puntajes se guardan en memoria y se pierden. Para conservarlos, conecta Upstash Redis
al proyecto desde **Storage** en Vercel y vuelve a desplegar. Variables en `.env.example`.

Los puntajes los envía el navegador, así que un jugador podría falsificarlos.
