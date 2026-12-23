/** Assemblage des morceaux d'une copie de secours. Testé par tests/unit/recorder-capture.test.mjs. */

/** Sans nouvelle depuis ce temps, l'enregistrement n'est plus en cours. */
export const ABANDONED_AFTER_MS = 60000;

/** Rend un `{ id, name, seconds, savedAt, parts, pieceIds }` par enregistrement. */
export function joinPieces(pieces) {
  const recordings = new Map();
  for (const piece of [...pieces].sort((a, b) => a.order - b.order)) {
    const known = recordings.get(piece.recording) ?? { parts: [], pieceIds: [] };
    recordings.set(piece.recording, {
      id: piece.recording,
      name: piece.name,
      seconds: piece.seconds,
      savedAt: piece.savedAt,
      parts: [...known.parts, piece.bytes],
      pieceIds: [...known.pieceIds, piece.id],
    });
  }
  return [...recordings.values()];
}

export const isAbandoned = ({ savedAt }, now) => now - savedAt > ABANDONED_AFTER_MS;
