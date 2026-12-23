import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CatalogItem } from '../src/components/cotizador/catalog.ts';
import {
  amountText,
  coverage,
  emailText,
  jobPrice,
  listPrices,
  noticeText,
  parseQuantity,
  pendingNote,
  startsWithMaterials,
  total,
  unitPrice,
  whatsappText,
  type Job,
} from '../src/components/cotizador/estimate.ts';

// Trabajos de ejemplo con precios propios: cambiar los del catálogo no toca estas pruebas
const sample = (name: string, unit: string, rest: Partial<CatalogItem> = {}) => {
  const item: CatalogItem = { name, description: '', unit, ...rest };
  return (count: number, withMaterials = startsWithMaterials(item)): Job => ({ ...item, count, withMaterials });
};

const crew = sample('Cuadrilla de terminaciones', 'días', { labor: [90_000, 125_000] });
const supervisor = sample('Supervisor de obra', 'días', { labor: [80_000, 120_000], materials: false });
const paint = sample('Pintura interior', 'm²');
const tiles = sample('Cerámica instalada', 'm²', {
  complete: [18_000, 35_000],
  materials: 'cerámica básica',
  excludes: 'sacar lo antiguo',
});
const outlets = sample('Punto eléctrico nuevo', 'puntos', { labor: [25_000, 55_000] });
const lamps = sample('Lámpara', 'puntos', { labor: [10_000, 20_000], complete: [30_000, 60_000] });
const slab = sample('Radier', 'm²');

const example = [crew(3), paint(40), tiles(12), outlets(4)];

test('la lista dice qué cubre cada precio', () => {
  assert.deepEqual(listPrices(outlets(1)), [{ price: '$25.000 a $55.000 por punto', covers: 'solo mano de obra' }]);
  assert.deepEqual(listPrices(tiles(1)), [
    { price: '$18.000 a $35.000 por m²', covers: 'con cerámica básica, sin sacar lo antiguo' },
  ]);
  assert.deepEqual(listPrices(lamps(1)), [
    { price: '$10.000 a $20.000 por punto', covers: 'solo mano de obra' },
    { price: '$30.000 a $60.000 por punto', covers: 'con materiales' },
  ]);
  // Lo de las jornadas lo dice la nota de su categoría; quien supervisa no usa materiales
  assert.deepEqual(listPrices(crew(1)), [{ price: '$90.000 a $125.000 por día', covers: undefined }]);
  assert.deepEqual(listPrices(supervisor(1)), [{ price: '$80.000 a $120.000 por día', covers: undefined }]);
  assert.deepEqual(listPrices(paint(1)), [{ price: 'Se cotiza en la visita' }]);
});

test('el total suma los mínimos y los máximos, y avisa si falta algo por cotizar', () => {
  assert.deepEqual(total(example), { price: [586_000, 1_015_000], partial: true });
  assert.deepEqual(total([]), { price: undefined, partial: false });
  assert.deepEqual(total([paint(40)]), { price: undefined, partial: true });
  assert.deepEqual(total([crew(3), tiles(12)]), { price: [486_000, 795_000], partial: false });
});

test('cada trabajo parte con lo que tiene precio', () => {
  assert.equal(outlets(1).withMaterials, false);
  assert.equal(tiles(1).withMaterials, true);
  // Sin precio, con los materiales; una jornada es mano de obra
  assert.equal(paint(1).withMaterials, true);
  assert.equal(sample('Cuadrilla de carpintería', 'días')(1).withMaterials, false);
  assert.equal(supervisor(1).withMaterials, false);
  assert.equal(lamps(1).withMaterials, false);
});

test('un trabajo con precio siempre lo suma al elegirlo', () => {
  const [labor, complete] = [[10, 20], [30, 60]] as const;
  for (const unit of ['días', 'm²']) {
    for (const materials of [undefined, 'cerámica básica', false] as const) {
      for (const prices of [{ labor }, { complete }, { labor, complete }]) {
        const job = sample('Trabajo', unit, { materials, ...prices })(1);
        assert.ok(jobPrice(job), JSON.stringify(job));
      }
    }
  }
});

test('un trabajo que no lleva materiales no habla de ellos: solo de lo que deja fuera', () => {
  const removal = sample('Retiro', 'm²', { labor: [10, 20], materials: false });
  assert.deepEqual(listPrices(removal(1)), [{ price: '$10 a $20 por m²', covers: undefined }]);
  assert.equal(coverage(removal(1)), undefined);
  const bare = sample('Retiro', 'm²', { labor: [10, 20], materials: false, excludes: 'botar los escombros' });
  assert.deepEqual(listPrices(bare(1)), [{ price: '$10 a $20 por m²', covers: 'sin botar los escombros' }]);
  assert.equal(coverage(bare(1)), 'sin botar los escombros');
});

test('solo mano de obra o con materiales: cada uno con su precio', () => {
  assert.deepEqual(jobPrice(lamps(2, false)), [20_000, 40_000]);
  assert.deepEqual(jobPrice(lamps(2, true)), [60_000, 120_000]);
  assert.deepEqual(total([lamps(2, true)]), { price: [60_000, 120_000], partial: false });
  assert.equal(coverage(lamps(2, false)), 'solo mano de obra');
  assert.equal(coverage(lamps(2, true)), 'con materiales');
  assert.equal(coverage(tiles(2)), 'con cerámica básica, sin sacar lo antiguo');
  assert.equal(coverage(supervisor(2)), undefined);
});

test('materiales sin precio: suma la mano de obra y dice que faltan', () => {
  const job = outlets(4, true);
  assert.deepEqual(jobPrice(job), [100_000, 220_000]);
  assert.deepEqual(total([job]), { price: [100_000, 220_000], partial: true });
  assert.equal(coverage(job), '+ materiales por cotizar');
  assert.equal(pendingNote(job), 'Los materiales se cotizan en la visita');
  assert.equal(pendingNote(outlets(4)), undefined);
});

test('mano de obra sin precio: no se cobra lo que vale con materiales', () => {
  const job = tiles(12, false);
  assert.equal(jobPrice(job), undefined);
  assert.deepEqual(total([job]), { price: undefined, partial: true });
  assert.equal(coverage(job), 'solo mano de obra, sin sacar lo antiguo');
  assert.equal(pendingNote(job), 'Sin materiales, se cotiza en la visita');
  assert.equal(pendingNote(tiles(12)), undefined);
  // El que no tiene ningún precio ya lo dice en la lista
  assert.equal(pendingNote(paint(40, false)), undefined);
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
  assert.equal(unitPrice(tiles(1, false)), 'Se cotiza en la visita');
  assert.equal(unitPrice(outlets(1, true)), '$25.000 a $55.000 por punto');
  assert.equal(unitPrice(lamps(1, true)), '$30.000 a $60.000 por punto');
});

test('el aviso dice qué falta y que no es una cotización', () => {
  const end =
    'Es una estimación, no una cotización: el precio definitivo queda por escrito después de la visita y puede ser distinto.';
  assert.equal(
    noticeText(example),
    `IVA incluido. Las jornadas no incluyen equipos mayores ni retiro de escombros. Falta sumar un trabajo que se cotiza en la visita. ${end}`,
  );
  assert.equal(noticeText([tiles(12)]), `IVA incluido. ${end}`);
  assert.equal(
    noticeText([tiles(12), slab(20), paint(40)]),
    `IVA incluido. Falta sumar 2 trabajos que se cotizan en la visita. ${end}`,
  );
  assert.equal(noticeText([slab(20)]), 'La visita no tiene costo. Después recibes el precio por escrito.');
  assert.equal(noticeText([outlets(4)]), `IVA incluido. ${end}`);
  assert.equal(
    noticeText([outlets(4, true)]),
    `IVA incluido. Falta sumar materiales que se cotizan en la visita. ${end}`,
  );
  assert.equal(
    noticeText([outlets(4, true), slab(20)]),
    `IVA incluido. Falta sumar un trabajo y materiales que se cotizan en la visita. ${end}`,
  );
});

test('el mensaje de WhatsApp lleva cada trabajo con su precio, y el total', () => {
  assert.equal(
    whatsappText(example),
    `Hola, me interesa cotizar un proyecto con Innovatech.

1. Cuadrilla de terminaciones, 3 días
$270.000 a $375.000, solo mano de obra

2. Pintura interior, 40 m²
Se cotiza en la visita, con materiales

3. Cerámica instalada, 12 m²
$216.000 a $420.000, con cerámica básica, sin sacar lo antiguo

4. Punto eléctrico nuevo, 4 puntos
$100.000 a $220.000, solo mano de obra

Estimación parcial: $586.000 a $1.015.000, IVA incluido. Las jornadas no incluyen equipos mayores ni retiro de escombros.`,
  );
  assert.equal(
    whatsappText([outlets(4, true), tiles(12, false), supervisor(1)]),
    `Hola, me interesa cotizar un proyecto con Innovatech.

1. Punto eléctrico nuevo, 4 puntos
$100.000 a $220.000 + materiales por cotizar

2. Cerámica instalada, 12 m²
Se cotiza en la visita, solo mano de obra, sin sacar lo antiguo

3. Supervisor de obra, 1 día
$80.000 a $120.000

Estimación parcial: $180.000 a $340.000, IVA incluido. Las jornadas no incluyen equipos mayores ni retiro de escombros.`,
  );
  assert.equal(
    whatsappText([slab(1)]),
    `Hola, me interesa cotizar un proyecto con Innovatech.

1. Radier, 1 m²
Se cotiza en la visita, con materiales`,
  );
  assert.equal(whatsappText([]), 'Hola, me interesa cotizar un proyecto con Innovatech.');
  // Sin jornadas ni trabajos por cotizar, el cierre es solo el total
  assert.match(whatsappText([tiles(12)]), /\n\nEstimación: \$216\.000 a \$420\.000, IVA incluido\.$/);
});

test('el correo lleva lo mismo, un trabajo por línea', () => {
  assert.equal(
    emailText(example),
    `1. Cuadrilla de terminaciones, 3 días: $270.000 a $375.000, solo mano de obra
2. Pintura interior, 40 m²: se cotiza en la visita, con materiales
3. Cerámica instalada, 12 m²: $216.000 a $420.000, con cerámica básica, sin sacar lo antiguo
4. Punto eléctrico nuevo, 4 puntos: $100.000 a $220.000, solo mano de obra

Estimación parcial: $586.000 a $1.015.000, IVA incluido. Las jornadas no incluyen equipos mayores ni retiro de escombros.`,
  );
  assert.equal(emailText([slab(20)]), '1. Radier, 20 m²: se cotiza en la visita, con materiales');
  assert.equal(
    emailText([outlets(1, true)]).split('\n')[0],
    '1. Punto eléctrico nuevo, 1 punto: $25.000 a $55.000 + materiales por cotizar',
  );
});
