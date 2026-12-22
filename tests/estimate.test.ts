import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATALOG } from '../src/components/cotizador/catalog.ts';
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

const items = CATALOG.flatMap((category) => category.items);

function job(name: string, count: number): Job {
  const item = items.find((item) => item.name === name);
  assert.ok(item, `Falta en el catálogo: ${name}`);
  return { ...item, count };
}

const example = [
  job('Cuadrilla de terminaciones', 3),
  job('Pintura interior', 40),
  job('Cerámica instalada', 12),
  job('Punto eléctrico nuevo', 4),
];

test('el total suma los mínimos y los máximos, y cuenta aparte lo que se cotiza en la visita', () => {
  assert.deepEqual(total(example), { price: [586_000, 1_015_000], pending: 1 });
  assert.deepEqual(total([]), { price: undefined, pending: 0 });
  assert.deepEqual(total([job('Pintura interior', 40)]), { price: undefined, pending: 1 });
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
  ];
  for (const [written, read] of cases) assert.equal(parseQuantity(written), read, `«${written}»`);
});

test('la unidad concuerda con la cantidad', () => {
  assert.equal(amountText(job('Supervisor de obra', 1)), '1 día');
  assert.equal(amountText(job('Supervisor de obra', 2)), '2 días');
  assert.equal(amountText(job('Punto eléctrico nuevo', 1)), '1 punto');
  assert.equal(amountText(job('Remodelación de baño', 2)), '2 baños');
  assert.equal(amountText(job('Cerámica instalada', 1200)), '1.200 m²');
  assert.equal(amountText(job('Fundación corrida', 1)), '1 m lineal');
});

test('el precio de cada trabajo dice por qué unidad es', () => {
  assert.equal(unitPrice(job('Cerámica instalada', 1)), '$18.000 a $35.000 por m²');
  assert.equal(unitPrice(job('Supervisor de obra', 1)), '$80.000 a $120.000 por día');
  assert.equal(unitPrice(job('Punto eléctrico nuevo', 1)), '$25.000 a $55.000 por punto');
  assert.equal(unitPrice(job('Pintura interior', 1)), 'Se cotiza en la visita');
});

test('el aviso dice qué falta y que no es una cotización', () => {
  const end =
    'Es una estimación, no una cotización: el precio definitivo queda por escrito después de la visita y puede ser distinto.';
  assert.equal(
    noticeText(example),
    `IVA incluido. Las jornadas no incluyen materiales. Falta sumar un trabajo que se cotiza en la visita. ${end}`,
  );
  assert.equal(noticeText([job('Cerámica instalada', 12)]), `IVA incluido. ${end}`);
  assert.equal(
    noticeText([job('Cerámica instalada', 12), job('Radier', 20), job('Segundo piso', 40)]),
    `IVA incluido. Falta sumar 2 trabajos que se cotizan en la visita. ${end}`,
  );
  assert.equal(
    noticeText([job('Radier', 20)]),
    'La visita no tiene costo. Después recibes el precio por escrito.',
  );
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

Estimación: $586.000 a $1.015.000, IVA incluido.`,
  );
  assert.equal(
    whatsappText([job('Radier', 1)]),
    `Hola, me interesa cotizar un proyecto con Innovatech.

1. Radier, 1 m²
Se cotiza en la visita`,
  );
  assert.equal(whatsappText([]), 'Hola, me interesa cotizar un proyecto con Innovatech.');
});

test('el correo lleva lo mismo, un trabajo por línea', () => {
  assert.equal(
    emailText(example),
    `1. Cuadrilla de terminaciones, 3 días: $270.000 a $375.000
2. Pintura interior, 40 m²: se cotiza en la visita
3. Cerámica instalada, 12 m²: $216.000 a $420.000
4. Punto eléctrico nuevo, 4 puntos: $100.000 a $220.000

Estimación: $586.000 a $1.015.000, IVA incluido.`,
  );
  assert.equal(emailText([job('Radier', 20)]), '1. Radier, 20 m²: se cotiza en la visita');
});
