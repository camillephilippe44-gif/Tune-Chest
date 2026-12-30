/** Petit générateur de PDF, sans bibliothèque : une image par page A4. */

/** En points (1/72 de pouce) ; la marge est celle de l'impression, 12 mm. */
const PAGE = { width: 595, height: 842, margin: 34 };
const IMAGE_QUALITY = 0.93;
/** Objets fixes au début du fichier : catalogue et liste des pages. */
const FIRST_PAGE_OBJECT = 3;
const OBJECTS_PER_PAGE = 3;

/** Contenu d'une image, un caractère par octet, et sa taille. */
export function readJpeg(canvas) {
  const [, encoded] = canvas.toDataURL("image/jpeg", IMAGE_QUALITY).split(",");
  return { data: atob(encoded), width: canvas.width, height: canvas.height };
}

/** `images` : `[{ data, width, height }]`, en JPEG. Rend les octets du fichier. */
export function createImagePdf(images, { isLandscape = false } = {}) {
  const paper = isLandscape ? { ...PAGE, width: PAGE.height, height: PAGE.width } : PAGE;
  const pages = images.flatMap((image, index) => createPage(image, index, paper));
  const text = assembleFile([...createHeader(images.length), ...pages]);
  return Uint8Array.from(text, (character) => character.charCodeAt(0));
}

function createHeader(pageCount) {
  const kids = Array.from(
    { length: pageCount },
    (_, index) => `${FIRST_PAGE_OBJECT + OBJECTS_PER_PAGE * index} 0 R`,
  );
  return [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pageCount} >>`,
  ];
}

/** La page, son contenu (placer l'image en haut, entre les marges) et l'image. */
function createPage({ data, width, height }, index, paper) {
  const number = FIRST_PAGE_OBJECT + OBJECTS_PER_PAGE * index;
  const shownWidth = paper.width - 2 * paper.margin;
  const shownHeight = (shownWidth * height) / width;
  const bottom = paper.height - paper.margin - shownHeight;
  const size = [shownWidth, 0, 0, shownHeight, paper.margin, bottom].map((n) => n.toFixed(2));
  const content = `q ${size.join(" ")} cm /Im Do Q`;
  const box = `/MediaBox [0 0 ${paper.width} ${paper.height}]`;
  const resources = `/Resources << /XObject << /Im ${number + 2} 0 R >> >>`;
  const format = "/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode";
  const image = `/Type /XObject /Subtype /Image /Width ${width} /Height ${height} ${format}`;
  return [
    `<< /Type /Page /Parent 2 0 R ${box} ${resources} /Contents ${number + 1} 0 R >>`,
    createStream("", content),
    createStream(image, data),
  ];
}

const createStream = (description, data) =>
  `<< ${description} /Length ${data.length} >>\nstream\n${data}\nendstream`;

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
