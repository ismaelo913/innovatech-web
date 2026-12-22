// Los precios del Cotizador y los de los artículos son los mismos. Si cambias uno,
// esta prueba avisa qué falta cambiar.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CATALOG } from '../src/components/cotizador/catalog.ts';
import { amountText } from '../src/components/cotizador/estimate.ts';

const items = CATALOG.flatMap((category) => category.items);
const article = (name: string) => readFileSync(new URL(`../src/content/blog/${name}.md`, import.meta.url), 'utf8');

const crews = article('cuadrillas-construccion-santiago-tipos-precios');
const kitchen = article('cuanto-cuesta-remodelar-cocina-santiago');

/** Primer «$95.000 – $130.000» que viene después de un texto. */
function published(text: string, after: string) {
  const start = text.indexOf(after);
  assert.notEqual(start, -1, `No está en el artículo: ${after}`);
  const [, from, to] = text.slice(start).match(/\$([\d.]+) – \$([\d.]+)/) ?? [];
  return [from, to].map((value) => Number(value.replaceAll('.', '')));
}

const places: [job: string, text: string, after: string][] = [
  ['Cuadrilla de obra gruesa', crews, '### 1. Cuadrilla de albañilería'],
  ['Cuadrilla de hormigón', crews, '### 2. Cuadrilla de hormigón'],
  ['Cuadrilla de terminaciones', crews, '### 3. Cuadrilla de terminaciones'],
  ['Cuadrilla de terminaciones', kitchen, '| Cuadrilla terminaciones'],
  ['Cuadrilla de montaje de acero', crews, '### 4. Cuadrilla de estructura metálica'],
  ['Supervisor de obra', crews, '### 5. Supervisor de obra'],
  ['Cerámica instalada', kitchen, '| Cerámica básica instalada'],
  ['Porcelanato instalado', kitchen, '| Porcelanato premium instalado'],
  ['Punto eléctrico nuevo', kitchen, '| Punto eléctrico nuevo'],
];

for (const [name, text, after] of places) {
  test(`${name}: el Cotizador dice lo mismo que «${after}»`, () => {
    assert.deepEqual(items.find((item) => item.name === name)?.price, published(text, after));
  });
}

test('cada precio va de menos a más, en pesos enteros', () => {
  for (const { name, price } of items) {
    if (!price) continue;
    const [from, to] = price;
    assert.ok(from > 0 && from < to, name);
    assert.ok(price.every(Number.isInteger), name);
  }
});

test('cada unidad que cambia con la cantidad tiene su singular', () => {
  for (const { name, unit } of items) {
    if (['m²', 'm³', 'kg'].includes(unit)) continue;
    assert.notEqual(amountText({ count: 1, unit }), `1 ${unit}`, `${name}: agrega el singular de «${unit}» en estimate.ts`);
  }
});

test('no hay dos trabajos con el mismo nombre', () => {
  assert.equal(new Set(items.map(({ name }) => name)).size, items.length);
});
