import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const services = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/services' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.number(),
    features: z.array(z.string()),
    // Descripción para Google (≤ ~155 caracteres) si `description`, que se
    // muestra en la página, es más larga.
    seoDescription: z.string().optional(),
  }),
});

// Una foto de src/assets/projects con su texto alternativo.
const photo = z.object({
  file: z.string(),
  alt: z.string(),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    client: z.string().optional(),
    category: z.enum([
      'remodelacion-residencial',
      'remodelacion-comercial',
      'obra-gruesa',
      'terminaciones',
      'ampliacion',
      'montaje-electrico',
    ]),
    // La sala donde se trabajó, si la obra fue en una
    room: z.string().optional(),
    location: z.string().optional(),
    // Lo que falta confirmar del lugar. Se ve solo en las vistas previas.
    pending: z.string().optional(),
    date: z.coerce.date(),
    // Entre obras de la misma fecha, va antes la de número menor
    order: z.number().default(0),
    // La portada se recorta con forma de torre: `focus` dice qué parte se
    // conserva, como `object-position` de CSS.
    cover: photo.extend({ focus: z.string().optional() }),
    photos: z.array(photo).min(1),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    author: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()),
    image: z.string().optional(),
    // Título y descripción para Google (≤ ~60 y ~155 caracteres). Opcionales:
    // `title` y `description` se siguen mostrando en el artículo y el listado.
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
  }),
});

// Testimonios — SOLO publicar citas reales de clientes con consentimiento
// explícito (idealmente por escrito) para usar su nombre/cargo/empresa en el
// sitio. No crear entradas de ejemplo ni citas inventadas: una colección
// vacía simplemente no renderiza la sección (ver Testimonials.astro).
// Procedimiento de alta en docs/testimonios-como-agregar.md (no dejar un
// README.md dentro de src/content/testimonials: se leería como testimonio).
const testimonials = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/testimonials' }),
  schema: z.object({
    author: z.string(), // Nombre de la persona que da el testimonio
    role: z.string().optional(), // Cargo, ej. "Jefe de Proyectos"
    company: z.string(), // Empresa mandante
    consentObtained: z.literal(true), // Obliga a confirmar consentimiento al crear el archivo
    consentDate: z.coerce.date(), // Fecha en que se obtuvo el consentimiento
    projectRef: z.string().optional(), // slug de src/content/projects relacionado, si aplica
    featured: z.boolean().default(false),
  }),
});

export const collections = { services, projects, blog, testimonials };
