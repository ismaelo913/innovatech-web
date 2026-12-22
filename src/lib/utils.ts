/** Enlace de WhatsApp, con el mensaje ya escrito si se le da uno. */
export function whatsappUrl(phone: string, message?: string): string {
  const base = `https://wa.me/${phone.replace(/\D/g, '')}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Para los títulos: una raya (—) queda al final de la línea, nunca al comienzo. */
export function holdDash(text: string): string {
  return text.replace(/ —/g, '\u00a0—');
}
