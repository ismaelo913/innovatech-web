// Lo que no debe partirse entre dos líneas. En las páginas se usa
// components/site/Together.astro; en los textos en Markdown, este plugin.

const terms = [
  /(?:[Aa]rt\. |artículo )?183-[A-E]/u,
  /[Aa]rt\. \d+(?: bis)?/u,
  /(?:Ley|D\.S\.) \d[\d.]*\d/u,
  /F30-1/u,
  // «23 kV», «80 %», «8–15 m²/día», «24 horas»
  /(?:\d[\d.,]*–)?\d[\d.,]* (?:%|m²(?:\/día)?|cm|kV|V|UTM|horas)(?![\p{L}\d])/u,
  // «CLP $95.000», «CLP $400.000–$900.000»
  /CLP \$[\d.]+(?:–\$[\d.]+)?/u,
  // «2–3», «20–30%»
  /\d+–\d+%?/u,
];

export const TERMS = new RegExp(`(${terms.map(({ source }) => source).join('|')})`, 'u');

/**
 * Una raya entre espacios queda al final de la línea, nunca al comienzo.
 * @param {string} text
 */
export function holdDash(text) {
  return text.replace(/ (?=[—–] )/g, '\u00a0');
}

/** Aplica `holdDash` y envuelve cada término en `<span class="junto">`. Plugin de rehype. */
export function rehypeTogether() {
  /** @param {any} node */
  function walk(node) {
    if (!node.children) return;
    node.children = node.children.flatMap((/** @type {any} */ child) => {
      walk(child);
      if (child.type !== 'text') return child;
      return holdDash(child.value).split(TERMS).map((/** @type {string} */ value, /** @type {number} */ i) => {
        const text = { type: 'text', value };
        return i % 2 ? { type: 'element', tagName: 'span', properties: { className: ['junto'] }, children: [text] } : text;
      });
    });
  }
  return walk;
}
