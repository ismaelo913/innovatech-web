# Sitio web de Innovatech

Sitio de [Innovatech](https://innovatechconstrucciones.cl), construcción y montaje eléctrico en Santiago. Está hecho con [Astro](https://astro.build): genera páginas estáticas y se publica en Vercel. Lo único que corre en servidor es `api/cotizar.py`, que no usa ninguna página.

## Ver el sitio en tu computador

Necesitas [Node](https://nodejs.org) 22.12 o superior. En la carpeta del proyecto:

```sh
npm install      # solo la primera vez
npm run dev      # abre http://localhost:4321 y se actualiza al guardar
```

Para ver la versión final, igual a la que se publica:

```sh
npm run build      # la primera vez tarda un par de minutos: prepara todas las fotos
npm run preview    # abre http://localhost:4321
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
| Encabezado, pie, botón de WhatsApp, torres con fotos, lista de clientes y cierre de las páginas | `src/components/site/` |
| Secciones de la portada | `src/components/home/` |
| Proyectos, servicios y blog | `src/content/`; qué datos lleva cada archivo, en `src/content.config.ts` |
| Páginas de servicio por comuna | `src/lib/comunas.ts` |
| Trabajos de «Estimación por trabajos» y comunas del cotizador | `src/components/cotizador/catalog.ts` |
| Los 10 puntos del checklist | `src/lib/checklist.ts`, y después [rehacer el PDF](#el-pdf-del-checklist) |
| Fotos de proyectos | `src/assets/projects/`; cuáles muestra cada obra y su portada, en el archivo de la obra en `src/content/projects/` |
| Fotos de los servicios | `src/lib/servicePhotos.ts` |
| Fotos de la portada (recortes de las anteriores) | `src/assets/home/` |
| Logos de clientes | `src/assets/clientes/` |
| Logo de Innovatech en SVG: completo o solo el símbolo, para fondo claro u oscuro | `src/assets/brand/` |
| Testimonios | `docs/testimonios-como-agregar.md` |

El panel `/keystatic` abre solo con `npm run dev`, y hoy no sirve para editar: no encuentra los artículos ni los proyectos que ya existen, y lo que se crea ahí no aparece en el sitio.

Los datos por confirmar se ven con un recuadro punteado al usar `npm run dev` y en las vistas previas. En el sitio publicado no aparecen.

## El PDF del checklist

`public/recursos/checklist-subcontratistas-innovatech.pdf` es la página del checklist impresa: al imprimirla sale sola la hoja, sin menú ni pie. Si cambias los puntos, rehazlo:

1. Con `npm run dev` andando, abre http://localhost:4321/recursos/checklist-subcontratistas en Chrome.
2. Imprimir, destino «Guardar como PDF», tamaño carta, con «Gráficos de fondo» marcado. Debe quedar en una sola hoja.
3. Guárdalo encima del anterior, con el mismo nombre.
4. La imagen de la hoja que se ve en la página es `src/assets/checklist-hoja.png`: reemplázala por una captura del PDF nuevo, de 850 × 1100 px.

## Los formularios

Contacto, Empresas y Cotizador llegan por correo con [EmailJS](https://www.emailjs.com), con los datos de `src/lib/emailjs.ts`. Si el correo falla, la persona ve un botón de WhatsApp con el mismo mensaje ya escrito. Lo común está en `src/components/forms/` y `src/lib/leadForm.ts`.
