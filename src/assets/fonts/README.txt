Fuentes servidas desde el propio dominio
========================================

Se declaran en `fonts` de astro.config.mjs y las incrusta cada layout con
<Font />. Todas tienen licencia SIL Open Font License 1.1
(https://openfontlicense.org), que permite alojarlas y recortarlas.


Diseño nuevo (diciembre de 2026)
--------------------------------

  saira-titulos.woff2   Saira cursiva, peso 640, ancho 94 %   títulos
  saira-500.woff2       Saira recta, peso 500                 enlaces y datos
  saira-620.woff2       Saira recta, peso 620                 subtítulos y botones
  archivo-400.woff2     Archivo, peso 400                     texto corrido
  archivo-600.woff2     Archivo, peso 600                     negritas

Entre las letras libres que se probaron, Saira es la más parecida a la del logo:
cuadrada, ancha e inclinada. Cada archivo pesa cerca de 11 KB porque trae un
solo peso y solo los caracteres que usa el español. El navegador descarga solo
los que la página usa. Hoy ninguna usa archivo-600: queda para una negrita en un
testimonio y para los artículos cuando pasen al diseño nuevo.

Vienen de las fuentes variables de Fontsource (npm: @fontsource-variable/saira y
@fontsource-variable/archivo). Para rehacer una, con Python y
`pip install fonttools brotli`:

  pyftsubset saira-latin-standard-italic.woff2 --no-hinting \
    --unicodes="U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2039-203A,U+20AC,U+2122,U+2212" \
    --layout-features=kern,liga,ccmp,locl,mark,mkmk,tnum,pnum,lnum \
    --flavor=woff2 --output-file=paso1.woff2
  fonttools varLib.instancer paso1.woff2 wght=640 wdth=94 -o saira-titulos.woff2

Para las demás cambian el archivo de origen y el peso (wght=500 wdth=100, etc.;
Archivo solo tiene wght).


Diseño anterior (páginas interiores, hasta que cambien)
-------------------------------------------------------

  inter-latin.woff2                          Inter v20                         (wght 100–900)
  big-shoulders-display-latin.woff2          Big Shoulders Display v24         (wght 100–900)
  big-shoulders-stencil-display-latin.woff2  Big Shoulders Stencil Display v30 (wght 100–900)
  jetbrains-mono-latin.woff2                 JetBrains Mono v24                (wght 400–800)

Son los archivos que entregaba Google Fonts, subconjunto "latin".
