// La estimación en una hoja para guardar, hermana del PDF del checklist: el cable baja
// por la izquierda, saca una rama a cada trabajo y termina en WhatsApp.
import { SITE } from '../../lib/constants.ts';
import { Page, readFont, textWidth, wrap, writePdf, type Style } from '../../lib/pdf.ts';
import { capital, whatsappUrl } from '../../lib/utils.ts';
import {
  amountText,
  coverage,
  jobPrice,
  noticeText,
  pesos,
  total,
  unitPrice,
  whatsappText,
  type Job,
} from './estimate.ts';

export interface Assets {
  /** Archivos TTF de src/assets/fonts/pdf: títulos, datos y texto corrido. */
  title: ArrayBuffer;
  data: ArrayBuffer;
  text: ArrayBuffer;
  /** El logo para fondo claro, en SVG. */
  logo: string;
}

const INK = '#23272a';
const GREY = '#434a4f';
const ORANGE = '#f67914';
const RULE = '#bdb7ac';

// Columnas: el cable, cada trabajo, su cantidad y su precio, que termina en el margen
const LEFT = 40;
const JOB = 70;
const AMOUNT = 328;
const RIGHT = 572;
/** Hasta dónde se escribe: más abajo van los datos de contacto. */
const END = 676;
const CABLE = 7.2;

export function estimatePdf(jobs: Job[], assets: Assets, date: Date): Uint8Array<ArrayBuffer> {
  const titles = readFont('Titulos', assets.title);
  const data = readFont('Datos', assets.data);
  const body = readFont('Texto', assets.text);
  const title: Style = { font: titles, size: 30, color: INK, spacing: -0.54 };
  const strong: Style = { font: data, size: 11, color: INK };
  const small: Style = { font: body, size: 9, color: GREY };

  const first = new Page();
  const pages = [first];
  let page = first;
  let y = 128;

  /** Reserva espacio para algo que no se parte entre dos hojas. */
  function reserve(height: number) {
    if (y + height <= END) return;
    page = new Page();
    pages.push(page);
    y = LEFT;
  }

  const { price } = total(jobs);
  const heading = price ? 'Estimación de obra' : 'Lista de trabajos';
  first.text(heading, LEFT, 62, title);
  first.text(date.toLocaleDateString('es-CL', { dateStyle: 'long' }), LEFT, 82, { ...small, size: 10.5 });
  for (const [, color, path] of assets.logo.matchAll(/<path fill="(.+?)" d="(.+?)"/g)) {
    first.fill(path, color, RIGHT - 131, 33, 131 / 1066);
  }

  const notice: Style = { ...small, size: 10.5 };
  const noticeLines = wrap(noticeText(jobs), notice, 440);
  /** Lo que ocupan el total y su aviso. */
  const ending = (price ? 51 : 9) + noticeLines.length * 15;

  for (const job of jobs) {
    const name = wrap(job.name, strong, AMOUNT - JOB - 16);
    const description = wrap(job.description, small, AMOUNT - JOB - 16);
    const more = (name.length - 1) * 14;
    const price = jobPrice(job);
    // Al lado va el monto: hay que dejar lugar para «en la visita»
    const details = [price && unitPrice(job), coverage(job)]
      .filter((line) => line !== undefined)
      .flatMap((line) => wrap(capital(line), small, RIGHT - AMOUNT - 64));
    const height = 29 + Math.max(more + description.length * 12, details.length * 12);
    // El último trabajo va en la misma hoja que el total, para que no quede solo
    reserve(job === jobs.at(-1) ? height + ending : height);
    page.line(`M${JOB} ${y}L${RIGHT} ${y}`, RULE, 0.7);
    page.line(`M${LEFT} ${y + 14}L${JOB - 8} ${y + 14}`, ORANGE, 2.2);
    name.forEach((line, i) => page.text(line, JOB, y + 18 + i * 14, strong));
    description.forEach((line, i) => page.text(line, JOB, y + 31 + more + i * 12, small));
    page.text(amountText(job), AMOUNT, y + 18, strong);
    details.forEach((line, i) => page.text(line, AMOUNT, y + 31 + i * 12, small));
    const [from, to] = price ? [pesos(price[0]), `a ${pesos(price[1])}`] : ['Se cotiza', 'en la visita'];
    const amount = price ? strong : { ...strong, color: GREY };
    page.text(from, RIGHT, y + 18, amount, 'right');
    page.text(to, RIGHT, y + 32, amount, 'right');
    y += height;
  }

  page.line(`M${JOB} ${y}L${RIGHT} ${y}`, INK, 2);
  y += 20;
  if (price) {
    const text = `Entre ${pesos(price[0])} y ${pesos(price[1])}`;
    // Un total de muchas cifras va más chico, para que quepa en el ancho
    const fit = Math.min(1, (RIGHT - JOB) / textWidth(text, title));
    page.text(text, JOB, y + 22, { ...title, size: 30 * fit, spacing: -0.54 * fit });
    y += 42;
  }
  noticeLines.forEach((line, i) => page.text(line, JOB, y + 4 + i * 15, notice));

  // Contacto, al pie de la última hoja
  page.fill('M40 695L280 695L280 752L40 752Z', ORANGE);
  page.text('¿Coordinamos la visita?', 53, 716, strong);
  page.text(`WhatsApp ${SITE.phone}`, 53, 738, { ...strong, size: 16 });
  page.link(whatsappUrl(SITE.whatsapp, whatsappText(jobs)), 40, 695, 240, 57);
  page.text('innovatechconstrucciones.cl', RIGHT, 716, small, 'right');
  page.link(SITE.url, RIGHT - 130, 704, 130, 18);
  page.text(SITE.email, RIGHT, 735, small, 'right');
  page.link(`mailto:${SITE.email}`, RIGHT - 210, 723, 210, 18);

  // El cable: entra por la derecha en la primera hoja y sigue hasta el contacto
  const x = LEFT + CABLE / 2;
  pages.forEach((sheet, i) => {
    const bottom = sheet === page ? 696 : 792;
    sheet.line(i ? `M${x} 0L${x} ${bottom}` : `M${RIGHT} 107L${x + 22} 107C${x + 9.9} 107 ${x} 116.9 ${x} 129L${x} ${bottom}`, ORANGE, CABLE);
    if (pages.length > 1) sheet.text(`Hoja ${i + 1} de ${pages.length}`, RIGHT, 774, small, 'right');
  });

  return writePdf(`${heading}, ${SITE.name}`, pages, [titles, data, body]);
}
