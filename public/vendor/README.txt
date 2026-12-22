Librerías de animación auto-hospedadas
======================================

Las usan solo las páginas con el diseño anterior. Cuando todas pasen al diseño
nuevo, esta carpeta y los scripts que la usan se pueden borrar.

  lenis.min.js           lenis@1.1.13
  vanilla-tilt.min.js    vanilla-tilt@1.8.1

Se sirven desde /vendor/ en vez de un CDN externo, como scripts clásicos, y se
cargan bajo demanda, solo en escritorio con mouse y sin "reducir movimiento":
Lenis desde src/scripts/lenis-init.js y VanillaTilt desde
src/scripts/services-animations.js (/servicios).

Son los archivos dist/*.min.js de cada paquete de npm, sin cambios.
