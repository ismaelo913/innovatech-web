import { whatsappUrl } from './utils.ts';

export const SITE = {
  name: 'Innovatech',
  // Nombre completo, igual al del Perfil de Negocio de Google. Va en los datos
  // estructurados y en og:site_name para que Google no lo confunda con otras
  // "Innovatech"; los títulos de página siguen usando `name`.
  fullName: 'Innovatech Construcciones',
  tagline: 'Calidad que se ve, seguridad que se siente',
  description:
    'Innovatech es una empresa subcontratista de construcción y montaje eléctrico en Santiago de Chile. Calidad que se ve, seguridad que se siente. Mano de obra calificada, equipada y supervisada.',
  url: 'https://innovatechconstrucciones.cl',
  phone: '+56 9 3890 5488',
  email: 'administracion@innovatechconstrucciones.cl',
  address: 'Santiago, Región Metropolitana, Chile',
  whatsapp: '56938905488',
  socials: {
    linkedin: 'https://www.linkedin.com/company/innovatech-construcciones-chile',
    instagram: 'https://www.instagram.com/innovatechconstrucciones.cl',
  },
} as const;

/** El mensaje escrito que ya usaba el botón de WhatsApp del sitio. */
export const WHATSAPP_MESSAGE = 'Hola, me interesa cotizar un proyecto con Innovatech.';

export const WHATSAPP_URL = whatsappUrl(SITE.whatsapp, WHATSAPP_MESSAGE);

export const PHONE_URL = `tel:${SITE.phone.replaceAll(' ', '')}`;

export const NAV_LINKS = [
  { label: 'Inicio', href: '/' },
  { label: 'Servicios', href: '/servicios' },
  { label: 'Proyectos', href: '/proyectos' },
  { label: 'Empresas', href: '/empresas' },
  { label: 'Nosotros', href: '/nosotros' },
  { label: 'Blog', href: '/blog' },
  { label: 'Contacto', href: '/contacto' },
] as const;

export const SERVICES = [
  {
    slug: 'electricidad-montaje-electrico',
    name: 'Electricidad y montaje eléctrico',
    summary: 'Salas eléctricas, tableros, baja y media tensión para proyectos industriales.',
  },
  {
    slug: 'obra-gruesa',
    name: 'Obra gruesa',
    summary: 'Fundaciones, estructura, albañilería y hormigón armado.',
  },
  {
    slug: 'terminaciones',
    name: 'Terminaciones',
    summary: 'Revestimientos, pintura, pisos y cielos.',
  },
  {
    slug: 'ampliaciones',
    name: 'Ampliaciones',
    summary: 'Segundos pisos, extensiones y nuevas áreas construidas.',
  },
  {
    slug: 'remodelaciones-comerciales',
    name: 'Remodelaciones comerciales',
    summary: 'Oficinas, locales y espacios corporativos.',
  },
  {
    slug: 'remodelaciones-residenciales',
    name: 'Remodelaciones residenciales',
    summary: 'Cocinas, baños y espacios interiores.',
  },
] as const;

