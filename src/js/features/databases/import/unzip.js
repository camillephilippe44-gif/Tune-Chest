/** Ouvre une archive .zip et rend le texte des fichiers dont le nom convient. */
const END_MARK = 0x06054b50;
const ENTRY_MARK = 0x02014b50;
const END_LENGTH = 22;
const ENTRY_LENGTH = 46;
const FILE_HEADER_LENGTH = 30;
const NOT_COMPRESSED = 0;

/** `buffer` : contenu de l'archive ; `accepts(nom)` choisit les fichiers. */
export async function unzipTexts(buffer, accepts) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const texts = [];
  for (const entry of listEntries(view, bytes)) {
    if (!accepts(entry.name)) continue;
    const start = findContent(view, entry.offset);
    const content = bytes.subarray(start, start + entry.size);
    const isPlain = entry.method === NOT_COMPRESSED;
    texts.push(new TextDecoder().decode(isPlain ? content : await inflate(content)));
  }
  return texts;
}

/** Les fichiers sont décrits à la fin de l'archive. */
function listEntries(view, bytes) {
  let end = bytes.length - END_LENGTH;
  while (end >= 0 && view.getUint32(end, true) !== END_MARK) end -= 1;
  if (end < 0) throw new Error("zip");
  const count = view.getUint16(end + 10, true);
  let position = view.getUint32(end + 16, true);
  const entries = [];
  while (entries.length < count && view.getUint32(position, true) === ENTRY_MARK) {
    const nameLength = view.getUint16(position + 28, true);
    const extraLength = view.getUint16(position + 30, true) + view.getUint16(position + 32, true);
    const nameStart = position + ENTRY_LENGTH;
    entries.push({
      method: view.getUint16(position + 10, true),
      size: view.getUint32(position + 20, true),
      offset: view.getUint32(position + 42, true),
      name: new TextDecoder().decode(bytes.subarray(nameStart, nameStart + nameLength)),
    });
    position = nameStart + nameLength + extraLength;
  }
  return entries;
}

function findContent(view, offset) {
  const nameLength = view.getUint16(offset + 26, true);
  const extraLength = view.getUint16(offset + 28, true);
  return offset + FILE_HEADER_LENGTH + nameLength + extraLength;
}

async function inflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
