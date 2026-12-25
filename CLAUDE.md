# IAToms

Un solo proyecto Next.js (App Router) con varias apps, una por carpeta en `src/app/<slug>`, bajo un mismo despliegue de Vercel.
Estructura y pasos para añadir una app: ver `README.md`.

- Toda app nueva va ordenada: todos sus archivos (componentes, lógica, tests) dentro de `src/app/<slug>`, sin archivos sueltos fuera.
- No crees proyectos ni `package.json` separados por app.
- Una app no importa de la carpeta de otra; lo común va en `src/shared`.
- `src/server` solo se importa desde `src/app/api` o componentes de servidor.
- Textos de interfaz en español.
- Las librerías pesadas (3D, motores de juego) se importan solo en la app que las usa.
- Antes de subir: `npm test`, `npm run typecheck` y `npm run build`.
