// Los 10 puntos del checklist para contratar subcontratistas. De aquí salen la
// página y la hoja que se imprime. Si cambia algo aquí, o el teléfono, el WhatsApp
// o el correo, hay que volver a guardar el PDF (README, «El PDF del checklist»).
//
// Lo legal se comprobó en diciembre de 2026 con los textos de la Dirección del
// Trabajo, la Biblioteca del Congreso, el SII y la Superintendencia de
// Seguridad Social.

export interface ChecklistItem {
  title: string;
  text: string;
  area: 'Legal' | 'Tributario' | 'Seguridad' | 'Operación' | 'Reputación';
  /** Se repite todos los meses: la hoja impresa trae una casilla para cada uno. */
  monthly?: boolean;
}

export const CHECKLIST: { when: string; items: ChecklistItem[] }[] = [
  {
    when: 'Antes de firmar',
    items: [
      {
        title: 'RUT con giro de construcción',
        text: 'Búscalo en sii.cl, en «Consultar situación tributaria de terceros». Revisa que el inicio de actividades esté vigente y que tenga un giro de construcción: códigos 410010 a 439000 (instalaciones eléctricas es el 432100). Si tiene otro, pregunta por qué.',
        area: 'Legal',
      },
      {
        title: 'Factura electrónica',
        text: 'Confirma en el SII que está entre los «Contribuyentes autorizados para emitir documentos tributarios electrónicos». Sin factura no puedes descontar el IVA de la obra.',
        area: 'Tributario',
      },
      {
        title: 'Sueldos y cotizaciones al día',
        text: 'Pide el F30, que muestra las multas de la Dirección del Trabajo y las deudas previsionales de la empresa, y las liquidaciones de sueldo del último mes pagado.',
        area: 'Legal',
      },
      {
        title: 'Presupuesto desglosado y por escrito',
        text: 'Con las partidas, el precio por unidad o jornada, el plazo comprometido, las condiciones de pago (anticipo, hitos y saldo) y lo que queda excluido: materiales, escombros, permisos.',
        area: 'Operación',
      },
      {
        title: 'Referencias que puedas llamar',
        text: 'Al menos dos clientes anteriores y fotos de obras identificables, no de stock. Un buen subcontratista no duda en entregarlas.',
        area: 'Reputación',
      },
    ],
  },
  {
    when: 'Antes del primer día de obra',
    items: [
      {
        title: 'Contratos de trabajo firmados',
        text: 'De cada persona que irá a tu obra. La ley te da derecho a saber si el contratista está al día con sueldos y cotizaciones; si también quieres copia de los contratos, déjalo escrito en tu acuerdo con él.',
        area: 'Legal',
      },
      {
        title: 'Seguro de accidentes del trabajo',
        text: 'Pide el certificado que muestra en qué mutualidad está la empresa (ACHS, IST o Mutual de Seguridad CChC) o que está en el ISL, y la lista de quienes irán a tu obra (Ley 16.744).',
        area: 'Seguridad',
      },
      {
        title: 'EPP propio para todos',
        text: 'Casco, zapatos de seguridad, guantes, lentes y arnés si hay trabajo en altura. El empleador debe entregarlos gratis a su gente (D.S. 594, art. 53) y tú debes vigilar que cumpla (Ley 16.744, art. 66 bis).',
        area: 'Seguridad',
      },
      {
        title: 'Supervisor propio en terreno',
        text: 'Un encargado que coordine al equipo, reporte el avance y tome las decisiones técnicas menores. No deberías tener que supervisar tú al subcontratista.',
        area: 'Operación',
      },
    ],
  },
  {
    when: 'Cada mes, mientras dura la obra',
    items: [
      {
        title: 'F30-1 del mes, antes de pagar',
        text: 'Lo emite la Dirección del Trabajo y muestra si el contratista pagó los sueldos y cotizaciones de quienes trabajaron en tu obra. Compara la lista del certificado con la gente que ves ahí. Si no demuestra a tiempo que está al día, puedes retener de su pago lo que les debe (art. 183-C). Con esa plata tienes que pagarles a ellos o a las instituciones de previsión.',
        area: 'Legal',
        monthly: true,
      },
    ],
  },
];

export const CHECKLIST_PDF = '/recursos/checklist-subcontratistas-innovatech.pdf';

/** Lo que lleva escrito WhatsApp cuando se abre desde la página o desde el PDF. */
export const CHECKLIST_MESSAGE =
  'Hola Innovatech, vi el checklist de subcontratistas y me gustaría saber cómo trabajan.';
