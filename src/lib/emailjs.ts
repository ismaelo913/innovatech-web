// Cuenta de EmailJS que manda por correo lo que llega en los formularios. Estos
// datos son públicos: el navegador los necesita para enviar. Se cambian si se
// reemplaza la cuenta, el servicio de correo o alguna plantilla en emailjs.com.
//
//   contactTemplateId     Contacto, Empresas y «Solicitar visita» del Cotizador
//   cotizadorTemplateId   La estimación del Cotizador

export const EMAILJS_CONFIG = {
  publicKey: 'ysyCjp_cUiyHVhGxo',
  serviceId: 'service_b8fu6ti',
  contactTemplateId: 'template_u89vioi',
  cotizadorTemplateId: 'template_8dmm616',
} as const;

/** Falso si la clave sigue siendo la de ejemplo, «YOUR_…». */
export function isEmailConfigured(): boolean {
  return !EMAILJS_CONFIG.publicKey.startsWith('YOUR_');
}
