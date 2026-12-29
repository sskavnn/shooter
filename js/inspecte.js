/* Inspection de l'arme : l'entrée commune au jeu (œil du joueur, vue de dos, autres joueurs). Les gestes sont dans inspections.js.
   Tout dépend de l'avancement u, de 0 à 1. */
import { STYLES } from './styles.js';
import { vuePropre, gestePropre } from './inspections.js';
// secondes, par finition mythique ; sans finition, chaque modèle a sa durée (duree, dans inspections.js)
export const DUREE = { '': 4.2, prisme: 5, dorure: 5, abysse: 5.2, contretemps: 5.4, ultime: 5.8, ...Object.fromEntries(Object.entries(STYLES).map(([n, s]) => [n, s.duree])) };
// place et orientation de l'arme
export const vue = (style, u, cle) => vuePropre(style, cle, u);
// les mains et la mécanique, dans le repère de l'arme
export const gestes = (style, u, o) => gestePropre(style, o.d.cle, u, o);
