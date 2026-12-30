/* Relevé des saccades : chaque image qui dure plus de 50 ms est notée avec ce que le jeu faisait à ce moment-là. Rien n'est envoyé :
   le joueur copie le relevé lui-même (Options, Image). Ni pseudo ni identifiant dedans. */
const SEUIL = 50,
  MAX = 400;
export function createSaccades({ version, carte }) {
  const L = [],
    fps = new Uint32Array(500); // combien d'images à chaque cadence
  let n = 0,
    duree = 0,
    pire = 0,
    total = 0,
    avant = null,
    juste = true; // la première image après un arrêt normal ne compte pas
  return {
    saute: () => (juste = true),
    /* ms : durée de l'image qui vient de finir. e : ce qu'elle a fait, noté pendant qu'elle se calculait :
       { calcul, dessin, prog, tex, ou, joueurs, prep } */
    note(ms, e, t) {
      const a = avant;
      avant = e;
      if (juste || !a) return void (juste = false);
      n++;
      duree += ms;
      fps[Math.min(499, Math.round(1000 / Math.max(2, ms)))]++;
      if (ms < SEUIL) return;
      total++;
      pire = Math.max(pire, ms);
      if (L.length >= MAX) L.shift();
      L.push({ t, ms, ...a });
    },
    texte(reglages) {
      const rang = (q) => {
          let r = n * q;
          for (let i = 0; i < 500; i++) if ((r -= fps[i]) <= 0) return i;
          return 0;
        },
        s = (v) => String(Math.round(v));
      return [
        'Relevé des saccades · version ' + version,
        carte() + ' · ' + navigator.hardwareConcurrency + ' cœurs · ' + reglages,
        n ? s(duree / 60000) + ' min · ' + s((n * 1000) / duree) + ' images/s en moyenne · ' + rang(0.5) + ' en médiane · 1 image sur 100 sous ' + rang(0.01) : 'Aucune image notée',
        total + ' saccades de plus de ' + SEUIL + ' ms · la pire : ' + s(pire) + ' ms',
        '',
        'minute | ms | calcul | dessin | programmes | textures | en préparation | joueurs | où',
        ...L.map((q) => [(q.t / 60000).toFixed(2), s(q.ms), s(q.calcul), s(q.dessin), q.prog, q.tex, q.prep, q.joueurs, q.ou].join(' | ')),
      ].join('\n');
    },
    get total() {
      return total;
    },
  };
}
