// Lo que pasa al usar la calculadora: lee las cantidades, muestra la estimación y la
// manda por WhatsApp, por correo o en PDF. Las cuentas están en estimate.ts.
import logoUrl from '../../assets/brand/logo-on-light.svg?url';
import textUrl from '../../assets/fonts/pdf/archivo-400.ttf?url';
import dataUrl from '../../assets/fonts/pdf/saira-620.ttf?url';
import titleUrl from '../../assets/fonts/pdf/saira-titulos.ttf?url';
import { EMAILJS_CONFIG } from '../../lib/emailjs';
import { setUpLeadForm, setWhatsAppMessage } from '../../lib/leadForm';
import { CATALOG } from './catalog';
import {
  amountText,
  emailText,
  jobPrice,
  noticeText,
  parseQuantity,
  pesos,
  thousands,
  total,
  whatsappText,
  type Job,
} from './estimate';
import { estimatePdf, type Assets } from './estimatePdf';

/** Las cantidades se guardan mientras la pestaña siga abierta: al volver de WhatsApp,
    el teléfono puede recargar la página. */
const STORAGE_KEY = 'cotizador';

/** Crea un elemento con su contenido. */
function element<K extends keyof HTMLElementTagNameMap>(tag: K, ...content: (string | Node)[]) {
  const node = document.createElement(tag);
  node.append(...content);
  return node;
}

export function setUpCalculator(): void {
  const root = document.getElementById('calculadora')!;
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const list = find('.hoja ul');
  const sum = find('.total');
  const send = find('.btn');
  const bar = find('.resumen');
  const live = find('[aria-live]');
  const others = document.getElementById('otras-salidas')!;
  const form = document.getElementById('estimacion') as HTMLFormElement;

  // Los campos van en el mismo orden que el catálogo
  const fields = [...root.querySelectorAll<HTMLInputElement>('.cantidad input')];
  const catalog = CATALOG.flatMap(({ items }) => items);
  const count = (field: HTMLInputElement) => parseQuantity(field.value);
  const jobs = (): Job[] =>
    catalog.map((item, i) => ({ ...item, count: count(fields[i]) })).filter((job) => job.count > 0);

  function row(job: Job, i: number) {
    const price = jobPrice(job);
    const lines = price ? [pesos(price[0]), `a ${pesos(price[1])}`] : ['Se cotiza', 'en la visita'];
    const amount = element('div', ...lines.map((line) => element('span', line)));
    amount.className = price ? 'monto' : 'monto sin';

    const remove = element('button', 'Quitar');
    remove.type = 'button';
    remove.ariaLabel = `Quitar ${job.name}`;
    remove.addEventListener('click', () => {
      fields[catalog.findIndex(({ name }) => name === job.name)].value = '';
      update();
      announce(`${job.name}: quitado.`);
      // Quien usa teclado sigue en la lista; si quedó vacía, vuelve al catálogo
      const rest = list.querySelectorAll('button');
      (rest[Math.min(i, rest.length - 1)] ?? find('summary')).focus();
    });
    return element('li', element('div', element('b', job.name), element('small', amountText(job)), remove), amount);
  }

  function update() {
    const chosen = jobs();
    const { price } = total(chosen);
    const some = chosen.length > 0;

    fields.forEach((field) => field.closest('li')!.classList.toggle('elegido', count(field) > 0));
    for (const category of root.querySelectorAll('details')) {
      const picked = category.querySelectorAll('li.elegido').length;
      category.classList.toggle('elegido', picked > 0);
      category.querySelector('.elegidos')!.textContent = picked ? `(${picked})` : '';
    }

    list.replaceChildren(...chosen.map(row));
    find('.vacia').hidden = some;
    find('.limpiar').hidden = chosen.length < 2;
    find('.aviso').hidden = !some;
    find('.aviso').textContent = noticeText(chosen);
    sum.hidden = !price;
    if (price) {
      const lines = [`Entre ${pesos(price[0])}`, `y ${pesos(price[1])}`];
      sum.replaceChildren(...lines.map((line) => element('span', line)));
      sum.style.setProperty('--letras', String(Math.max(...lines.map(({ length }) => length))));
    }

    bar.hidden = others.hidden = !some;
    find('.ver small').textContent = price ? 'Tu estimación' : 'Tu lista';
    find('.ver b').replaceChildren(
      ...(price
        ? [element('span', pesos(price[0])), ' ', element('span', `a ${pesos(price[1])}`)]
        : [chosen.length === 1 ? '1 trabajo' : `${chosen.length} trabajos`]),
    );
    send.querySelector('span')!.textContent = some ? 'Enviar por WhatsApp' : 'Cotizar por WhatsApp';
    setWhatsAppMessage(whatsappText(chosen));
    // Si el correo había fallado, se puede volver a enviar con la lista nueva
    form.dispatchEvent(new Event('input'));

    remember(chosen);
    prepare();
  }

  function announce(change: string) {
    const { price } = total(jobs());
    live.textContent = price ? `${change} Total: entre ${pesos(price[0])} y ${pesos(price[1])}.` : change;
  }

  /** Deja la cantidad bien escrita y la anuncia. Sin trabajos, el campo queda vacío y no
      en «0»: quien escribiera 5 podría terminar pidiendo 50. */
  function settle(field: HTMLInputElement) {
    field.value = count(field) ? thousands(count(field)) : '';
    const item = catalog[fields.indexOf(field)];
    announce(`${item.name}: ${amountText({ ...item, count: count(field) })}.`);
  }

  function step(field: HTMLInputElement, by: number) {
    field.value = String(Math.max(0, count(field) + by));
    update();
    settle(field);
  }

  root.addEventListener('click', ({ target }) => {
    const button = (target as Element).closest<HTMLElement>('[data-step]');
    if (button) step(button.parentElement!.querySelector('input')!, Number(button.dataset.step));
  });
  root.addEventListener('input', update);
  for (const field of fields) {
    // Al tocar un campo, lo que se escribe reemplaza lo que tenía
    field.addEventListener('focus', () => field.select());
    // Al salir del campo no se rehace la lista: si se salió tocando un «Quitar», ese
    // botón ya no existiría al soltar y el toque se perdería.
    field.addEventListener('change', () => settle(field));
    field.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') field.blur();
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      step(field, event.key === 'ArrowUp' ? 1 : -1);
    });
  }
  find('.limpiar').addEventListener('click', () => {
    for (const field of fields) field.value = '';
    update();
    live.textContent = 'Lista vacía.';
    find('summary').focus();
  });

  // El total de la barra lleva a la estimación
  find('.ver').addEventListener('click', () => {
    find('.hoja').focus({ preventScroll: true });
    bringToView(find('.hoja'), 'start');
  });

  // La barra le deja el lugar al botón de enviar: `a-la-vista`, mientras se ve;
  // `alcanzado`, desde que se llega a él. Los 56 px son lo que tapan el encabezado y la barra.
  function watch(state: string, rootMargin: string) {
    const observer = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        bar.classList.toggle(state, isIntersecting);
        prepare();
      },
      { rootMargin },
    );
    observer.observe(send);
  }
  watch('a-la-vista', '-56px 0px');
  watch('alcanzado', '99999px 0px -56px');

  // Correo: los datos de contacto aparecen al pedirlo
  const toggle = document.getElementById('por-correo')!;
  const contact = document.getElementById('datos-correo')!;
  toggle.addEventListener('click', () => {
    contact.hidden = !contact.hidden;
    toggle.ariaExpanded = String(!contact.hidden);
    if (!contact.hidden) bringToView(contact, 'nearest');
  });
  setUpLeadForm(
    'estimacion',
    ({ name, phone, email, comuna, notes, contact_preference }) => ({
      email: {
        name,
        phone,
        email,
        service: 'Cotización Avanzada',
        comuna,
        description: `${emailText(jobs())}\n\nComuna: ${comuna}\nNotas adicionales: ${notes || 'Ninguna'}`,
        urgency: 'No especificada',
        contact_preference,
      },
      whatsapp: `${whatsappText(jobs())}\n\nNombre: ${name}\nTeléfono: ${phone}\nCorreo: ${email}\nComuna: ${comuna}\nContactar por: ${contact_preference}${notes ? `\nNotas: ${notes}` : ''}`,
    }),
    { templateId: EMAILJS_CONFIG.cotizadorTemplateId },
  );

  // PDF: las letras y el logo se piden al llegar a la estimación con algo elegido, para
  // que al tocar el botón ya estén
  let assets: Promise<Assets> | undefined;
  function loadAssets() {
    async function get(url: string) {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${url} respondió ${response.status}`);
      return response;
    }
    async function load(): Promise<Assets> {
      const [title, data, text, logo] = await Promise.all([titleUrl, dataUrl, textUrl, logoUrl].map(get));
      return {
        title: await title.arrayBuffer(),
        data: await data.arrayBuffer(),
        text: await text.arrayBuffer(),
        logo: await logo.text(),
      };
    }
    assets ??= load();
    // Si falla, el próximo intento los pide de nuevo
    assets.catch(() => (assets = undefined));
    return assets;
  }
  function prepare() {
    if (!bar.hidden && bar.classList.contains('a-la-vista')) loadAssets();
  }

  const result = document.getElementById('aviso-pdf')!;
  document.getElementById('en-pdf')!.addEventListener('click', async () => {
    result.textContent = '';
    try {
      const pdf = estimatePdf(jobs(), await loadAssets(), new Date());
      const file = new File([pdf], 'estimacion-innovatech.pdf', { type: 'application/pdf' });
      if (await share(file)) return;
      download(file);
      // Los navegadores que abren algunas aplicaciones no descargan, y no avisan
      result.textContent = `Listo. Búscalo en tus descargas: ${file.name}. Si no aparece, envía la estimación por WhatsApp: lleva lo mismo.`;
    } catch {
      result.textContent = 'No se pudo crear el PDF. Envía la estimación por WhatsApp: lleva lo mismo.';
    }
  });

  function remember(chosen: Job[]) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(chosen.map(({ name, count }) => [name, count])));
    } catch {
      // Sin permiso para guardar, la lista dura lo que dure la página
    }
  }
  try {
    const saved = new Map<string, number>(JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]'));
    catalog.forEach(({ name }, i) => {
      if (saved.has(name)) fields[i].value = thousands(saved.get(name)!);
    });
  } catch {
    // Nada guardado, o no se puede leer
  }

  update();
  // Al volver atrás, el navegador puede reponer las cantidades cuando la página ya cargó
  addEventListener('pageshow', update);
}

/** Mueve la página hasta un elemento, sin animación para quien la tiene desactivada. */
function bringToView(element: HTMLElement, block: ScrollLogicalPosition) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  element.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block });
}

/** En iPhone y iPad un archivo se guarda desde la hoja de compartir. Dice si ella se
    encargó; si no, hay que descargarlo. */
async function share(file: File) {
  const { userAgent, maxTouchPoints } = navigator;
  // El iPad se presenta como un Mac, pero con pantalla táctil
  const isApple = /iP(hone|ad|od)/.test(userAgent) || (userAgent.includes('Macintosh') && maxTouchPoints > 1);
  if (!isApple || !navigator.canShare?.({ files: [file] })) return false;
  try {
    await navigator.share({ files: [file] });
    return true;
  } catch (error) {
    // Cerrarla sin elegir nada no es una falla
    return (error as Error).name === 'AbortError';
  }
}

function download(file: File) {
  const link = element('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
