// Las cuentas y los textos de la estimación. Son funciones sin página: las prueba
// tests/estimate.test.ts con `npm test`.
import { WHATSAPP_MESSAGE } from '../../lib/constants.ts';
import type { CatalogItem, Range } from './catalog.ts';

/** Un trabajo elegido, con su cantidad. */
export type Job = CatalogItem & { count: number };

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

/** «$18.000 a $35.000 por m²» */
export const unitPrice = ({ price, unit }: Pick<Job, 'price' | 'unit'>) =>
  price ? `${rangeText(price)} por ${ONE[unit] ?? unit}` : VISIT;

/** Lo que cuesta un trabajo con su cantidad. */
export const jobPrice = ({ price, count }: Job): Range | undefined => price && [price[0] * count, price[1] * count];

/** Entre cuánto y cuánto suman los trabajos con precio, y cuántos quedan para la visita. */
export function total(jobs: Job[]): { price?: Range; pending: number } {
  const prices = jobs.map(jobPrice).filter((price) => price !== undefined);
  const sum = (end: 0 | 1) => prices.reduce((all, price) => all + price[end], 0);
  return { price: prices.length ? [sum(0), sum(1)] : undefined, pending: jobs.length - prices.length };
}

/** Lo que un precio por jornada deja fuera, si hay alguno en la lista. */
const crewNotice = (jobs: Job[]) =>
  jobs.some(({ price, unit }) => price && unit === 'días') &&
  'Las jornadas no incluyen materiales, equipos mayores ni retiro de escombros.';

/** Lo que hay que saber del total. Va siempre junto a él. */
export function noticeText(jobs: Job[]): string {
  const { price, pending } = total(jobs);
  if (!price) return 'La visita no tiene costo. Después recibes el precio por escrito.';
  return [
    'IVA incluido.',
    crewNotice(jobs),
    pending === 1 && 'Falta sumar un trabajo que se cotiza en la visita.',
    pending > 1 && `Falta sumar ${pending} trabajos que se cotizan en la visita.`,
    'Es una estimación, no una cotización: el precio definitivo queda por escrito después de la visita y puede ser distinto.',
  ]
    .filter(Boolean)
    .join(' ');
}

/** Cómo cierran los mensajes: el total y lo que no cubre. */
function totalLine(jobs: Job[]) {
  const { price, pending } = total(jobs);
  if (!price) return;
  const line = `${pending ? 'Estimación parcial' : 'Estimación'}: ${rangeText(price)}, IVA incluido.`;
  return [line, crewNotice(jobs)].filter(Boolean).join(' ');
}

const jobLine = (job: Job, i: number) => `${i + 1}. ${job.name}, ${amountText(job)}`;

/** El mensaje que se manda por WhatsApp: el de siempre y, debajo, cada trabajo. */
export const whatsappText = (jobs: Job[]) =>
  [
    WHATSAPP_MESSAGE,
    ...jobs.map((job, i) => {
      const price = jobPrice(job);
      return `${jobLine(job, i)}\n${price ? rangeText(price) : VISIT}`;
    }),
    totalLine(jobs),
  ]
    .filter(Boolean)
    .join('\n\n');

/** La misma lista para el correo, un trabajo por línea. */
export const emailText = (jobs: Job[]) =>
  [
    jobs
      .map((job, i) => {
        const price = jobPrice(job);
        return `${jobLine(job, i)}: ${price ? rangeText(price) : VISIT.toLowerCase()}`;
      })
      .join('\n'),
    totalLine(jobs),
  ]
    .filter(Boolean)
    .join('\n\n');
