/** Import des suites : dans les miennes, ou dans « À apprendre ». */
import { addTuneContexts, ensureSetUid, getSets, guessSetCategory } from "../../bridges/common.js";
import { addSetToLearn, listSetsToLearn } from "../../shared/sets-to-learn.js";
import { addContexts } from "./tunes.js";

/** Rend le nombre de suites ajoutées, et la table « suite reçue → suite chez moi » pour les setlists. */
export function importSets(options, tuneIds) {
  const { sets, from, isDraft, isToLearn, contexts = [] } = options;
  const setIds = {};
  let addedCount = 0;
  for (const received of sets || []) {
    const ids = (received.ids || [])
      .map((id) => tuneIds[id])
      .filter(Boolean)
      .map(String);
    if (!ids.length) continue;
    let mine = findSameSet(received.name, ids, isToLearn);
    if (!mine) {
      mine = toSet(received, ids, tuneIds, from);
      if (isDraft) mine.draft = 1;
      if (isToLearn) addSetToLearn(Object.assign(mine, { uid: ensureSetUid(mine) }));
      else getSets().push(mine);
      addContexts(received.ctx);
      addTuneContexts(mine);
      addedCount += 1;
    }
    if (contexts.length) mine.ctx = [...new Set([...(mine.ctx || []), ...contexts])];
    if (received.uid) setIds[received.uid] = ensureSetUid(mine);
  }
  return { addedCount, setIds };
}

/** Une suite déjà dans les miennes n'a pas besoin d'être aussi dans « À apprendre ». */
const findSameSet = (name, ids, isToLearn) =>
  [...getSets(), ...(isToLearn ? listSetsToLearn() : [])].find(
    (set) => set.name === name && set.ids.map(String).join() === ids.join(),
  );

function toSet(received, ids, tuneIds, from) {
  return {
    name: received.name,
    ids,
    cat: guessSetCategory(ids),
    t: Date.now(),
    ctx: Array.isArray(received.ctx) ? received.ctx : [],
    tr: translateIds(received.tr, tuneIds, "string"),
    kb: translateIds(received.kb, tuneIds, "number"),
    sp: translateIds(received.sp, tuneIds, "number"),
    num: Number(received.num) > 0 ? Number(received.num) : undefined,
    from: from || received.from || undefined,
  };
}

/** Transitions, choix et vitesses, rangées par numéro de morceau : chaque numéro est remplacé par le mien. */
function translateIds(received, tuneIds, type) {
  const entries = Object.entries(received || {})
    .filter(([id, value]) => tuneIds[id] != null && typeof value === type)
    .map(([id, value]) => [String(tuneIds[id]), value]);
  return entries.length ? Object.fromEntries(entries) : undefined;
}
