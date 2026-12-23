/** Enlace de WhatsApp, con el mensaje ya escrito si se le da uno. */
export function whatsappUrl(phone: string, message?: string): string {
  const base = `https://wa.me/${phone.replace(/\D/g, '')}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Con mala señal, una petición puede quedar esperando sin avisar: pasados 15 segundos
    se da por fallada. */
export function inTime<T>(request: Promise<T>): Promise<T> {
  return Promise.race([request, new Promise<never>((_, reject) => setTimeout(reject, 15_000))]);
}

/** «solo mano de obra» → «Solo mano de obra» */
export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
