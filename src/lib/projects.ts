// Obras: nombre de cada categoría y orden en que se muestran.
import { getCollection, type CollectionEntry } from 'astro:content';

type Project = CollectionEntry<'projects'>;
type Category = Project['data']['category'];

/** En el orden en que aparecen en la página de proyectos. */
export const CATEGORY_LABELS: Record<Category, string> = {
  'montaje-electrico': 'Montaje eléctrico',
  'obra-gruesa': 'Obra gruesa',
  terminaciones: 'Terminaciones',
  ampliacion: 'Ampliaciones',
  'remodelacion-comercial': 'Remodelaciones comerciales',
  'remodelacion-residencial': 'Remodelaciones residenciales',
};

/** Todas las obras, de la más reciente a la más antigua. En la misma fecha manda `order`. */
export async function allProjects(): Promise<Project[]> {
  const projects = await getCollection('projects');
  return projects.sort(
    ({ id, data: a }, { id: other, data: b }) =>
      b.date.getTime() - a.date.getTime() || a.order - b.order || id.localeCompare(other),
  );
}
