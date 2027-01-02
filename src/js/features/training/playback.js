/** Lecture de l'entraînement : tout, un passage en boucle, ou phrase par phrase. */
import { displayTitle } from "../../bridges/common.js";
import { play } from "../../shared/playback/player.js";
import { ENDLESS } from "../../shared/playback/events.js";
import {
  followPlayback,
  listAccompaniment,
  removeChords,
  setPlaybackSpeed,
} from "../../bridges/training.js";
import { createCallAndResponse } from "./phrases.js";
import { findDancedStart, listDancedTurns, listTurns } from "./program.js";
import { training } from "./state.js";
import { planTempo } from "./tempo-plan.js";

/** Silence entre deux figures, en rondes : quelques secondes, le temps de se replacer. */
const FIGURE_REST = 3;

/**
 * `passage` : `{ piece, start, end }` ou `null` ; `from` : `{ piece, time }`, la note de départ.
 * `onMove({ piece, time, isLast })` suit la musique, et reçoit `null` à l'arrêt ; `isLast` : la fin
 * prévue dans la suite est jouée. `say` écrit où l'on en est.
 */
export function startTraining(pieces, { passage, from, onMove, say }) {
  if (passage) playPassage(pieces, passage, { onMove, say });
  else if (pieces[0].turns) playDanced(pieces, { from, onMove, say });
  else if (training.hasPhrases && pieces.length === 1) playPhrases(pieces[0], { onMove, say });
  else playAll(pieces, { from, onMove, say });
}

function playPassage(pieces, { piece, start, end }, { onMove, say }) {
  const plays = [{ ...pieces[piece], time: 0 }];
  playLoops(plays, {
    passage: { start, end },
    isLooping: true,
    say,
    onMove: (move) => onMove(move && { piece, time: move.time }),
  });
}

function playAll(pieces, { from, onMove, say }) {
  const times = training.isFaster ? 1 : training.times;
  const turns = listTurns(pieces.length, times);
  const plays = turns.map(({ piece, time }) => {
    const { tune, abc, lastAbc, speed } = pieces[piece];
    return { tune, speed, abc: time === times - 1 ? lastAbc : abc };
  });
  const start = from
    ? { index: turns.findIndex(({ piece }) => piece === from.piece), time: from.time }
    : 0;
  playLoops(plays, {
    start,
    isLooping: training.isLooping,
    say,
    onMove(move) {
      if (!move) {
        onMove(null);
        return;
      }
      const { piece, time } = turns[move.index];
      if (!training.isFaster) say(describeTurn(pieces, piece, time, times));
      onMove({ piece, time: move.time, isLast: time === times - 1 });
    },
  });
}

/** Comme au céilí : les tours de chaque morceau, et un silence entre deux figures. */
function playDanced(pieces, { from, onMove, say }) {
  const turns = listDancedTurns(pieces);
  const plays = turns.map(({ piece }) => pieces[piece]);
  const isFigureEnd = (index) =>
    plays[index + 1] && plays[index + 1].figure !== plays[index].figure;
  playLoops(plays, {
    start: from ? findDancedStart(turns, from) : 0,
    isLooping: training.isLooping,
    cuts: turns.map(({ cut }) => cut),
    rests: turns.map((_, index) => (isFigureEnd(index) ? FIGURE_REST : null)),
    say,
    onMove(move) {
      if (!move) {
        onMove(null);
        return;
      }
      const { piece, time, times, cut } = turns[move.index];
      const { figureName, tune } = pieces[piece];
      say(`${figureName} · ${displayTitle(tune.title)} · ${time + 1}/${times}`);
      onMove({ piece, time: move.time + (cut?.start || 0) });
    },
  });
}

function describeTurn(pieces, piece, time, times) {
  const count = times > 1 ? `${time + 1}/${times}` : "";
  if (pieces.length === 1) return count;
  return [`Morceau ${piece + 1}`, count].filter(Boolean).join(" · ");
}

/** Joue, en boucle si demandé ; « de plus en plus vite » change la vitesse à chaque tour. */
function playLoops(plays, options) {
  const { passage = null, start = 0, cuts, rests, isLooping, onMove, say } = options;
  const { speed, hasChords } = training;
  const isFaster = training.isFaster && !cuts;
  const plan = isFaster ? planTempo({ ...training, t0: speed }) : null;
  const scores = plays.map(({ abc }) => (hasChords ? abc : removeChords(abc)));
  play({
    scores,
    chordsByScore: hasChords ? listAccompaniment(plays) : null,
    speed,
    speeds: plays.map((item) => item.speed),
    passage,
    cuts,
    rests,
    start,
    repeats: plan?.loops ?? (isLooping ? ENDLESS : 1),
  });
  let loop = 0;
  let last = { index: 0, time: -1 };
  const sayLoop = () => {
    if (plan) say(`Tour ${loop + 1} · ${plan.getPercent(loop)} %`);
    else if (passage) say(`Tour ${loop + 1}`);
  };
  sayLoop();
  followPlayback((move) => {
    if (move) {
      const isBack =
        move.index < last.index || (move.index === last.index && move.time < last.time);
      last = move;
      if (isBack) {
        loop += 1;
        if (plan) setPlaybackSpeed(plan.getPercent(loop));
        sayLoop();
      }
    } else say("");
    onMove(move);
  });
}

function playPhrases({ abc }, { onMove, say }) {
  const { ph: bars, rp: repeats, speed } = training;
  const chosen = training.hasChords ? abc : removeChords(abc);
  play({ scores: [createCallAndResponse(chosen, bars, repeats)], speed });
  followPlayback((move) => {
    if (move) return;
    say("");
    onMove(null);
  });
  say("À toi après chaque phrase");
}
