/**
 * Tient à jour ce que les remplaçants voient : juste après l'échange du groupe avec les autres
 * membres, l'appli d'un titulaire envoie la nouvelle version des concerts qui ont changé.
 */
import { isSameData } from "../../../shared/merge.js";
import { packSong } from "../../../bridges/setlists.js";
import { getCurrentDay } from "../agenda/events.js";
import { listMemberPseudos, loadMembers } from "../members.js";
import { getBands, normalizeBand } from "../store.js";
import { buildConcertCopy, markAsGone } from "./concert-copy.js";
import { fetchCopies, isNotReady, updateCopy } from "./server.js";
import { findTarget } from "./substitutes.js";

/** Dernière version du groupe déjà comparée : `{ identifiant du partage: numéro }`. */
const checkedRevisions = {};

export async function updateSubstituteCopies() {
  for (const band of getBands()) {
    const { sh: sharing, shb: base } = band;
    if (!sharing?.id || !base || checkedRevisions[sharing.id] === base.rev) continue;
    try {
      await updateBandCopies(band);
      checkedRevisions[sharing.id] = base.rev;
    } catch (error) {
      if (!isNotReady(error)) console.warn("Remplaçants non mis à jour", error);
    }
  }
}

async function updateBandCopies(band) {
  const rows = await fetchCopies(band.sh.id);
  if (!rows.length) return;
  normalizeBand(band);
  await loadMembers(band);
  const pseudos = listMemberPseudos(band);
  for (const { id, event_id: eventId, data } of rows) {
    // Un concert passé reste tel qu'il a été joué.
    if (data.ev?.d < getCurrentDay()) continue;
    const target = findTarget(band, eventId);
    const copy = target ? buildConcertCopy(band, target, packSong, pseudos) : markAsGone(data);
    if (!isSameData(copy, data)) await updateCopy(id, copy);
  }
}
