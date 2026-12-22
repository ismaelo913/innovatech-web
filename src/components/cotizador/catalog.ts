// Trabajos de «Estimación por trabajos», con la unidad en que se pide cada uno.
export interface CatalogItem {
  name: string;
  description: string;
  unit: string;
}

export interface CatalogCategory {
  id: string;
  name: string;
  items: CatalogItem[];
}

export const CATALOG: CatalogCategory[] = [
  {
    id: 'cuadrillas',
    name: 'Cuadrillas',
    items: [
      { name: 'Cuadrilla de obra gruesa', description: 'Maestro albañil + 1 ayudante', unit: 'días' },
      { name: 'Cuadrilla de terminaciones', description: 'Maestro terminaciones + 1 ayudante', unit: 'días' },
      { name: 'Cuadrilla de carpintería', description: 'Maestro carpintero + 1 ayudante', unit: 'días' },
      { name: 'Cuadrilla de montaje de acero', description: 'Soldador certificado + montador estructural', unit: 'días' },
      { name: 'Supervisor de obra', description: 'Coordinación y control diario de avance', unit: 'días' },
    ],
  },
  {
    id: 'remodelaciones',
    name: 'Remodelaciones',
    items: [
      { name: 'Remodelación de cocina', description: 'Desmontaje + instalación completa, incluye clóset', unit: 'm²' },
      { name: 'Remodelación de baño', description: 'Desmontaje + instalación completa', unit: 'unidad' },
      { name: 'Remodelación de dormitorio', description: 'Pintura, piso y terminaciones interiores', unit: 'm²' },
      { name: 'Remodelación de living o comedor', description: 'Terminaciones interiores completas', unit: 'm²' },
    ],
  },
  {
    id: 'terminaciones',
    name: 'Terminaciones',
    items: [
      { name: 'Pintura interior', description: 'Preparación de superficie + 2 manos látex', unit: 'm²' },
      { name: 'Pintura exterior', description: 'Limpieza + sellador + 2 manos', unit: 'm²' },
      { name: 'Instalación de cerámico o porcelanato', description: 'Fraguado y sellado incluidos', unit: 'm²' },
      { name: 'Instalación de piso flotante', description: 'Con zócalo y nivelación de base', unit: 'm²' },
      { name: 'Cielo americano (metalcon)', description: 'Estructura + planchas + empaste + pintura', unit: 'm²' },
      { name: 'Revestimiento de muros', description: 'Estuco delgado o revestimiento decorativo', unit: 'm²' },
    ],
  },
  {
    id: 'obra-gruesa',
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
    id: 'estructura',
    name: 'Estructura y techado',
    items: [
      { name: 'Cubierta de techumbre', description: 'Estructura de madera + zinc prepintado', unit: 'm²' },
      { name: 'Estructura metálica', description: 'Corte, armado, soldadura y montaje', unit: 'kg' },
      { name: 'Cubierta de policarbonato o malla', description: 'Estructura metálica + cubierta liviana', unit: 'm²' },
    ],
  },
  {
    id: 'ampliaciones',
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
