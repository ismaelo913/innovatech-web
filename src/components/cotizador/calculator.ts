// Lo que pasa al usar la calculadora: lee las cantidades, muestra la estimación y la
// manda por WhatsApp, por correo o en PDF. Las cuentas están en estimate.ts.
import logoUrl from '../../assets/brand/logo-on-light.svg?url';
import textUrl from '../../assets/fonts/pdf/archivo-400.ttf?url';
import dataUrl from '../../assets/fonts/pdf/saira-620.ttf?url';
import titleUrl from '../../assets/fonts/pdf/saira-titulos.ttf?url';
import { SITE } from '../../lib/constants';
import { EMAILJS_CONFIG } from '../../lib/emailjs';
import { setUpLeadForm, setWhatsAppUrl } from '../../lib/leadForm';
import { capital, inTime, whatsappUrl } from '../../lib/utils';
import { CATALOG } from './catalog';
import {
  amountText,
  coverage,
  emailText,
  jobPrice,
  noticeText,
  parseQuantity,
  pendingNote,
  pesos,
  total,
  unitText,
  whatsappText,
  type Job,
} from './estimate';
import { estimatePdf, type Assets } from './estimatePdf';

/** La lista se guarda mientras la pestaña siga abierta: al volver de WhatsApp,
    el teléfono puede recargar la página. */
const STORAGE_KEY = 'cotizador';

const PREPARING = 'Preparando el PDF…';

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
  const sends = root.querySelectorAll<HTMLAnchorElement>('[data-lead-source=whatsapp_estimacion]');
  const live = find('[aria-live]');
  const others = document.getElementById('otras-salidas')!;
  const form = document.getElementById('estimacion') as HTMLFormElement;

  // Los campos van en el mismo orden que el catálogo
  const fields = [...root.querySelectorAll<HTMLInputElement>('.cantidad input')];
  /** «Incluir materiales» de cada trabajo. El que no lleva materiales no la tiene. */
  const options = fields.map((field) => field.closest('li')!.querySelector<HTMLInputElement>('.materiales input'));
  const catalog = CATALOG.flatMap(({ items }) => items);
  const count = (field: HTMLInputElement) => parseQuantity(field.value);
  /** Sin trabajos, el campo queda vacío y no en «0»: quien escribiera 5 podría terminar
      pidiendo 50. Y va sin punto de miles: al agregar un cero, «1.5000» se leería 1,5. */
  const write = (field: HTMLInputElement, n: number) => (field.value = n ? String(n) : '');
  const readAll = (): Job[] =>
    catalog.map((item, i) => ({ ...item, count: count(fields[i]), withMaterials: !!options[i]?.checked }));
  const jobs = () => readAll().filter((job) => job.count > 0);
  /** Saca un trabajo de la lista. Si se vuelve a elegir, parte como la primera vez. */
  function clear(i: number) {
    write(fields[i], 0);
    const option = options[i];
    if (option) option.checked = option.defaultChecked;
  }

  // Al quitar un trabajo la lista sube y, si queda vacía, la página vuelve al catálogo: el
  // segundo toque de un doble toque caería en otro botón. Por medio segundo no cuenta.
  let removedAt = -Infinity;
  document.addEventListener(
    'click',
    (event) => {
      if (event.timeStamp - removedAt >= 500) return;
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );

  function row(job: Job, i: number) {
    const price = jobPrice(job);
    const lines = price ? [pesos(price[0]), `a ${pesos(price[1])}`] : ['Se cotiza', 'en la visita'];
    const amount = element('div', ...lines.map((line) => element('span', line)));
    amount.className = price ? 'monto' : 'monto sin';

    const remove = element('button', 'Quitar');
    remove.type = 'button';
    remove.ariaLabel = `Quitar ${job.name}`;
    remove.addEventListener('click', ({ timeStamp }) => {
      removedAt = timeStamp;
      clear(catalog.findIndex(({ name }) => name === job.name));
      update();
      announce(`Quitaste ${job.name}.`);
      // Quien usa teclado sigue en la lista; si quedó vacía, vuelve al catálogo
      const rest = list.querySelectorAll('button');
      (rest[Math.min(i, rest.length - 1)] ?? find('summary')).focus();
    });
    const about = element('div', element('b', job.name), element('small', amountText(job)), remove);
    const covers = coverage(job);
    if (covers) about.append(element('p', capital(covers)));
    return element('li', about, amount);
  }

  let message: string;
  function update() {
    const all = readAll();
    const chosen = all.filter((job) => job.count > 0);
    const text = whatsappText(chosen);
    if (text === message) return;
    message = text;
    const { price, partial } = total(chosen);
    const some = chosen.length > 0;

    all.forEach((job, i) => {
      const item = fields[i].closest('li')!;
      item.classList.toggle('elegido', job.count > 0);
      item.querySelector('.cantidad > span')!.textContent = unitText(job);
      const note = item.querySelector('.falta');
      if (note) note.textContent = pendingNote(job) ?? '';
    });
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
    find('.ver small').textContent = !price ? 'Tu lista' : partial ? 'Estimación parcial' : 'Tu estimación';
    find('.ver b').replaceChildren(
      ...(price
        ? [element('span', pesos(price[0])), ' ', element('span', `a ${pesos(price[1])}`)]
        : [chosen.length === 1 ? '1 trabajo' : `${chosen.length} trabajos`]),
    );
    send.querySelector('span')!.textContent = some ? 'Enviar por WhatsApp' : 'Cotizar por WhatsApp';
    const url = whatsappUrl(SITE.whatsapp, text);
    for (const link of sends) link.href = url;
    setWhatsAppUrl(url);
    // Lo que ya se envió o se guardó era otra lista. El PDF en preparación llevará esta.
    form.dispatchEvent(new Event('input'));
    if (result.textContent !== PREPARING) result.textContent = '';

    remember(chosen);
    prepare();
  }

  function announce(change: string) {
    const chosen = jobs();
    const { price, partial } = total(chosen);
    const rest = partial ? ', más lo que se cotiza en la visita' : '';
    const sum = price
      ? `Total: entre ${pesos(price[0])} y ${pesos(price[1])}${rest}.`
      : chosen.length > 0 && 'Tu lista se cotiza en la visita.';
    live.textContent = [change, sum].filter(Boolean).join(' ');
  }

  /** Deja la cantidad bien escrita y la anuncia. */
  function settle(field: HTMLInputElement) {
    write(field, count(field));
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
    // Al tocar un campo, lo que se escribe reemplaza lo que tenía. Safari quita esa
    // selección al soltar el mouse.
    field.addEventListener('focus', () => {
      field.select();
      field.addEventListener('mouseup', (event) => event.preventDefault(), { once: true });
    });
    // Al salir del campo no se rehace la lista: si se salió tocando un «Quitar», ese
    // botón ya no existiría al soltar y el toque se perdería.
    field.addEventListener('change', () => settle(field));
    field.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        // En el teléfono se cierra el teclado; en computador se sigue en el campo
        field.blur();
        if (!matchMedia('(pointer: coarse)').matches) field.focus();
      }
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      step(field, event.key === 'ArrowUp' ? 1 : -1);
    });
  }
  options.forEach((option, i) => {
    option?.addEventListener('change', () => announce(`${catalog[i].name}, ${coverage(readAll()[i])}.`));
  });
  find('.limpiar').addEventListener('click', ({ timeStamp }) => {
    removedAt = timeStamp;
    fields.forEach((_, i) => clear(i));
    update();
    live.textContent = 'Lista vacía.';
    find('summary').focus();
  });

  // El total de la barra lleva a la estimación
  find('.ver').addEventListener('click', () => {
    find('.hoja').focus({ preventScroll: true });
    bringToView(find('.hoja'), 'start');
  });

  // La barra le deja el lugar al botón de enviar: `a-la-vista`, mientras no esté tapado
  // por el encabezado ni fuera por abajo; `alcanzado`, apenas el botón se acerca al borde
  // inferior (antes de pasar por debajo de la barra de 76 px en escritorio).
  function watch(state: string, rootMargin: string) {
    const observer = new IntersectionObserver(
      (changes) => {
        bar.classList.toggle(state, changes.pop()!.isIntersecting);
        prepare();
      },
      { rootMargin },
    );
    observer.observe(send);
  }
  watch('a-la-vista', '-88px 0px 0px');
  watch('alcanzado', '99999px 0px 16px');

  // Correo: los datos de contacto aparecen al pedirlo
  const toggle = document.getElementById('por-correo')!;
  const contact = document.getElementById('datos-correo')!;
  function showContact(open: boolean) {
    contact.hidden = !open;
    toggle.ariaExpanded = String(open);
    bar.classList.toggle('con-correo', open);
  }
  toggle.addEventListener('click', () => {
    const open = toggle.ariaExpanded !== 'true';
    showContact(open);
    if (open) bringToView(toggle, 'start');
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
    { templateId: EMAILJS_CONFIG.cotizadorTemplateId, links: sends, keepData: true },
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
    assets ??= inTime(load());
    // Si falla, el próximo intento los pide de nuevo
    assets.catch(() => (assets = undefined));
    return assets;
  }
  function prepare() {
    if (!bar.hidden && bar.classList.contains('a-la-vista')) loadAssets();
  }

  const result = document.getElementById('aviso-pdf')!;
  function say(text: string) {
    result.textContent = text;
    bringToView(result, 'nearest');
  }
  let busy = false;
  document.getElementById('en-pdf')!.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    say(PREPARING);
    try {
      const files = await loadAssets();
      result.textContent = '';
      // Queda libre un segundo después, para que un doble toque no baje dos. No se espera
      // a la hoja de compartir: algunos teléfonos no avisan que se cerró.
      setTimeout(() => (busy = false), 1000);
      // La lista se lee ahora, por si cambió en la espera
      const chosen = jobs();
      if (!chosen.length) return;
      const pdf = estimatePdf(chosen, files, new Date());
      const file = new File([pdf], 'estimacion-innovatech.pdf', { type: 'application/pdf' });
      if (await share(file)) return;
      download(file);
      // Los navegadores que abren algunas aplicaciones no descargan, y no avisan
      say('Listo. Es el archivo más nuevo de tus descargas. Si no aparece, envía la estimación por WhatsApp: lleva lo mismo.');
    } catch {
      busy = false;
      say('No se pudo crear el PDF. Envía la estimación por WhatsApp: lleva lo mismo.');
    }
  });

  function remember(chosen: Job[]) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(chosen.map(({ name, count, withMaterials }) => [name, count, withMaterials])));
    } catch {
      // Sin permiso para guardar, la lista dura lo que dure la página
    }
  }
  /** Repone la lista guardada. Al volver atrás manda ella: el navegador puede reponer en
      los campos cantidades de una visita anterior. */
  function restore() {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const kept: [name: string, count: number, withMaterials: boolean][] = JSON.parse(saved);
        catalog.forEach(({ name }, i) => {
          const job = kept.find(([other]) => other === name);
          if (!job) return clear(i);
          // Lo que ya está bien no se toca: puede estar a medio escribir
          if (count(fields[i]) !== job[1]) write(fields[i], job[1]);
          const option = options[i];
          if (option) option.checked = job[2];
        });
      }
    } catch {
      // No se puede leer: vale lo que haya en los campos
    }
    update();
  }
  restore();
  addEventListener('pageshow', restore);

  /** Al recargar o volver atrás, la persona queda donde estaba. No basta con el navegador:
      Safari repone la altura antes de que vuelva la lista, con la página todavía corta. */
  function keepPlace() {
    const categories = [...root.querySelectorAll('details')];
    // Cada visita a la página recuerda la suya. Un enlace a esta misma página parte otra,
    // aunque el navegador siga en la misma entrada del historial.
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    const visit: number = (entry?.type !== 'navigate' && history.state) || Date.now();
    history.replaceState(visit, '');
    const key = `${STORAGE_KEY}-${visit}`;

    let place: { y: number; open: boolean[]; contact: boolean } | undefined;
    try {
      place = JSON.parse(sessionStorage.getItem(key)!) ?? undefined;
    } catch {
      // No se puede leer: parte arriba
    }
    // Con lo mismo abierto, la página vuelve a medir lo mismo. En una visita nueva se abren
    // las categorías que ya tienen algo elegido.
    categories.forEach((category, i) => {
      category.open = place ? place.open[i] : category.open || category.matches('.elegido');
    });
    if (place) {
      showContact(place.contact);
      // Firefox puede estar ya a esa altura: sin moverse antes, la correría lo que creció la página
      scrollTo(0, 0);
      scrollTo(0, place.y);
    }

    function save() {
      const open = categories.map((category) => category.open);
      // Una vez enviada la estimación, el formulario no vuelve abierto y vacío
      const writing = !contact.hidden && !form.hidden;
      try {
        sessionStorage.setItem(key, JSON.stringify({ y: scrollY, open, contact: writing }));
      } catch {
        // Sin permiso para guardar, queda lo que haga el navegador
      }
    }
    addEventListener('pagehide', save);
    // Mientras se usa otra aplicación, el teléfono puede cerrar la página sin más aviso que este
    document.addEventListener('visibilitychange', save);
  }
  // Ya suma: sobra el aviso de que todavía no carga
  find('.espera').remove();
  keepPlace();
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
