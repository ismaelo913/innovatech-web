import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Range } from '../src/components/cotizador/catalog.ts';
import {
  amountText,
  emailText,
  noticeText,
  parseQuantity,
  total,
  unitPrice,
  whatsappText,
  type Job,
} from '../src/components/cotizador/estimate.ts';

// Trabajos de ejemplo con precios propios: cambiar los del catálogo no toca estas pruebas
const sample =
  (name: string, unit: string, price?: Range) =>
  (count: number): Job => ({ name, description: '', unit, price, count });

const crew = sample('Cuadrilla de terminaciones', 'días', [90_000, 125_000]);
const paint = sample('Pintura interior', 'm²');
const tiles = sample('Cerámica instalada', 'm²', [18_000, 35_000]);
const outlets = sample('Punto eléctrico nuevo', 'puntos', [25_000, 55_000]);
const slab = sample('Radier', 'm²');

const example = [crew(3), paint(40), tiles(12), outlets(4)];

test('el total suma los mínimos y los máximos, y cuenta aparte lo que se cotiza en la visita', () => {
  assert.deepEqual(total(example), { price: [586_000, 1_015_000], pending: 1 });
  assert.deepEqual(total([]), { price: undefined, pending: 0 });
  assert.deepEqual(total([paint(40)]), { price: undefined, pending: 1 });
});

test('las cantidades se leen como se escriben en Chile', () => {
  const cases: [written: string, read: number][] = [
    ['40', 40],
    [' 40 ', 40],
    ['40 m2', 40],
    ['aprox. 40', 40],
    ['2.500', 2500],
    ['2,500', 2500],
    ['1.200,5', 1201],
    ['1,200.5', 1201],
    // Con decimales se redondea hacia arriba: media jornada o medio metro también cuestan
    ['12,5', 13],
    ['12.5', 13],
    ['0,5', 1],
    ['12.', 12],
    ['12,0', 12],
    ['0', 0],
    ['', 0],
    ['-3', 3],
    ['abc', 0],
    ['.', 0],
    ['999999999', 99_999],
    ['.5', 1],
    [',5', 1],
    ['1.5.', 2],
    ['1 500', 1500],
    ['12\u00a0000 m2', 12_000],
    ['2 de 40', 2],
  ];
  for (const [written, read] of cases) assert.equal(parseQuantity(written), read, `«${written}»`);
});

test('la unidad concuerda con la cantidad', () => {
  assert.equal(amountText(crew(1)), '1 día');
  assert.equal(amountText(crew(2)), '2 días');
  assert.equal(amountText(outlets(1)), '1 punto');
  assert.equal(amountText(tiles(1200)), '1.200 m²');
  assert.equal(amountText({ count: 1, unit: 'm lineales' }), '1 m lineal');
});

test('el precio de cada trabajo dice por qué unidad es', () => {
  assert.equal(unitPrice(tiles(1)), '$18.000 a $35.000 por m²');
  assert.equal(unitPrice(crew(1)), '$90.000 a $125.000 por día');
  assert.equal(unitPrice(outlets(1)), '$25.000 a $55.000 por punto');
  assert.equal(unitPrice(paint(1)), 'Se cotiza en la visita');
});

test('el aviso dice qué falta y que no es una cotización', () => {
  const end =
    'Es una estimación, no una cotización: el precio definitivo queda por escrito después de la visita y puede ser distinto.';
  assert.equal(
    noticeText(example),
    `IVA incluido. Las jornadas no incluyen materiales, equipos mayores ni retiro de escombros. Falta sumar un trabajo que se cotiza en la visita. ${end}`,
  );
  assert.equal(noticeText([tiles(12)]), `IVA incluido. ${end}`);
  assert.equal(
    noticeText([tiles(12), slab(20), paint(40)]),
    `IVA incluido. Falta sumar 2 trabajos que se cotizan en la visita. ${end}`,
  );
  assert.equal(noticeText([slab(20)]), 'La visita no tiene costo. Después recibes el precio por escrito.');
});

test('el mensaje de WhatsApp lleva cada trabajo con su precio, y el total', () => {
  assert.equal(
    whatsappText(example),
    `Hola, me interesa cotizar un proyecto con Innovatech.

1. Cuadrilla de terminaciones, 3 días
$270.000 a $375.000

2. Pintura interior, 40 m²
Se cotiza en la visita

3. Cerámica instalada, 12 m²
$216.000 a $420.000

4. Punto eléctrico nuevo, 4 puntos
$100.000 a $220.000

Estimación parcial: $586.000 a $1.015.000, IVA incluido. Las jornadas no incluyen materiales, equipos mayores ni retiro de escombros.`,
  );
  assert.equal(
    whatsappText([slab(1)]),
    `Hola, me interesa cotizar un proyecto con Innovatech.

1. Radier, 1 m²
Se cotiza en la visita`,
  );
  assert.equal(whatsappText([]), 'Hola, me interesa cotizar un proyecto con Innovatech.');
  // Sin jornadas ni trabajos por cotizar, el cierre es solo el total
  assert.match(whatsappText([tiles(12)]), /\n\nEstimación: \$216\.000 a \$420\.000, IVA incluido\.$/);
});

test('el correo lleva lo mismo, un trabajo por línea', () => {
  assert.equal(
    emailText(example),
    `1. Cuadrilla de terminaciones, 3 días: $270.000 a $375.000
2. Pintura interior, 40 m²: se cotiza en la visita
3. Cerámica instalada, 12 m²: $216.000 a $420.000
4. Punto eléctrico nuevo, 4 puntos: $100.000 a $220.000

Estimación parcial: $586.000 a $1.015.000, IVA incluido. Las jornadas no incluyen materiales, equipos mayores ni retiro de escombros.`,
  );
  assert.equal(emailText([slab(20)]), '1. Radier, 20 m²: se cotiza en la visita');
});
