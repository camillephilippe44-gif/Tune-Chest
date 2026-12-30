/** Morceaux à partager → code court, mis dans un lien ou un QR code. Et l'inverse. */
import { getAppUrl, SESSION } from "../../shared/apps.js";

/** « TCQ1: » : compressé ; « TCQ0: » : tel quel, si l'appareil ne sait pas compresser. */
const CODE = /TCQ([01]):([A-Za-z0-9_-]+)/;
const FORMAT = "gzip";
const BLOCK = 8192;

export async function encodeShare(content) {
  const bytes = new TextEncoder().encode(JSON.stringify(content));
  try {
    return `TCQ1:${toText(await transform(bytes, new CompressionStream(FORMAT)))}`;
  } catch (error) {
    console.warn("Compression impossible", error);
    return `TCQ0:${toText(bytes)}`;
  }
}

/** Trouve le code dans un texte ou un lien. Rend `null` s'il n'y en a pas ; échoue s'il est abîmé. */
export async function decodeShare(text) {
  const match = CODE.exec(text);
  if (!match) return null;
  const [, isCompressed, code] = match;
  const bytes = toBytes(code);
  const content =
    isCompressed === "1" ? await transform(bytes, new DecompressionStream(FORMAT)) : bytes;
  return JSON.parse(new TextDecoder().decode(content));
}

export const createShareLink = (code) => `${getAppUrl(SESSION)}#tc=${code}`;

async function transform(bytes, stream) {
  const writer = stream.writable.getWriter();
  // Sans attendre : l'écriture ne finit que lorsque la lecture commence.
  writer.write(bytes).catch(() => {});
  writer.close().catch(() => {});
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

/** Base 64 sans les signes que les liens n'acceptent pas. */
function toText(bytes) {
  let binary = "";
  for (let start = 0; start < bytes.length; start += BLOCK) {
    binary += String.fromCharCode(...bytes.subarray(start, start + BLOCK));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function toBytes(text) {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  return Uint8Array.from(atob(base64 + padding), (letter) => letter.charCodeAt(0));
}
