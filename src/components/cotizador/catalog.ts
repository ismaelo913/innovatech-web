// Trabajos y precios del Cotizador. Para cambiar un precio basta con cambiarlo aquí.
// Los que ya salen en un artículo del blog se cambian también ahí: `npm test` avisa
// si no dicen lo mismo.

/** Entre cuánto y cuánto cuesta, en pesos y con IVA incluido. */
export type Range = readonly [from: number, to: number];

export interface CatalogItem {
  name: string;
  /** Qué se hace. */
  description: string;
  /** En qué se cuenta, en plural. El singular está en estimate.ts. */
  unit: string;
  /** Qué materiales van en `complete`, si conviene decirlo: «cerámica básica». Con `false`,
      el trabajo no lleva materiales y no se ofrece incluirlos. */
  materials?: string | false;
  /** Lo que sus precios no cubren, si conviene decirlo: «sacar lo antiguo». */
  excludes?: string;
  /** Precio de cada unidad, solo la mano de obra. */
  labor?: Range;
  /** Precio de cada unidad con los materiales. Lo que no tiene precio se cotiza en la visita. */
  complete?: Range;
}

export interface CatalogCategory {
  name: string;
  /** Lo que vale para todos sus precios. */
  note?: string;
  items: CatalogItem[];
}

export const CATALOG: CatalogCategory[] = [
  {
    name: 'Cuadrillas',
    note: 'Precio por jornada. Materiales, equipos mayores y retiro de escombros van aparte.',
    items: [
      { name: 'Cuadrilla de obra gruesa', description: 'Maestro albañil + 1 ayudante', unit: 'días', labor: [95_000, 130_000] },
      { name: 'Cuadrilla de hormigón', description: 'Maestro hormigonero + 2 ayudantes', unit: 'días', labor: [150_000, 210_000] },
      { name: 'Cuadrilla de terminaciones', description: 'Maestro terminaciones + 1 ayudante', unit: 'días', labor: [90_000, 125_000] },
      { name: 'Cuadrilla de carpintería', description: 'Maestro carpintero + 1 ayudante', unit: 'días' },
      { name: 'Cuadrilla de montaje de acero', description: 'Soldador certificado + montador estructural', unit: 'días', labor: [130_000, 190_000] },
      { name: 'Supervisor de obra', description: 'Coordinación diaria de obras con 3 o más cuadrillas a la vez', unit: 'días', materials: false, labor: [80_000, 120_000] },
    ],
  },
  {
    name: 'Remodelaciones',
    items: [
      { name: 'Remodelación de cocina', description: 'Desmontaje + instalación completa, incluye clóset', unit: 'm²' },
      { name: 'Remodelación de baño', description: 'Desmontaje + instalación completa', unit: 'baños' },
      { name: 'Remodelación de dormitorio', description: 'Pintura, piso y terminaciones interiores', unit: 'm²' },
      { name: 'Remodelación de living o comedor', description: 'Terminaciones interiores completas', unit: 'm²' },
    ],
  },
  {
    name: 'Terminaciones',
    items: [
      { name: 'Pintura interior', description: 'Preparación de superficie + 2 manos látex', unit: 'm²' },
      { name: 'Pintura exterior', description: 'Limpieza + sellador + 2 manos', unit: 'm²' },
      { name: 'Cerámica instalada', description: 'En piso o muro, con fraguado y sellado', unit: 'm²', materials: 'cerámica básica', excludes: 'sacar lo antiguo', complete: [18_000, 35_000] },
      { name: 'Porcelanato instalado', description: 'En piso o muro, con fraguado y sellado', unit: 'm²', excludes: 'sacar lo antiguo', complete: [35_000, 65_000] },
      { name: 'Retiro de cerámica o porcelanato', description: 'Sacar lo antiguo, en piso o muro', unit: 'm²', materials: false },
      { name: 'Instalación de piso flotante', description: 'Con zócalo y nivelación de base', unit: 'm²' },
      { name: 'Cielo americano (metalcon)', description: 'Estructura + planchas + empaste + pintura', unit: 'm²' },
      { name: 'Revestimiento de muros', description: 'Estuco delgado o revestimiento decorativo', unit: 'm²' },
    ],
  },
  {
    name: 'Electricidad',
    items: [
      { name: 'Punto eléctrico nuevo', description: 'Enchufe, interruptor o luz', unit: 'puntos', labor: [25_000, 55_000] },
      { name: 'Circuito eléctrico nuevo', description: 'Desde el tablero, con su automático', unit: 'circuitos' },
      { name: 'Tablero eléctrico', description: 'De casa o local, con automáticos y diferencial', unit: 'tableros' },
      { name: 'Instalación de luminaria', description: 'Sin la lámpara', unit: 'luminarias' },
      { name: 'Cambio de cableado', description: 'De casa o local', unit: 'm²' },
    ],
  },
  {
    name: 'Obra gruesa',
    items: [
      { name: 'Tabiquería de metalcon', description: 'Estructura + planchas Volcaplac + empaste', unit: 'm²' },
      { name: 'Radier', description: 'Hormigón H-15, e=10cm, malla C-92', unit: 'm²' },
      { name: 'Albañilería (muro bloque)', description: 'Bloque 15×20×40 con mortero 1:4', unit: 'm²' },
      { name: 'Fundación corrida', description: 'Excavación + hormigón H-20 + armadura', unit: 'm lineales' },
      { name: 'Losa de hormigón armado', description: 'Moldaje + armadura + hormigón H-25', unit: 'm²' },
    ],
  },
  {
    name: 'Estructura y techado',
    items: [
      { name: 'Cubierta de techumbre', description: 'Estructura de madera + zinc prepintado', unit: 'm²' },
      { name: 'Estructura metálica', description: 'Corte, armado, soldadura y montaje', unit: 'kg' },
      { name: 'Cubierta de policarbonato o malla', description: 'Estructura metálica + cubierta liviana', unit: 'm²' },
    ],
  },
  {
    name: 'Ampliaciones',
    items: [
      { name: 'Ampliación, obra completa', description: 'Obra gruesa + terminaciones básicas', unit: 'm²' },
      { name: 'Segundo piso', description: 'Estructura + losa + tabiques + terminaciones', unit: 'm²' },
      { name: 'Terraza o deck', description: 'Estructura + cubierta + terminaciones', unit: 'm²' },
    ],
  },
];

/** Las 52 comunas de la Región Metropolitana, por orden alfabético. */
export const COMUNAS = [
  'Alhué', 'Buin', 'Calera de Tango', 'Cerrillos', 'Cerro Navia', 'Colina', 'Conchalí',
  'Curacaví', 'El Bosque', 'El Monte', 'Estación Central', 'Huechuraba', 'Independencia',
  'Isla de Maipo', 'La Cisterna', 'La Florida', 'La Granja', 'La Pintana', 'La Reina', 'Lampa',
  'Las Condes', 'Lo Barnechea', 'Lo Espejo', 'Lo Prado', 'Macul', 'Maipú', 'María Pinto',
  'Melipilla', 'Ñuñoa', 'Padre Hurtado', 'Paine', 'Pedro Aguirre Cerda', 'Peñaflor',
  'Peñalolén', 'Pirque', 'Providencia', 'Pudahuel', 'Puente Alto', 'Quilicura',
  'Quinta Normal', 'Recoleta', 'Renca', 'San Bernardo', 'San Joaquín', 'San José de Maipo',
  'San Miguel', 'San Pedro', 'San Ramón', 'Santiago Centro', 'Talagante', 'Tiltil', 'Vitacura',
  'Otra comuna',
];
