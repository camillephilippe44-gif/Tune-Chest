/** Import MusicXML : tonalités, notes et durées en ABC, lecture d'une archive .mxl. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateRawSync } from "node:zlib";
import {
  getAccidental,
  getKeyAlterations,
  getKeyName,
  getNoteName,
  writeLength,
} from "../../src/js/features/add/score-files/pitches.js";
import { openZip } from "../../src/js/features/add/score-files/unzip.js";

test("tonalités", () => {
  assert.equal(getKeyName(0, "major"), "Cmaj");
  assert.equal(getKeyName(2, "major"), "Dmaj");
  assert.equal(getKeyName(2, "dorian"), "Edor");
  assert.equal(getKeyName(-1, "minor"), "Dmin");
  assert.equal(getKeyName(1, "inconnu"), "Gmaj");
  assert.deepEqual(getKeyAlterations(2), { F: 1, C: 1 });
  assert.deepEqual(getKeyAlterations(-1), { B: -1 });
  assert.deepEqual(getKeyAlterations(0), {});
});

test("hauteurs", () => {
  assert.equal(getNoteName("C", 4), "C");
  assert.equal(getNoteName("C", 3), "C,");
  assert.equal(getNoteName("G", 5), "g");
  assert.equal(getNoteName("G", 6), "g'");
  assert.equal(getAccidental(1), "^");
  assert.equal(getAccidental(-1), "_");
  assert.equal(getAccidental(0), "=");
});

test("durées, en croches", () => {
  assert.equal(writeLength(2, 2), "");
  assert.equal(writeLength(4, 2), "2");
  assert.equal(writeLength(1, 2), "/");
  assert.equal(writeLength(1, 4), "/4");
  assert.equal(writeLength(6, 4), "3/2");
  assert.equal(writeLength(0, 4), "");
});

const encoder = new TextEncoder();

/** Petite archive .zip : `[[nom, texte]]`. */
function createZip(files, isCompressed) {
  const parts = [];
  const index = [];
  let offset = 0;
  for (const [name, text] of files) {
    const nameBytes = encoder.encode(name);
    const raw = encoder.encode(text);
    const content = isCompressed ? deflateRawSync(raw) : raw;
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(26, nameBytes.length, true);
    parts.push(new Uint8Array(header.buffer), nameBytes, content);
    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(10, isCompressed ? 8 : 0, true);
    entry.setUint32(20, content.length, true);
    entry.setUint16(28, nameBytes.length, true);
    entry.setUint32(42, offset, true);
    index.push(new Uint8Array(entry.buffer), nameBytes);
    offset += 30 + nameBytes.length + content.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(10, files.length, true);
  end.setUint32(16, offset, true);
  const bytes = Buffer.concat([...parts, ...index, new Uint8Array(end.buffer)]);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length);
}

for (const isCompressed of [false, true]) {
  test(`archive ${isCompressed ? "compressée" : "non compressée"}`, async () => {
    const files = [
      ["META-INF/container.xml", "<a/>"],
      ["é.xml", "<partition>ré</partition>"],
    ];
    const archive = openZip(createZip(files, isCompressed));
    assert.deepEqual(archive.names, ["META-INF/container.xml", "é.xml"]);
    assert.equal(await archive.readText("é.xml"), "<partition>ré</partition>");
    assert.equal(await archive.readText("absent"), null);
  });
}

test("archive abîmée", () => {
  assert.throws(() => openZip(new ArrayBuffer(40)), /Archive illisible/);
});
