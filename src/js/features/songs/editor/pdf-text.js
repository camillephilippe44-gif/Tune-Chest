/** Texte d'un PDF, colonnes gardées : les accords restent au-dessus de leurs mots. */
const LIBRARY = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
/** Largeur moyenne d'une lettre, en points. */
const LETTER_WIDTH = 5.2;
const SAME_LINE = 3;
const WORD_GAP = 1.2;
const VERTICAL = 5;
const HORIZONTAL = 4;

class MissingReaderError extends Error {}
export const isPdfReaderMissing = (error) => error instanceof MissingReaderError;

export async function readPdfText(file) {
  const pdfjs = await loadReader();
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const lines = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const { items } = await page.getTextContent();
    lines.push(...groupByLine(items).map(writeLine), "");
  }
  return removeMargin(lines)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function loadReader() {
  if (!window.pdfjsLib) {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `${LIBRARY}pdf.min.js`;
      script.onload = resolve;
      script.onerror = () => reject(new MissingReaderError());
      document.head.append(script);
    });
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${LIBRARY}pdf.worker.min.js`;
  }
  return window.pdfjsLib;
}

/** Morceaux de texte rangés par ligne, de haut en bas et de gauche à droite. */
function groupByLine(items) {
  const lines = [];
  for (const { str: text, transform, width = 0 } of items) {
    if (!text) continue;
    const top = transform[VERTICAL];
    let line = lines.find((candidate) => Math.abs(candidate.top - top) < SAME_LINE);
    if (!line) {
      line = { top, parts: [] };
      lines.push(line);
    }
    line.parts.push({ text, left: transform[HORIZONTAL], width });
  }
  return lines
    .sort((a, b) => b.top - a.top)
    .map(({ parts }) => parts.sort((a, b) => a.left - b.left));
}

function writeLine(parts) {
  let line = "";
  let previousEnd = null;
  for (const { text, left, width } of parts) {
    const isSeparateWord = previousEnd !== null && left - previousEnd > WORD_GAP;
    if (isSeparateWord && line && !/\s$/.test(line) && !/^\s/.test(text)) line += " ";
    line = line.padEnd(Math.round(left / LETTER_WIDTH)) + text;
    previousEnd = left + width;
  }
  return line.trimEnd();
}

function removeMargin(lines) {
  const margins = lines.filter((line) => line.trim()).map((line) => line.match(/^ */)[0].length);
  const margin = margins.length ? Math.min(...margins) : 0;
  return lines.map((line) => line.slice(margin));
}
