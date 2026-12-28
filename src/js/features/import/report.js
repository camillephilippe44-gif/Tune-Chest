/** Message de fin d'import. */
import { notify, toast } from "../../bridges/common.js";

export function showReport(received, counts) {
  if (received.onImported) showShortReport(received, counts);
  else notify(describeImport(counts));
}

export function describeImport(counts) {
  // Des chansons seules : ne pas annoncer « 0 morceau, 0 suite ».
  const hasOnlySongs = counts.songs && !counts.added && !counts.sets && !counts.alreadyThere;
  if (hasOnlySongs && !counts.versions && !counts.setlists) {
    return `${counts.songs} chanson(s) ajoutée(s) dans Mes chansons.`;
  }
  const parts = [
    `${counts.added} ajouté(s)`,
    counts.versions && `${counts.versions} version(s) alternative(s) ajoutée(s)`,
    counts.updated && `${counts.updated} mis à jour`,
    counts.alreadyThere && `${counts.alreadyThere} déjà présent(s)`,
    `${counts.sets} suite(s) importée(s)`,
    counts.setlists && `${counts.setlists} setlist(s) importée(s)`,
    counts.ceilidhs && `${counts.ceilidhs} programme(s) céilí`,
    counts.songs && `${counts.songs} chanson(s)`,
  ];
  return `${parts.filter(Boolean).join(", ")}.`;
}

/** Depuis la page d'un autre musicien, où l'on importe un morceau à la fois. */
function showShortReport({ tunes, isDraft, isToLearn }, counts) {
  const { added, toLearn, versions, updated, sets, alreadyThere, songs } = counts;
  const hasChanged = Boolean(added || versions || updated || sets || songs);
  const parts = [
    added &&
      `${added} ${plural(added, "morceau", "morceaux")} ${plural(added, "importé", "importés")}`,
    toLearn && !isToLearn && `${toLearn} à apprendre`,
    versions && `${versions} ${plural(versions, "version ajoutée", "versions ajoutées")}`,
    updated && `${updated} mis à jour`,
    sets && `${sets} ${plural(sets, "suite", "suites")}`,
    songs && `${songs} ${plural(songs, "chanson", "chansons")}`,
    alreadyThere && !added && !versions && !updated && "déjà chez toi",
  ];
  toast(
    getShortTitle(hasChanged, Boolean(added || sets || songs), { isDraft, isToLearn }),
    parts.filter(Boolean).join(" · ") || tunes[0]?.title || "",
  );
}

function getShortTitle(hasChanged, hasAdded, { isDraft, isToLearn }) {
  if (hasAdded && isDraft) return "📝 Importé en brouillon";
  if (hasAdded && isToLearn) return "📚 Dans À apprendre";
  return hasChanged ? "📥 Importé chez toi" : "Déjà chez toi";
}

const plural = (count, one, many) => (count > 1 ? many : one);
