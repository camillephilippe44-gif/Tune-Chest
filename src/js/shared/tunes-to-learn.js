/** Morceaux « à apprendre » d'une suite : pour la marquer dans Suites et la montrer dans Apprendre. */
import { findTune } from "../bridges/common.js";

/** Chaque morceau une seule fois, même s'il revient dans la suite. */
export const listTunesToLearn = ({ ids }) =>
  [...new Set(ids.map(findTune))].filter((tune) => tune?.learn);
