/**
 * Petit générateur de PDF : du texte en Helvetica sur des pages A4, sans bibliothèque.
 * Mesures en points (1/72 de pouce), comptées depuis le bas de la page.
 */
import { last } from "../../shared/lists.js";

const PAGE = { width: 595, height: 842, margin: 56 };
const LINE_HEIGHT = 1.4;
/** Largeur moyenne d'une lettre, par rapport à sa taille : assez juste pour couper les lignes. */
const LETTER_WIDTH = { bold: 0.56, regular: 0.5 };
const BLUE = "0.184 0.435 0.820 rg";
const BLACK = "0 g";
/** Objets fixes au début du fichier : catalogue, liste des pages et deux polices. */
const FIRST_PAGE_OBJECT = 5;

/** Remplace ce que la police standard ne sait pas écrire. */
const toLatin1 = (text) =>
  String(text)
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/[^\x00-\xff]/g, "?");
const escapeText = (text) => toLatin1(text).replace(/([\\()])/g, "\\$1");
const measure = (text, { size, bold }) =>
  toLatin1(text).length * size * (bold ? LETTER_WIDTH.bold : LETTER_WIDTH.regular);

/** Coupe un texte en lignes qui tiennent dans `width`. */
export function wrapText(text, font, width) {
  return String(text)
    .split("\n")
    .flatMap((paragraph) => {
      const lines = [];
      let current = "";
      for (const word of paragraph.split(/\s+/).filter(Boolean)) {
        const longer = current ? `${current} ${word}` : word;
        if (current && measure(longer, font) > width) {
          lines.push(current);
          current = word;
        } else {
          current = longer;
        }
      }
      return [...lines, current];
    });
}

export class PdfPages {
  #pages = [[]];
  #y = PAGE.height - PAGE.margin;

  skip(height) {
    this.#y -= height;
  }

  /** Écrit un texte sur autant de lignes qu'il faut ; `label` est placé à gauche de la première. */
  writeParagraph(text, font, { indent = 0, label } = {}) {
    const x = PAGE.margin + indent;
    const lines = wrapText(text, font, PAGE.width - PAGE.margin - x);
    lines.forEach((line, index) => {
      this.#startLine(font.size);
      if (label && index === 0) {
        this.#draw(label.text, label.font, x - label.gap - measure(label.text, label.font));
      }
      this.#draw(line, font, x);
    });
  }

  #startLine(size) {
    const height = size * LINE_HEIGHT;
    if (this.#y - height < PAGE.margin) {
      this.#pages.push([]);
      this.#y = PAGE.height - PAGE.margin;
    }
    this.#y -= height;
  }

  #draw(text, { size, bold, blue }, x) {
    const color = blue ? BLUE : BLACK;
    const fontName = bold ? "F2" : "F1";
    const position = `${x.toFixed(1)} ${this.#y.toFixed(1)}`;
    const command = `${color} BT /${fontName} ${size} Tf ${position} Td (${escapeText(text)}) Tj ET`;
    last(this.#pages).push(command);
  }

  toBytes() {
    const text = assembleFile([...createHeader(this.#pages.length), ...this.#createPageObjects()]);
    return Uint8Array.from(text, (character) => character.charCodeAt(0) & 255);
  }

  #createPageObjects() {
    return this.#pages.flatMap((commands, index) => {
      const content = commands.join("\n");
      const contentObject = FIRST_PAGE_OBJECT + 2 * index + 1;
      const size = `/MediaBox [0 0 ${PAGE.width} ${PAGE.height}]`;
      const fonts = "/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >>";
      return [
        `<< /Type /Page /Parent 2 0 R ${size} ${fonts} /Contents ${contentObject} 0 R >>`,
        `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
      ];
    });
  }
}

function createHeader(pageCount) {
  const pageObjects = Array.from({ length: pageCount }, (_, i) => FIRST_PAGE_OBJECT + 2 * i);
  const kids = pageObjects.map((object) => `${object} 0 R`).join(" ");
  const createFont = (name) =>
    `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  return [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${kids}] /Count ${pageCount} >>`,
    createFont("Helvetica"),
    createFont("Helvetica-Bold"),
  ];
}

/** Numérote les objets et ajoute la table de leurs positions, demandée par le format PDF. */
function assembleFile(objects) {
  let text = "%PDF-1.4\n";
  const positions = objects.map((object, index) => {
    const position = text.length;
    text += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return `${String(position).padStart(10, "0")} 00000 n \n`;
  });
  const count = objects.length + 1;
  const table = `xref\n0 ${count}\n0000000000 65535 f \n${positions.join("")}`;
  const trailer = `trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${text.length}\n%%EOF`;
  return text + table + trailer;
}
