// Envío de los formularios (components/forms/LeadForm.astro): por correo con
// EmailJS y, si falla, por WhatsApp con el mismo contenido ya escrito.
import { trackLead } from './analytics';
import { SITE, WHATSAPP_URL } from './constants';
import { EMAILJS_CONFIG, isEmailConfigured } from './emailjs';
import { whatsappUrl } from './utils';

/** Lo que escribió la persona, según el `name` de cada campo. */
export type Fields = Record<string, string>;

interface Message {
  /** Variables de la plantilla de EmailJS. */
  email: Record<string, string>;
  /** El mismo contenido, escrito para WhatsApp. */
  whatsapp: string;
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Con mala señal, el envío puede quedar esperando sin avisar. Pasado este
    tiempo se da por fallado y se ofrece WhatsApp. */
const TIMEOUT = 15_000;

/** La misma petición que hace la librería de EmailJS, sin cargarla:
    https://www.emailjs.com/docs/rest-api/send/ */
async function sendEmail(templateId: string, params: Message['email']) {
  const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: EMAILJS_CONFIG.serviceId,
      template_id: templateId,
      user_id: EMAILJS_CONFIG.publicKey,
      template_params: params,
    }),
  });
  if (!response.ok) throw new Error(`EmailJS respondió ${response.status}`);
}

/** Qué hay que corregir en un campo, o nada si está bien. */
function problem({ type, title, validity }: Control) {
  if (validity.valid) return '';
  if (type === 'radio' || type === 'select-one') return 'Elige una opción.';
  return validity.valueMissing ? 'Falta este dato.' : title;
}

/** Lleva el foco a un elemento y lo deja al centro de la pantalla. Si es más alto
    que el espacio libre, se ve desde su comienzo. */
function goTo(element: HTMLElement) {
  element.focus({ preventScroll: true });
  const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(document.documentElement);
  const room = innerHeight - parseFloat(scrollPaddingTop) - parseFloat(scrollPaddingBottom);
  element.scrollIntoView({ block: element.offsetHeight > room ? 'start' : 'center' });
}

/** Los botones de WhatsApp que siempre están a la vista: la barra del teléfono, el del
    encabezado y los de la estimación en el Cotizador. */
const fixedLinks = document.querySelectorAll<HTMLAnchorElement>(
  ['barra', 'encabezado', 'estimacion'].map((place) => `[data-lead-source=whatsapp_${place}]`).join(),
);
/** Lo que mandan esos botones mientras no haya fallado un correo. */
let usualUrl = WHATSAPP_URL;

/** Cambia el mensaje de esos botones. */
export function setWhatsAppMessage(message: string): void {
  usualUrl = whatsappUrl(SITE.whatsapp, message);
  for (const link of fixedLinks) link.href = usualUrl;
}

export function setUpLeadForm(
  id: string,
  compose: (fields: Fields) => Message,
  { templateId = EMAILJS_CONFIG.contactTemplateId }: { templateId?: string } = {},
): void {
  const form = document.getElementById(id) as HTMLFormElement;
  const box = form.parentElement!;
  const button = form.querySelector<HTMLButtonElement>('.enviar')!;
  const fallback = form.querySelector<HTMLElement>('.respaldo')!;
  const done = box.querySelector<HTMLElement>('.listo')!;
  const status = box.querySelector('[role=status]')!;

  const read = () => Object.fromEntries(new FormData(form)) as Fields;

  function reveal(element: HTMLElement) {
    element.hidden = false;
    goTo(element);
  }

  // Lo que falta se dice junto a cada campo. El globo del navegador muestra solo
  // el primero y se cierra solo.
  form.noValidate = true;
  const note = (field: Control) => field.closest('.campo, fieldset')?.querySelector('.error');
  const controls = [...form.querySelectorAll<Control>('input, select, textarea')].filter(note);

  function review(field: Control) {
    const text = problem(field);
    note(field)!.textContent = text;
    field.ariaInvalid = String(text !== '');
    return text;
  }

  controls.forEach((field) => (field.ariaInvalid = 'false'));
  // Los avisos salen al enviar y se van apenas el dato queda bien. Si salieran al
  // dejar un campo, correrían lo de abajo justo cuando la persona toca un botón, y
  // el toque se perdería.
  for (const type of ['input', 'change']) {
    form.addEventListener(type, ({ target }) => {
      const same = controls.filter(({ name }) => name === (target as Control).name);
      if (same[0]?.ariaInvalid === 'true') same.forEach(review);
    });
  }

  /** Vuelve a como estaba antes de una falla: con el botón de enviar y con el
      mensaje de siempre en WhatsApp. */
  function clearFailure() {
    if (fallback.hidden) return;
    for (const link of fixedLinks) link.href = usualUrl;
    fallback.hidden = true;
    form.querySelector<HTMLElement>('.fin')!.hidden = false;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.ariaDisabled) return;
    const [wrong] = controls.filter(review);
    if (wrong) return goTo(wrong);

    const fields = read();
    if (fields._honey) return;
    const { email } = compose(fields);
    const label = button.textContent;

    clearFailure();
    button.ariaDisabled = 'true';
    button.textContent = status.textContent = 'Enviando…';
    try {
      if (!isEmailConfigured()) throw new Error('EmailJS sin configurar');
      await Promise.race([
        sendEmail(templateId, email),
        new Promise((_, reject) => setTimeout(reject, TIMEOUT)),
      ]);
      trackLead(form.dataset.source!);
      form.hidden = true;
      form.reset();
      reveal(done);
    } catch {
      // El correo no salió: los datos siguen en el formulario y WhatsApp queda
      // con el mensaje listo. Se lee de nuevo, por si alguien corrigió algo
      // mientras se enviaba.
      const url = whatsappUrl(SITE.whatsapp, compose(read()).whatsapp);
      for (const link of [fallback.querySelector<HTMLAnchorElement>('a.btn')!, ...fixedLinks]) link.href = url;
      form.querySelector<HTMLElement>('.fin')!.hidden = true;
      reveal(fallback);
    } finally {
      button.ariaDisabled = null;
      button.textContent = label;
      status.textContent = '';
    }
  });

  // Si cambia algo después de la falla, se puede volver a enviar por correo.
  form.addEventListener('input', clearFailure);

  done.querySelector('button')?.addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    form.querySelector<HTMLElement>('input:not([name="_honey"]), select')?.focus();
  });
}
