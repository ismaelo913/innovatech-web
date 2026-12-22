// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import keystatic from '@keystatic/astro';

/**
 * Fuentes servidas desde el propio dominio, con `font-display: swap`. De dónde
 * sale cada archivo y con qué licencia: src/assets/fonts/README.txt.
 * @param {string} name
 * @param {`--${string}`} cssVariable
 * @param {string[]} fallbacks
 * @param {Array<{ file: string, weight: number, style?: 'normal' | 'italic' }>} files
 */
function localFont(name, cssVariable, fallbacks, files) {
  return {
    provider: fontProviders.local(),
    name,
    cssVariable,
    fallbacks,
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

/** Diseño anterior: un archivo variable que cubre todos los pesos. @param {string} file @param {number[]} weights */
const variable = (file, weights) => weights.map((weight) => ({ file, weight }));

// https://astro.build/config
export default defineConfig({
  site: 'https://innovatechconstrucciones.cl',
  // Una sola forma de URL, sin slash final: así coinciden los enlaces internos,
  // las canónicas y el sitemap, y Vercel redirige /ruta/ → /ruta (308).
  // Antes ('ignore') ambas versiones respondían 200 y Search Console las
  // reportaba como duplicadas / alternativas con canónica.
  trailingSlash: 'never',
  // CSS incrustado en cada página: el navegador no espera una petición aparte
  // para el primer pintado (~14 KB gzip; Lighthouse estimaba ~200 ms en móvil).
  build: {
    inlineStylesheets: 'always',
  },
  // /index-b era la variante B de un test A/B de la home que nunca llegó a
  // correr (la home es estática y el middleware no se ejecutaba). Google ya
  // conocía la URL, así que se redirige en vez de dejarla en 404.
  redirects: {
    '/index-b': '/',
  },
  fonts: [
    // Diseño nuevo: Saira en títulos (cursiva, como la letra del logo) y datos;
    // Archivo en el texto corrido.
    localFont('Saira', '--font-saira', ['sans-serif'], [
      { file: 'saira-titulos.woff2', weight: 640, style: 'italic' },
      { file: 'saira-500.woff2', weight: 500 },
      { file: 'saira-620.woff2', weight: 620 },
    ]),
    localFont('Archivo', '--font-archivo', ['sans-serif'], [
      { file: 'archivo-400.woff2', weight: 400 },
      { file: 'archivo-600.woff2', weight: 600 },
    ]),
    // Diseño anterior: se van cuando las páginas interiores cambien.
    localFont('Inter', '--font-inter', ['sans-serif'], variable('inter-latin.woff2', [400, 500, 600, 700, 800])),
    localFont('Big Shoulders Display', '--font-big-shoulders', ['sans-serif'], variable('big-shoulders-display-latin.woff2', [700, 800, 900])),
    localFont('Big Shoulders Stencil Display', '--font-big-shoulders-stencil', ['monospace'], variable('big-shoulders-stencil-display-latin.woff2', [700, 900])),
    localFont('JetBrains Mono', '--font-jetbrains-mono', ['monospace'], variable('jetbrains-mono-latin.woff2', [500, 700])),
  ],
  adapter: vercel(),
  integrations: [
    react(),
    sitemap(),
    keystatic(),
  ],
  vite: {
    plugins: [tailwindcss()],
    // Sin esto, con `npm run dev` no se activan los formularios ni /keystatic:
    // Vite se detiene en un módulo virtual de Keystatic al preparar React.
    optimizeDeps: { exclude: ['@keystatic/astro/internal/keystatic-api.js'] },
  },
});
