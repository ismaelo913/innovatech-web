// Los precios del Cotizador y los de los artículos son los mismos. Si cambias uno,
// esta prueba avisa qué falta cambiar.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CATALOG } from '../src/components/cotizador/catalog.ts';
import { ONE } from '../src/components/cotizador/estimate.ts';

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

const places: [job: string, price: 'labor' | 'complete', text: string, after: string][] = [
  ['Cuadrilla de obra gruesa', 'labor', crews, '### 1. Cuadrilla de albañilería'],
  ['Cuadrilla de hormigón', 'labor', crews, '### 2. Cuadrilla de hormigón'],
  ['Cuadrilla de terminaciones', 'labor', crews, '### 3. Cuadrilla de terminaciones'],
  ['Cuadrilla de terminaciones', 'labor', kitchen, '| Cuadrilla terminaciones'],
  ['Cuadrilla de montaje de acero', 'labor', crews, '### 4. Cuadrilla de estructura metálica'],
  ['Supervisor de obra', 'labor', crews, '### 5. Supervisor de obra'],
  ['Cerámica instalada', 'complete', kitchen, '| Cerámica básica instalada'],
  ['Porcelanato instalado', 'complete', kitchen, '| Porcelanato premium instalado'],
  ['Punto eléctrico nuevo', 'labor', kitchen, '| Punto eléctrico nuevo (solo mano de obra)'],
];

const job = (name: string) => items.find((item) => item.name === name)!;

for (const [name, price, text, after] of places) {
  test(`${name}: el Cotizador dice lo mismo que «${after}»`, () => {
    assert.deepEqual(job(name)[price], published(text, after));
  });
}

test('la diferencia entre cerámica y porcelanato del artículo sale de sus precios', () => {
  const [, most, meters] = kitchen.match(/hasta CLP \$([\d.]+)\*\* en una cocina de (\d+) m² de muro/) ?? [];
  const more = job('Porcelanato instalado').complete![1] - job('Cerámica instalada').complete![0];
  assert.equal(most?.replaceAll('.', ''), String(more * Number(meters)));
});

test('cada precio va de menos a más, en pesos enteros', () => {
  for (const { name, labor, complete } of items) {
    for (const price of [labor, complete]) {
      if (!price) continue;
      const [from, to] = price;
      assert.ok(from > 0 && from < to, name);
      assert.ok(price.every(Number.isInteger), name);
    }
    // Con los materiales no puede costar menos que la mano de obra sola
    if (labor && complete) assert.ok(complete[0] >= labor[0] && complete[1] >= labor[1], name);
  }
});

test('cada unidad que cambia con la cantidad tiene su singular', () => {
  for (const { name, unit } of items) {
    if (['m²', 'm³', 'ml', 'kg'].includes(unit)) continue;
    assert.ok(ONE[unit], `${name}: agrega el singular de «${unit}» en ONE, de estimate.ts`);
  }
});

test('no hay dos trabajos con el mismo nombre', () => {
  assert.equal(new Set(items.map(({ name }) => name)).size, items.length);
});
