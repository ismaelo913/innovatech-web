// Lo justo para escribir un PDF en el navegador, sin librerías: texto con las letras
// del sitio, trazos de un SVG y enlaces. Las medidas van en puntos (72 por pulgada)
// desde la esquina de arriba a la izquierda de una hoja tamaño carta.

const WIDTH = 612;
const HEIGHT = 792;

export interface Font {
  name: string;
  file: Uint8Array;
  /** Lo que mide cada carácter, en milésimas del tamaño de la letra. */
  widths: number[];
  /** Las medidas generales, como las pide el PDF. */
  metrics: string;
}

export interface Style {
  font: Font;
  size: number;
  color: string;
  /** Espacio que se suma entre letras, en puntos. */
  spacing?: number;
}

/** Los 256 caracteres que puede llevar un texto (WinAnsi), cada uno en su código. */
const CHARACTERS = new TextDecoder('windows-1252').decode(Uint8Array.from({ length: 256 }, (_, i) => i));

/** Lee una letra desde un archivo TTF. */
export function readFont(name: string, buffer: ArrayBuffer): Font {
  const view = new DataView(buffer);
  const tables: Record<string, number> = {};
  for (let i = 0; i < view.getUint16(4); i++) {
    const entry = 12 + i * 16;
    tables[String.fromCharCode(...new Uint8Array(buffer, entry, 4))] = view.getUint32(entry + 8);
  }
  const { cmap, head, hhea, hmtx, post } = tables;
  const scale = 1000 / view.getUint16(head + 18);
  const measure = (at: number) => Math.round(view.getInt16(at) * scale);

  // Qué dibujo le toca a cada carácter: la tabla de Unicode para Windows, en formato 4
  let map = 0;
  for (let i = 0; i < view.getUint16(cmap + 2); i++) {
    const entry = cmap + 4 + i * 8;
    if (view.getUint32(entry) === 0x30001) map = cmap + view.getUint32(entry + 4);
  }
  const segments = view.getUint16(map + 6);
  function glyph(character: number) {
    let end = map + 14;
    while (view.getUint16(end) < character) end += 2;
    const first = view.getUint16(end + segments + 2);
    if (character < first) return 0;
    const delta = view.getUint16(end + 2 * segments + 2);
    const at = end + 3 * segments + 2;
    const offset = view.getUint16(at);
    return offset ? view.getUint16(at + offset + 2 * (character - first)) : (character + delta) & 0xffff;
  }

  const measured = view.getUint16(hhea + 34);
  const box = [36, 38, 40, 42].map((at) => measure(head + at)).join(' ');
  const angle = view.getInt32(post + 4) / 65536;
  return {
    name,
    file: new Uint8Array(buffer),
    widths: [...CHARACTERS].map((character) => {
      const found = glyph(character.charCodeAt(0));
      return found && measure(hmtx + 4 * Math.min(found, measured - 1));
    }),
    metrics:
      `/Flags ${angle ? 96 : 32} /ItalicAngle ${angle} /FontBBox [${box}] /StemV 90 /CapHeight 700` +
      ` /Ascent ${measure(hhea + 4)} /Descent ${measure(hhea + 6)}`,
  };
}

/** Los códigos de un texto. Si a la letra le falta un carácter, lo dice: el PDF
    saldría con un hueco. */
function encode(text: string, { widths }: Font): number[] {
  return [...text].map((character) => {
    const code = CHARACTERS.indexOf(character);
    if (!widths[code]) throw new Error(`El PDF no puede dibujar «${character}», de «${text}»`);
    return code;
  });
}

export function textWidth(text: string, { font, size, spacing = 0 }: Style): number {
  return encode(text, font).reduce((width, code) => width + (font.widths[code] * size) / 1000 + spacing, 0);
}

/** Parte un texto en las líneas que caben en un ancho. */
export function wrap(text: string, style: Style, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (line && textWidth(longer, style) > width) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  return [...lines, line];
}

const hex = (codes: Iterable<number>) => [...codes].map((code) => code.toString(16).padStart(2, '0')).join('');

const rgb = (color: string) =>
  color
    .match(/[^#]{2}/g)!
    .map((part) => (parseInt(part, 16) / 255).toFixed(3))
    .join(' ');

/** Un trazo de SVG (solo M, L, C y Z, en mayúscula) en el idioma del PDF. */
const trace = (path: string) =>
  path.replace(/([MLCZ])([^MLCZ]*)/g, (_, command: string, points: string) => `${points} ${command === 'Z' ? 'h' : command.toLowerCase()}\n`);

export class Page {
  drawing = '';
  links = '';

  /** Rellena un trazo, a escala y corrido desde la esquina de la hoja. */
  fill(path: string, color: string, x = 0, y = 0, scale = 1) {
    this.drawing += `q ${scale} 0 0 ${scale} ${x} ${y} cm ${rgb(color)} rg\n${trace(path)}f Q\n`;
  }

  line(path: string, color: string, width: number) {
    this.drawing += `${rgb(color)} RG ${width} w\n${trace(path)}S\n`;
  }

  /** Escribe una línea apoyada en `y`. A la izquierda parte en `x`; a la derecha, termina ahí. */
  text(text: string, x: number, y: number, style: Style, align: 'left' | 'right' = 'left') {
    const { font, size, color, spacing = 0 } = style;
    const start = align === 'left' ? x : x - textWidth(text, style);
    this.drawing += `BT ${rgb(color)} rg /${font.name} ${size} Tf ${spacing} Tc 1 0 0 -1 ${start.toFixed(2)} ${y} Tm <${hex(encode(text, font))}> Tj ET\n`;
  }

  link(url: string, x: number, y: number, width: number, height: number) {
    this.links += `<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${x} ${HEIGHT - y - height} ${x + width} ${HEIGHT - y}] /A << /S /URI /URI <${hex(new TextEncoder().encode(url))}> >> >>\n`;
  }
}

/** Arma el archivo. */
export function writePdf(title: string, pages: Page[], fonts: Font[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;

  function write(part: string | Uint8Array) {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part;
    parts.push(bytes);
    length += bytes.length;
  }
  /** Escribe un objeto, que puede traer datos, y devuelve cómo se lo nombra. */
  function add(content: string, data?: string | Uint8Array) {
    offsets.push(length);
    write(`${offsets.length} 0 obj\n${content}`);
    if (data !== undefined) {
      write('\nstream\n');
      write(data);
      write('\nendstream');
    }
    write('\nendobj\n');
    return `${offsets.length} 0 R`;
  }

  write('%PDF-1.7\n');
  // Estos bytes avisan que no es un archivo de puro texto
  write(Uint8Array.of(0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a));

  const resources = fonts.map(({ name, file, metrics, widths }) => {
    const data = add(`<< /Length ${file.length} /Length1 ${file.length} >>`, file);
    const descriptor = add(`<< /Type /FontDescriptor /FontName /AAAAAA+${name} ${metrics} /FontFile2 ${data} >>`);
    const font = add(
      `<< /Type /Font /Subtype /TrueType /BaseFont /AAAAAA+${name} /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 255` +
        ` /Widths [${widths.slice(32).join(' ')}] /FontDescriptor ${descriptor} >>`,
    );
    return `/${name} ${font}`;
  });

  // Cada hoja nombra a la lista de hojas, que se escribe después de ellas
  const list = `${offsets.length + 2 * pages.length + 1} 0 R`;
  const sheets = pages.map(({ drawing, links }) => {
    // Así las medidas parten de arriba, como en la página
    const content = `1 0 0 -1 0 ${HEIGHT} cm\n${drawing}`;
    const contents = add(`<< /Length ${content.length} >>`, content);
    return add(
      `<< /Type /Page /Parent ${list} /MediaBox [0 0 ${WIDTH} ${HEIGHT}] /Contents ${contents}` +
        ` /Resources << /Font << ${resources.join(' ')} >> >> /Annots [${links}] >>`,
    );
  });
  add(`<< /Type /Pages /Count ${pages.length} /Kids [${sheets.join(' ')}] >>`);
  const root = add(
    `<< /Type /Catalog /Pages ${list} /Lang (es-CL) /ViewerPreferences << /DisplayDocTitle true >> >>`,
  );
  const utf16 = [...title].flatMap((character) => [character.charCodeAt(0) >> 8, character.charCodeAt(0) & 0xff]);
  const info = add(`<< /Title <feff${hex(utf16)}> >>`);

  const start = length;
  write(
    `xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n` +
      offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('') +
      `trailer\n<< /Size ${offsets.length + 1} /Root ${root} /Info ${info} >>\nstartxref\n${start}\n%%EOF\n`,
  );

  const file = new Uint8Array(length);
  let at = 0;
  for (const part of parts) {
    file.set(part, at);
    at += part.length;
  }
  return file;
}
