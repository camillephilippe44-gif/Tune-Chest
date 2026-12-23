/** Affiche la liste des programmes, le programme ouvert, ou le set ouvert. */
import { syncSharedDocuments } from "../../shared/legacy-sharing.js";
import { drawList } from "./list.js";
import { drawProgram } from "./program.js";
import { drawSet } from "./set.js";
import { NONE, getOpenProgram, getOpenSet, state } from "./state.js";

export function showCeilidhs() {
  syncSharedDocuments();
  draw();
}

function draw() {
  if (!getOpenProgram()) state.program = NONE;
  if (!getOpenSet()) state.set = NONE;
  if (state.program === NONE) drawList(draw);
  else if (state.set === NONE) drawProgram(draw);
  else drawSet(draw);
}
