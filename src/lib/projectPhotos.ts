// Fotos de obra de src/assets/projects, por nombre de archivo
// ('mina-cmp-1.jpeg'). Astro las convierte a AVIF y WebP al compilar.
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/projects/*.{jpeg,jpg,png}', {
  eager: true,
});
const photos = new Map(Object.entries(files).map(([path, mod]) => [path.split('/').pop()!, mod.default]));

export function projectPhoto(file: string): ImageMetadata {
  const photo = photos.get(file);
  if (!photo) throw new Error(`Foto no encontrada en src/assets/projects: ${file}`);
  return photo;
}
