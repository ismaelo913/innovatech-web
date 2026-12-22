# Sitio web de Innovatech

Sitio de [Innovatech](https://innovatechconstrucciones.cl), construcción y montaje eléctrico en Santiago. Está hecho con [Astro](https://astro.build): genera páginas estáticas y se publica en Vercel. Solo el panel de edición (`/keystatic`) y `api/cotizar.py` corren en servidor.

## Ver el sitio en tu computador

Necesitas [Node](https://nodejs.org) 22.12 o superior. En la carpeta del proyecto:

```sh
npm install      # solo la primera vez
npm run dev      # abre http://localhost:4321 y se actualiza al guardar
```

Para ver la versión final, igual a la que se publica:

```sh
npm run build
npm run preview
```

## Publicar

1. Sube los cambios a una rama. Vercel crea sola una **vista previa** con su propio enlace; el sitio publicado no cambia.
2. Cuando la vista previa esté bien, fusiona la rama a `master`. Eso publica en innovatechconstrucciones.cl.

Para volver atrás: en Vercel, Deployments, abre una versión anterior y elige «Instant Rollback».

La medición con Google Analytics usa la variable `PUBLIC_GA4_MEASUREMENT_ID`, que está en Vercel (ver `.env.example`).

## Dónde está cada cosa

| Quiero cambiar | Archivo |
| --- | --- |
| Teléfono, correo, WhatsApp, redes, menú y servicios | `src/lib/constants.ts` |
| Colores, letras y botones | `src/styles/site.css` |
| Encabezado, pie y botón de WhatsApp | `src/components/site/` |
| Secciones de la portada | `src/components/home/` |
| Proyectos, servicios y blog (texto) | `src/content/` |
| Fotos de proyectos | `src/assets/projects/` |
| Fotos de la portada (recortes de las anteriores) | `src/assets/home/` |
| Logos de clientes | `src/assets/clientes/` |
| Logo de Innovatech en SVG: completo o solo el símbolo, para fondo claro u oscuro | `src/assets/brand/` |
| Testimonios | `docs/testimonios-como-agregar.md` |

Las páginas interiores todavía usan el diseño anterior: sus estilos están en `src/styles/global.css`, y su encabezado y pie, en `src/components/layout/`.

El panel `/keystatic` hoy no sirve para editar: no encuentra los artículos ni los proyectos que ya existen, y lo que se crea ahí no aparece en el sitio.

Los datos por confirmar se ven con un recuadro punteado al usar `npm run dev` y en las vistas previas. En el sitio publicado no aparecen.
