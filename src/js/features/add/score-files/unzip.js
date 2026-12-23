/** Lecture d'une archive .zip, sans bibliothèque (le navigateur sait décompresser). */

const END_SIGNATURE = 0x06054b50;
const ENTRY_SIGNATURE = 0x02014b50;
const END_LENGTH = 22;
const ENTRY_LENGTH = 46;
const HEADER_LENGTH = 30;
const MAX_COMMENT = 65536;
const NOT_COMPRESSED = 0;

/** Rend `{ names, readText(nom) }` ; `readText` rend `null` si le fichier n'y est pas. */
export function openZip(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const entries = listEntries(bytes, view);

  async function readText(name) {
    const entry = entries.get(name);
    if (!entry) return null;
    const { start, length, method } = entry;
    const nameLength = view.getUint16(start + 26, true);
    const extraLength = view.getUint16(start + 28, true);
    const from = start + HEADER_LENGTH + nameLength + extraLength;
    const content = bytes.subarray(from, from + length);
    if (method === NOT_COMPRESSED) return new TextDecoder().decode(content);
    const inflated = new Blob([content])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw"));
    return new Response(inflated).text();
  }

  return { names: [...entries.keys()], readText };
}

/** Nom du fichier → sa place dans l'archive. */
function listEntries(bytes, view) {
  const end = findEnd(view);
  const count = view.getUint16(end + 10, true);
  let position = view.getUint32(end + 16, true);
  const entries = new Map();
  for (let index = 0; index < count; index++) {
    if (view.getUint32(position, true) !== ENTRY_SIGNATURE) break;
    const nameLength = view.getUint16(position + 28, true);
    const nameStart = position + ENTRY_LENGTH;
    const name = new TextDecoder().decode(bytes.subarray(nameStart, nameStart + nameLength));
    entries.set(name, {
      method: view.getUint16(position + 10, true),
      length: view.getUint32(position + 20, true),
      start: view.getUint32(position + 42, true),
    });
    const extraLength = view.getUint16(position + 30, true);
    const commentLength = view.getUint16(position + 32, true);
    position = nameStart + nameLength + extraLength + commentLength;
  }
  return entries;
}

/** Le sommaire est à la fin, avant un commentaire facultatif. */
function findEnd(view) {
  const last = view.byteLength - END_LENGTH;
  for (let position = last; position >= Math.max(0, last - MAX_COMMENT); position--) {
    if (view.getUint32(position, true) === END_SIGNATURE) return position;
  }
  throw new Error("Archive illisible.");
}
