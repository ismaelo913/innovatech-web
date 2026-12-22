// Envío de los formularios (components/forms/LeadForm.astro): por correo con
// EmailJS y, si falla, por WhatsApp con el mismo contenido ya escrito.
import { trackLead } from './analytics';
import { SITE } from './constants';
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

interface Options {
  templateId?: string;
  /** Devuelve `false` para no enviar todavía. */
  check?: () => boolean;
}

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

export function setUpLeadForm(
  id: string,
  compose: (fields: Fields) => Message,
  { templateId = EMAILJS_CONFIG.contactTemplateId, check }: Options = {},
): void {
  const form = document.getElementById(id) as HTMLFormElement;
  const box = form.parentElement!;
  const button = form.querySelector<HTMLButtonElement>('.enviar')!;
  const fallback = form.querySelector<HTMLElement>('.respaldo')!;
  const done = box.querySelector<HTMLElement>('.listo')!;

  const read = () => Object.fromEntries(new FormData(form)) as Fields;

  function reveal(element: HTMLElement) {
    element.hidden = false;
    element.focus({ preventScroll: true });
    element.scrollIntoView({ block: 'center' });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.ariaDisabled) return;
    if (check && !check()) return;

    const fields = read();
    if (fields._honey) return;
    const { email } = compose(fields);
    const label = button.textContent;

    button.ariaDisabled = 'true';
    button.textContent = 'Enviando…';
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
      fallback.querySelector<HTMLAnchorElement>('a.btn')!.href = whatsappUrl(SITE.whatsapp, compose(read()).whatsapp);
      form.querySelector<HTMLElement>('.fin')!.hidden = true;
      reveal(fallback);
    } finally {
      button.ariaDisabled = null;
      button.textContent = label;
    }
  });

  // Si cambia algo después de la falla, se puede volver a enviar por correo.
  form.addEventListener('input', () => {
    fallback.hidden = true;
    form.querySelector<HTMLElement>('.fin')!.hidden = false;
  });

  done.querySelector('button')?.addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    form.querySelector<HTMLElement>('summary, input:not([name="_honey"]), select')?.focus();
  });
}
