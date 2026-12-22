/**
 * Datos por confirmar: se ven marcados con `npm run dev` y en las vistas previas
 * de Vercel. En el sitio publicado, y en `npm run build` local, no aparecen.
 */
export const SHOW_PENDING = import.meta.env.DEV || process.env.VERCEL_ENV === 'preview';
