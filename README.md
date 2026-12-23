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

Si cambias algo del Cotizador, `npm test` revisa en un segundo sus cuentas, sus mensajes y el PDF.

## Publicar

1. Sube los cambios a una rama. Vercel crea sola una **vista previa** con su propio enlace; el sitio publicado no cambia.
2. Cuando la vista previa esté bien, fusiona la rama a `master`. Eso publica en innovatechconstrucciones.cl.

Para un cambio corto no hace falta instalar nada. En github.com, abre el archivo, toca el lápiz y edita. En «Commit changes» elige «Create a new branch» y después «Create pull request»: ahí Vercel deja el enlace a la vista previa. «Merge pull request» lo publica.

Para volver atrás: en Vercel, Deployments, abre la versión anterior que diga «Production» y elige «Instant Rollback». Desde ese momento, lo que fusiones a `master` no sale solo: para retomarlo, promueve («Promote») la versión que quieras publicar.

La medición con Google Analytics usa la variable `PUBLIC_GA4_MEASUREMENT_ID`, que está en Vercel (ver `.env.example`).

`vercel.json` hace que el navegador guarde las letras, las fotos y los programas entre una página y otra. Con Astro 7 se puede borrar: desde la versión 11.0.11, el adaptador de Vercel lo hace solo.

## Dónde está cada cosa

| Quiero cambiar | Archivo |
| --- | --- |
| Teléfono, correo, WhatsApp, redes, menú y servicios | `src/lib/constants.ts`. Los tres primeros van también en el checklist: [rehaz el PDF](#el-pdf-del-checklist) |
| Dirección | La calle y el mapa, en `src/pages/contacto.astro`; la ciudad, en `src/lib/constants.ts` y, para Google, en `src/components/site/SiteHead.astro` |
| Horario | `src/pages/contacto.astro` y, para Google, `src/components/site/SiteHead.astro` |
| Colores, letras y botones | `src/styles/site.css` |
| Encabezado, pie, botón de WhatsApp, torres con fotos, lista de clientes y cierre de las páginas | `src/components/site/` |
| Secciones de la portada | `src/components/home/` |
| Textos de Empresas, Nosotros, Contacto, Cotizador y la página del checklist | `src/pages/`; los de la calculadora y los formularios del Cotizador, en `src/components/cotizador/` |
| Proyectos, servicios y blog | `src/content/`; qué datos lleva cada archivo, en `src/content.config.ts` |
| Páginas de servicio por comuna | `src/lib/comunas.ts` |
| Trabajos, precios y comunas del Cotizador | `src/components/cotizador/catalog.ts`; más abajo, [cómo cambiar un precio](#los-precios-del-cotizador) |
| Los 10 puntos del checklist | `src/lib/checklist.ts`, y después [rehacer el PDF](#el-pdf-del-checklist) |
| Fotos de proyectos | `src/assets/projects/`; cuáles muestra cada obra y su portada, en el archivo de la obra en `src/content/projects/` |
| Fotos de los servicios | `src/lib/servicePhotos.ts` |
| Fotos de la portada (recortes de las anteriores) | `src/assets/home/` |
| Logos de clientes | `src/assets/clientes/` |
| Logo de Innovatech en SVG: completo o solo el símbolo, para fondo claro u oscuro | `src/assets/brand/` |
| Testimonios | `docs/testimonios-como-agregar.md` |

El panel `/keystatic` abre solo con `npm run dev`, y hoy no sirve para editar: no encuentra los artículos ni los proyectos que ya existen, y lo que se crea ahí no aparece en el sitio.

Los recuadros punteados que se ven con `npm run dev` y en las vistas previas son notas de trabajo (`src/lib/pending.ts`). En el sitio publicado no aparecen.

## Los precios del Cotizador

Cada trabajo es una línea de `src/components/cotizador/catalog.ts`. Sus precios van al final, por unidad y con IVA incluido, del más bajo al más alto:

```ts
{ name: 'Punto eléctrico nuevo', description: '…', unit: 'puntos', labor: [25_000, 55_000] },
{ name: 'Porcelanato instalado', description: '…', unit: 'm²', complete: [35_000, 65_000] },
```

`labor` es solo la mano de obra; `complete`, con los materiales. El botón «Incluir materiales» elige entre los dos; el trabajo parte con el que tenga y, si tiene ambos, con solo la mano de obra. Lo que se pida sin precio se cotiza en la visita: con solo `labor`, el total suma la mano de obra y avisa que faltan los materiales. Un trabajo sin ninguno dice «Se cotiza en la visita» y no suma.

`materials` dice cuáles son los materiales («cerámica básica»); con `materials: false`, el trabajo no lleva el botón. `excludes` dice lo que el precio no cubre («sacar lo antiguo»).

El total, WhatsApp, el correo y el PDF de la estimación se calculan solos. Si la unidad es nueva, agrega su singular en `ONE`, de `estimate.ts`: con «puertas» va «puerta».

Los precios que también salen en un artículo del blog (`src/content/blog/`) deben ser los mismos en los dos lados: `npm test` avisa si no. Si agregas o quitas uno de esos, haz lo mismo en la lista `places` de `tests/prices.test.ts`. En github.com esa prueba no corre: revisa tú el artículo.

## El PDF del checklist

`public/recursos/checklist-subcontratistas-innovatech.pdf` es la página del checklist impresa: al imprimirla sale sola la hoja, sin menú ni pie. Si cambias los puntos, el teléfono, el WhatsApp o el correo, rehazlo:

1. Con `npm run dev` andando, abre http://localhost:4321/recursos/checklist-subcontratistas en Chrome.
2. Imprimir, destino «Guardar como PDF», tamaño carta, con «Gráficos de fondo» marcado. Debe quedar en una sola hoja.
3. Guárdalo encima del anterior, con el mismo nombre.
4. La imagen de la hoja que se ve en la página es `src/assets/checklist-hoja.png`: reemplázala por una captura del PDF nuevo, de 850 × 1100 px.

## Los formularios

Contacto, Empresas y Cotizador llegan por correo con [EmailJS](https://www.emailjs.com), con los datos de `src/lib/emailjs.ts`. Si el correo falla, la persona ve un botón de WhatsApp con el mismo mensaje ya escrito. Lo común está en `src/components/forms/` y `src/lib/leadForm.ts`.
