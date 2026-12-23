import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CATALOG } from '../src/components/cotizador/catalog.ts';
import {
  amountText,
  coverage,
  jobPrice,
  noticeText,
  pesos,
  startsWithMaterials,
  total,
  type Job,
} from '../src/components/cotizador/estimate.ts';
import { estimatePdf } from '../src/components/cotizador/estimatePdf.ts';
import { readFont } from '../src/lib/pdf.ts';
import { capital } from '../src/lib/utils.ts';

const asset = (path: string) => readFileSync(new URL(`../src/assets/${path}`, import.meta.url));
const font = (name: string) => new Uint8Array(asset(`fonts/pdf/${name}.ttf`)).buffer;

const assets = {
  title: font('saira-titulos'),
  data: font('saira-620'),
  text: font('archivo-400'),
  logo: asset('brand/logo-on-light.svg').toString(),
};

const all: Job[] = CATALOG.flatMap(({ items }) => items).map((item) => ({
  ...item,
  count: 12,
  withMaterials: startsWithMaterials(item),
}));
const make = (jobs: Job[]) => Buffer.from(estimatePdf(jobs, assets, new Date(2026, 11, 22))).toString('latin1');

/** Las líneas de texto dibujadas, en orden. */
const drawn = (pdf: string) =>
  [...pdf.matchAll(/<([0-9a-f]*)> Tj/g)].map(([, hex]) =>
    new TextDecoder('windows-1252').decode(Buffer.from(hex, 'hex')),
  );

test('trae cada trabajo con su cantidad y su precio, y el mismo total de la página', () => {
  const lines = drawn(make(all));
  const text = lines.join(' ');
  for (const job of all) {
    assert.ok(text.includes(job.name), job.name);
    assert.ok(lines.includes(amountText(job)), job.name);
    const price = jobPrice(job);
    if (price) assert.ok(lines.includes(`a ${pesos(price[1])}`), job.name);
  }
  const [from, to] = total(all).price!;
  assert.ok(lines.includes(`Entre ${pesos(from)} y ${pesos(to)}`));
  assert.ok(text.includes(noticeText(all)));
  assert.ok(lines.includes('22 de diciembre de 2026'));
});

test('cada trabajo se puede dibujar con y sin materiales', () => {
  for (const withMaterials of [true, false]) {
    const jobs = all.map((job) => ({ ...job, withMaterials }));
    const text = drawn(make(jobs)).join(' ');
    for (const job of jobs) {
      const said = coverage(job);
      if (said) assert.ok(text.includes(capital(said)), `${job.name}: ${said}`);
    }
  }
});

/** Un trabajo de ejemplo: cambiar los del catálogo no toca las pruebas que lo usan. */
const sample = (rest: Partial<Job>): Job => ({
  name: 'Trabajo',
  description: 'Qué se hace',
  unit: 'm²',
  count: 2,
  withMaterials: false,
  ...rest,
});

test('dice si cada precio es solo la mano de obra o va con materiales', () => {
  const said = (rest: Partial<Job>) => drawn(make([sample(rest)]));
  const price = [10, 20] as const;
  assert.ok(said({ labor: price }).includes('Solo mano de obra'));
  assert.ok(said({ labor: price, withMaterials: true }).includes('+ materiales por cotizar'));
  assert.ok(said({ complete: price, materials: 'cerámica', withMaterials: true }).includes('Con cerámica'));
  assert.ok(said({ complete: price }).includes('Solo mano de obra'));
});

test('lo que cubre un precio sigue en otra línea si es largo, sin llegar al monto', () => {
  const materials = 'cable, cajas, módulos, tapas y canaleta a la vista por el muro';
  const lines = drawn(make([sample({ materials, withMaterials: true })]));
  assert.ok(!lines.includes(`Con ${materials}`));
  assert.ok(lines.join(' ').includes(`Con ${materials}`));
});

test('una lista corta cabe en una hoja y la completa sigue en otra', () => {
  const pages = (pdf: string) => pdf.match(/\/Type \/Page\b/g)?.length;
  assert.equal(pages(make(all.slice(0, 4))), 1);
  assert.ok(pages(make(all))! > 1);
});

test('el total no queda solo en la última hoja: va con el último trabajo', () => {
  for (let count = 1; count <= all.length; count++) {
    const sheets = [...make(all.slice(0, count)).matchAll(/stream\n([\s\S]*?)\nendstream/g)]
      .map(([, content]) => drawn(content))
      .filter((lines) => lines.length);
    assert.ok(sheets.at(-1)!.join(' ').includes(all[count - 1].name), `con ${count} trabajos`);
  }
});

test('un nombre largo sigue en otra línea, sin llegar a la cantidad', () => {
  const name = 'Remodelación de cocina con muebles, cubierta y artefactos';
  const lines = drawn(make([{ ...all[0], name }]));
  assert.ok(!lines.includes(name));
  assert.ok(lines.join(' ').includes(name));
});

test('sin precios no hay total que mostrar', () => {
  const lines = drawn(make(all.slice(0, 3).map((job) => ({ ...job, labor: undefined }))));
  assert.ok(!lines.some((line) => line.startsWith('Entre ')));
  assert.ok(lines.includes('Se cotiza'));
});

test('el índice del archivo apunta a cada objeto', () => {
  const pdf = make(all);
  const start = Number(pdf.match(/startxref\n(\d+)\n%%EOF/)?.[1]);
  assert.ok(pdf.startsWith('xref', start));
  const offsets = [...pdf.slice(start).matchAll(/^(\d{10}) 00000 n $/gm)].map(([, offset]) => Number(offset));
  assert.ok(offsets.length > 10);
  offsets.forEach((offset, i) => assert.ok(pdf.startsWith(`${i + 1} 0 obj\n`, offset), `objeto ${i + 1}`));
  for (const [, length, data] of pdf.matchAll(/\/Length (\d+)[^>]*>>\nstream\n([\s\S]*?)\nendstream/g)) {
    assert.equal(data.length, Number(length));
  }
});

test('una letra que no se puede dibujar se dice, no se omite', () => {
  assert.throws(() => make([{ ...all[0], name: 'Obra ✓' }]), /✓/);
});

test('los anchos salen del archivo de la letra', () => {
  const { widths } = readFont('Datos', assets.data);
  assert.equal(widths['0'.charCodeAt(0)], 665);
  assert.equal(widths['$'.charCodeAt(0)], 538);
});
