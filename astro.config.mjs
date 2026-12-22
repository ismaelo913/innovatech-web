// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import keystatic from '@keystatic/astro';
import { rehypeTogether } from './src/lib/together.mjs';

/**
 * Fuentes servidas desde el propio dominio, con `font-display: swap`. De dónde
 * sale cada archivo y con qué licencia: src/assets/fonts/README.txt.
 * @param {string} name
 * @param {`--${string}`} cssVariable
 * @param {string[]} fallbacks La primera, `Reserva …`, está en src/styles/site.css
 * @param {Array<{ file: string, weight: number, style?: 'normal' | 'italic' }>} files
 */
function localFont(name, cssVariable, fallbacks, files) {
  return {
    provider: fontProviders.local(),
    name,
    cssVariable,
    fallbacks,
    optimizedFallbacks: false,
    options: {
      variants: /** @type {[any, ...any[]]} */ (
        files.map(({ file, weight, style = 'normal' }) => ({
          weight,
          style,
          src: [`./src/assets/fonts/${file}`],
        }))
      ),
    },
  };
}

/**
 * El panel /keystatic, con React, va solo con `npm run dev`: necesita un servidor,
 * y lo que se publica son puros archivos.
 * @type {import('astro').AstroIntegration}
 */
const panel = {
  name: 'panel',
  hooks: {
    'astro:config:setup': ({ command, updateConfig }) => {
      if (command === 'dev') updateConfig({ integrations: [react(), keystatic()] });
    },
  },
};

// https://astro.build/config
export default defineConfig({
  site: 'https://innovatechconstrucciones.cl',
  // Una sola forma de URL, sin slash final: así coinciden los enlaces internos,
  // las canónicas y el sitemap, y Vercel redirige /ruta/ → /ruta (308).
  // Antes ('ignore') ambas versiones respondían 200 y Search Console las
  // reportaba como duplicadas / alternativas con canónica.
  trailingSlash: 'never',
  // CSS incrustado en cada página: el navegador no espera una petición aparte
  // para el primer pintado.
  build: {
    inlineStylesheets: 'always',
  },
  // /index-b era la variante B de un test A/B de la home que nunca llegó a
  // correr (la home es estática y el middleware no se ejecutaba). Google ya
  // conocía la URL, así que se redirige en vez de dejarla en 404.
  // La obra de CMP está en Huasco: cambió su dirección y la anterior redirige.
  redirects: {
    '/index-b': '/',
    '/proyectos/mina-cmp-copiapo': '/proyectos/mina-cmp-huasco',
  },
  fonts: [
    // Saira en títulos (cursiva, como la letra del logo) y datos; Archivo en el
    // texto corrido.
    localFont('Saira', '--font-saira', ['Reserva Saira', 'sans-serif'], [
      { file: 'saira-titulos.woff2', weight: 640, style: 'italic' },
      { file: 'saira-500.woff2', weight: 500 },
      { file: 'saira-620.woff2', weight: 620 },
    ]),
    localFont('Archivo', '--font-archivo', ['Reserva Archivo', 'sans-serif'], [
      { file: 'archivo-400.woff2', weight: 400 },
      { file: 'archivo-600.woff2', weight: 600 },
    ]),
  ],
  markdown: {
    rehypePlugins: [rehypeTogether],
  },
  // Ojo: no uses `import()` en los scripts de las páginas. En Vercel está activa
  // la protección de versiones (Skew Protection) y, con ella, Astro 6.1 deja mal
  // escrito ese import: compila en tu computador, pero falla en Vercel.
  adapter: vercel(),
  integrations: [sitemap(), panel],
  vite: {
    // Sin esto, con `npm run dev` no se activan los formularios ni /keystatic:
    // Vite se detiene en un módulo virtual de Keystatic al preparar React.
    optimizeDeps: { exclude: ['@keystatic/astro/internal/keystatic-api.js'] },
  },
});
