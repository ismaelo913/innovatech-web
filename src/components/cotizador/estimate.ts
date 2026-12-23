// Las cuentas y los textos de la estimación. Son funciones sin página: las prueba
// tests/estimate.test.ts con `npm test`.
import { WHATSAPP_MESSAGE } from '../../lib/constants.ts';
import type { CatalogItem, Range } from './catalog.ts';

/** Un trabajo elegido: cuánto, y si va con los materiales o solo la mano de obra. */
export type Job = CatalogItem & { count: number; withMaterials: boolean };

const VISIT = 'Se cotiza en la visita';
const MAX = 99_999;

/** Unidades que cambian con la cantidad: «1 día», «2 días». Las demás (m², kg) no. */
export const ONE: Record<string, string> = {
  días: 'día',
  baños: 'baño',
  puntos: 'punto',
  circuitos: 'circuito',
  tableros: 'tablero',
  luminarias: 'luminaria',
  'm lineales': 'm lineal',
};

/** «12500» → «12.500» */
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');

export const pesos = (n: number) => `$${thousands(n)}`;

export const rangeText = ([from, to]: Range) => `${pesos(from)} a ${pesos(to)}`;

/** Lo que alguien escribió como cantidad: «2.500» y «2 500» son dos mil quinientos,
    «12,5» son doce y medio, y de «40 m2» vale el 40. Va en unidades enteras, hacia arriba. */
export function parseQuantity(text: string): number {
  const together = text.replace(/(\d)\s(?=\d{3}(?!\d))/g, '$1');
  const written = together.match(/(?:^\s*[.,])?\d+(?:[.,]\d+)*/)?.[0] ?? '';
  const isGrouped = /^[1-9]\d{0,2}([.,]\d{3})+$/.test(written);
  const decimals = isGrouped ? -1 : Math.max(written.lastIndexOf('.'), written.lastIndexOf(','));
  const digits = (part: string) => part.replace(/\D/g, '');
  const value =
    decimals < 0
      ? Number(digits(written))
      : Number(`${digits(written.slice(0, decimals))}.${digits(written.slice(decimals))}`);
  return Math.min(MAX, Math.ceil(value));
}

type Amount = Pick<Job, 'count' | 'unit'>;

/** «día» o «días», según la cantidad. */
export const unitText = ({ count, unit }: Amount) => (count === 1 && ONE[unit]) || unit;

/** «3 días» */
export const amountText = (amount: Amount) => `${thousands(amount.count)} ${unitText(amount)}`;

/** Si un trabajo parte con los materiales al elegirlo: con lo que tenga precio. Sin precio,
    parte con ellos, salvo las jornadas, que son mano de obra. */
export const startsWithMaterials = ({ labor, complete, unit, materials }: CatalogItem) =>
  materials !== false && !labor && (!!complete || unit !== 'días');

/** El precio de cada unidad según lo elegido. Si no lleva materiales, el que tenga. */
const rate = ({ labor, complete, materials, withMaterials }: Job) =>
  withMaterials || materials === false ? (complete ?? labor) : labor;

/** Con los materiales, pero sin su precio: se suma la mano de obra y ellos quedan para la visita. */
const lacksMaterials = ({ labor, complete, withMaterials }: Job) => withMaterials && !complete && !!labor;

const perUnit = (price: Range, unit: string) => `${rangeText(price)} por ${ONE[unit] ?? unit}`;

/** «$18.000 a $35.000 por m²» */
export function unitPrice(job: Job): string {
  const price = rate(job);
  return price ? perUnit(price, job.unit) : VISIT;
}

const LABOR_ONLY = 'solo mano de obra';
const materialsText = ({ materials }: CatalogItem) => `con ${materials || 'materiales'}`;

/** «con cerámica básica, sin sacar lo antiguo». Lo que no lleva materiales no habla de ellos. */
const coversText = ({ materials, excludes }: CatalogItem, what?: string) =>
  [materials !== false && what, excludes && `sin ${excludes}`].filter(Boolean).join(', ') || undefined;

/** Los precios de un trabajo en la lista, cada uno con lo que cubre. Que una jornada es
    solo mano de obra lo dice la nota de las cuadrillas. */
export function listPrices(item: CatalogItem): { price: string; covers?: string }[] {
  const { labor, complete, unit } = item;
  const lines = [];
  if (labor) {
    lines.push({ price: perUnit(labor, unit), covers: coversText(item, unit === 'días' ? undefined : LABOR_ONLY) });
  }
  if (complete) lines.push({ price: perUnit(complete, unit), covers: coversText(item, materialsText(item)) });
  return lines.length ? lines : [{ price: VISIT }];
}

/** Lo que cuesta un trabajo con su cantidad. */
export function jobPrice(job: Job): Range | undefined {
  const price = rate(job);
  return price && [price[0] * job.count, price[1] * job.count];
}

/** Qué cubre el precio de un trabajo. Va siempre junto a él. */
export function coverage(job: Job): string | undefined {
  if (lacksMaterials(job)) return coversText(job, '+ materiales por cotizar');
  return coversText(job, job.withMaterials ? materialsText(job) : LABOR_ONLY);
}

/** Lo que pasa con el precio de un trabajo al poner o quitar los materiales, si uno de los
    dos no lo tiene. */
export function pendingNote(job: Job): string | undefined {
  if (lacksMaterials(job)) return 'Los materiales se cotizan en la visita';
  if (job.complete && !rate(job)) return 'Sin materiales, se cotiza en la visita';
}

/** Entre cuánto y cuánto suman los trabajos con precio, y si falta algo por cotizar. */
export function total(jobs: Job[]): { price?: Range; partial: boolean } {
  const prices = jobs.map(jobPrice).filter((price) => price !== undefined);
  const sum = (end: 0 | 1) => prices.reduce((all, price) => all + price[end], 0);
  return {
    price: prices.length ? [sum(0), sum(1)] : undefined,
    partial: prices.length < jobs.length || jobs.some(lacksMaterials),
  };
}

/** Lo que un precio por jornada deja fuera, si hay alguno en la lista. */
const crewNotice = (jobs: Job[]) =>
  jobs.some((job) => job.unit === 'días' && rate(job)) &&
  'Las jornadas no incluyen equipos mayores ni retiro de escombros.';

/** Lo que el total todavía no suma. */
function missingNotice(jobs: Job[]) {
  const unpriced = jobs.filter((job) => !rate(job)).length;
  const materials = jobs.some(lacksMaterials);
  if (!unpriced && !materials) return;
  const what = [unpriced === 1 ? 'un trabajo' : unpriced && `${unpriced} trabajos`, materials && 'materiales'];
  const verb = unpriced === 1 && !materials ? 'se cotiza' : 'se cotizan';
  return `Falta sumar ${what.filter(Boolean).join(' y ')} que ${verb} en la visita.`;
}

/** Lo que hay que saber del total. Va siempre junto a él. */
export function noticeText(jobs: Job[]): string {
  if (!total(jobs).price) return 'La visita no tiene costo. Después recibes el precio por escrito.';
  return [
    'IVA incluido.',
    crewNotice(jobs),
    missingNotice(jobs),
    'Es una estimación, no una cotización: el precio definitivo queda por escrito después de la visita y puede ser distinto.',
  ]
    .filter(Boolean)
    .join(' ');
}

/** Cómo cierran los mensajes: el total y lo que no cubre. */
function totalLine(jobs: Job[]) {
  const { price, partial } = total(jobs);
  if (!price) return;
  const line = `${partial ? 'Estimación parcial' : 'Estimación'}: ${rangeText(price)}, IVA incluido.`;
  return [line, crewNotice(jobs)].filter(Boolean).join(' ');
}

const jobLine = (job: Job, i: number) => `${i + 1}. ${job.name}, ${amountText(job)}`;

/** «$100.000 a $220.000, solo mano de obra» */
function priceLine(job: Job) {
  const price = jobPrice(job);
  const covers = coverage(job);
  return [price ? rangeText(price) : VISIT, covers].filter(Boolean).join(covers?.startsWith('+') ? ' ' : ', ');
}

/** El mensaje que se manda por WhatsApp: el de siempre y, debajo, cada trabajo. */
export const whatsappText = (jobs: Job[]) =>
  [
    WHATSAPP_MESSAGE,
    ...jobs.map((job, i) => `${jobLine(job, i)}\n${priceLine(job)}`),
    totalLine(jobs),
  ]
    .filter(Boolean)
    .join('\n\n');

/** La misma lista para el correo, un trabajo por línea. */
export const emailText = (jobs: Job[]) =>
  [
    jobs.map((job, i) => `${jobLine(job, i)}: ${priceLine(job).replace(VISIT, VISIT.toLowerCase())}`).join('\n'),
    totalLine(jobs),
  ]
    .filter(Boolean)
    .join('\n\n');
