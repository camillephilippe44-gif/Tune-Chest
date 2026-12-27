/**
 * Partitions vraiment corrigées par la personne : `tune.cor` garde l'empreinte de sa correction.
 * Si elle prend ensuite la version de quelqu'un d'autre, l'empreinte ne correspond plus et le
 * morceau n'est plus compté. Une copie ou un import ne compte donc jamais.
 */
import { hashText } from "../../services/hash.js";
import { normalizeAbc } from "./abc-text.js";

const getFingerprint = (abc) => hashText(normalizeAbc(abc));

/** Remplace la partition ; elle compte comme corrigée si des notes ont changé. */
export function correctScore(tune, abc) {
  const isCorrected = normalizeAbc(tune.abc) !== normalizeAbc(abc);
  tune.abc = abc;
  if (isCorrected) signCorrection(tune);
}

export function signCorrection(tune) {
  tune.cor = getFingerprint(tune.abc);
}

export const isCorrected = ({ cor: fingerprint, abc }) =>
  Boolean(fingerprint) && fingerprint === getFingerprint(abc);
