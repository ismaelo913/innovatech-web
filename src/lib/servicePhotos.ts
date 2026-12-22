// Fotos de obra del encabezado de cada servicio y dónde se tomaron.
import type { TowerPhoto } from '../components/site/Towers.astro';
import { projectPhoto } from './projectPhotos';

interface ServicePhotos {
  photos?: TowerPhoto[];
  caption?: string;
  /** Foto que falta. En las vistas previas, un recuadro ocupa su lugar. */
  missing?: string;
}

const room: TowerPhoto = {
  photo: projectPhoto('las-condes-1.jpeg'),
  alt: 'Pieza con piso de aspecto madera y muros blancos, antes de instalar enchufes y lámpara',
  focus: '78% 50%',
};

const services: Record<string, ServicePhotos> = {
  'electricidad-montaje-electrico': {
    photos: [
      { photo: projectPhoto('tableros-10.jpeg'), alt: 'Fila de tableros grises con mandos y luces en una sala eléctrica' },
      {
        photo: projectPhoto('montaje-electrico-1.jpeg'),
        alt: 'Bandejas portacables y luminarias instaladas en el cielo de una nave industrial',
      },
    ],
    caption: 'Tableros eléctricos y montaje industrial en la Región Metropolitana.',
  },
  'obra-gruesa': {
    photos: [
      { photo: projectPhoto('techumbre-1.jpeg'), alt: 'Vigas de acero montadas sobre muros de albañilería' },
      { photo: projectPhoto('colina-2.jpeg'), alt: 'Excavación de un paño de pavimento', focus: '50% 62%' },
    ],
    caption: 'Estructura de techumbre. Excavación en Condominio Colina.',
  },
  terminaciones: {
    photos: [room],
    caption: 'Condominio en Las Condes.',
  },
  ampliaciones: {
    photos: [
      { photo: projectPhoto('techumbre-2.jpeg'), alt: 'Estructura metálica de una techumbre, vista desde abajo' },
    ],
    caption: 'Estructura de techumbre.',
  },
  'remodelaciones-comerciales': {
    missing: 'local u oficina terminados',
  },
  'remodelaciones-residenciales': {
    photos: [
      { photo: projectPhoto('las-condes-4.jpeg'), alt: 'Cañerías nuevas en el piso abierto, antes de tapar' },
      room,
    ],
    caption: 'Condominio en Las Condes.',
  },
};

export function servicePhotos(slug: string): ServicePhotos {
  return services[slug] ?? {};
}
