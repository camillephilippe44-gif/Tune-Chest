/**
 * Théorie des accords (js/core/chords/).
 *
 * Une position s'écrit `frets` : la case de chaque corde, de la plus grave à la plus aiguë ;
 * 0 pour une corde à vide, -1 pour une corde étouffée. Une note est un nombre de 0 (Do) à 11 (Si).
 */
import { app } from "./registry.js";
export * from "../core/chords/index.js";

/** Position la plus utilisée par la personne pour cet accord, ou `null`. */
export const getUsualPosition = (name) => app.grids.getUsualPosition(name);
