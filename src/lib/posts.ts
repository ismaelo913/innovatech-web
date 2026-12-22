// Artículos del blog.
import { getCollection, type CollectionEntry } from 'astro:content';

/** Todos los artículos, del más nuevo al más antiguo. */
export async function allPosts(): Promise<CollectionEntry<'blog'>[]> {
  const posts = await getCollection('blog');
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}

/** «19 de abril de 2026» */
export function longDate(date: Date): string {
  return date.toLocaleDateString('es-CL', { dateStyle: 'long', timeZone: 'UTC' });
}
