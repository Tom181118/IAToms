/** Apps que aparecen en la portada. `slug` es la carpeta en src/app y la URL. */
export const apps = [
  { slug: "app1", name: "Tareas", description: "Lista guardada en tu navegador", kind: "app" },
  { slug: "app2", name: "Reflejos", description: "Toca el objetivo antes de que acabe el tiempo", kind: "juego" },
] as const;
