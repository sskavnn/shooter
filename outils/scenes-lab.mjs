/* Les scènes de outils/filme-lab.mjs. Chaque joueur a sa fonction, exécutée dans sa page (rien d'extérieur n'y est visible : tout passe par
   S et G) ; le premier est filmé. Elle rend ce qui se joue à chaque pas. */
export const SCENES = {
  grappin: {
    affiche: 1.3,
    style: '#toast,#res{display:none!important}', // le stand croit qu'on lance son chrono
    scenes: [
      {
        duree: 3.6,
        j: [
          () => {
            // au hub, vers le toit de l'atelier
            const p = { x: 36.6, y: 5.9, z: -11 };
            G.tp([19.5, 0, -3, (13 * Math.PI) / 8]);
            return S.plan(
              [
                [0.1, () => S.tient('KeyW', 'ShiftLeft')],
                [0.8, () => S.touche('KeyZ')],
                [3, () => S.tient()],
              ],
              (t) => {
                if (t < 1) S.vise(p, t < 0 ? 30 : 12);
                else if (G.pitch > -0.12) G.pitch -= 0.01;
                if (G.P.gr?.tire && Math.hypot(G.P.p.x - p.x, G.P.p.z - p.z) < 3) (S.touche('KeyE'), S.tient('KeyW'), (O.fin = t + 0.1));
                if (t > O.fin) S.tient();
              },
            );
          },
        ],
      },
    ],
  },
  retour: {
    affiche: 3.5,
    scenes: [
      {
        duree: 5.2,
        avant: 2,
        j: [
          () => {
            G.tp([0, 0, 16.2, Math.PI]);
            S.npc().forEach((b) => (b.p.x = 90));
            G.CERV.pense = () => {};
            G.P.adr = 100;
            return S.plan(
              [
                [0.2, () => S.tient('KeyW', 'ShiftLeft')],
                [1.5, () => S.tient('KeyW', 'KeyD', 'ShiftLeft')],
                [2.3, () => S.tient('KeyW', 'ShiftLeft')],
                [3, () => (S.tient(), S.touche('KeyH'))],
              ],
              (t) => (S.npc().forEach((b) => (b.p.x = 90)), t > 1.2 && t < 2.6 && (G.yaw -= 0.008)),
            );
          },
        ],
      },
    ],
  },
  chance: {
    affiche: 1.6,
    scenes: [
      {
        duree: 5,
        j: [
          () => {
            G.tp([0, 0, 16.2, Math.PI]);
            const b = S.bot(4.5, 26);
            S.touche('Digit2');
            Object.assign(G.P, { hp: 22, adr: 70, inv: 0 });
            return S.plan(
              [
                [0.1, () => S.tient('KeyW')],
                [0.8, () => (S.tient(), Object.assign(G.P, { hp: 10, inv: 0 }), G.essais.hurt(50, b, { x: -0.4, y: 0, z: -0.9 }, 'body'), S.m(false, true))],
                [1.9, () => S.m(true, true)],
                [4, () => S.m(false, false)],
              ],
              (t) => {
                b.pose(4.5, 26);
                if (t < 0.8) G.P.hp = 22;
                if (t < 0.5) S.vise({ x: -3, y: 1.4, z: 28 }, 20);
                else if (b.alive) S.vise(S.buste(b), t < 1.2 ? 3 : 8);
                if (!b.alive) S.m(false, false);
              },
            );
          },
        ],
      },
    ],
  },
  sacrifice: {
    affiche: 0.9,
    scenes: [
      ['Digit3', 0.75, 0.1],
      ['Digit2', 0.6, 0],
    ].map(([arme, quand, haut]) => ({
      duree: 2.3,
      avant: 1.2,
      o: { arme, quand, haut },
      j: [
        () => {
          const { arme, quand, haut } = O;
          G.CERV.pense = () => {};
          G.tp([0, 0, 16.2, Math.PI]);
          G.P.sans = [];
          G.takeKit(true);
          S.touche(arme);
          return S.plan(
            [
              [0, () => S.tient('KeyW', 'ShiftLeft')],
              [quand, () => S.touche('KeyG')],
              [2.4, () => S.tient()],
            ],
            () => {
              S.npc().forEach((b) => (b.p.x = 90));
              G.pitch = haut;
              if (S.t < quand && G.P.ammo[G.P.w] < 1) G.P.ammo[G.P.w] = 5;
            },
          );
        },
      ],
    })),
  },
  lancer: {
    affiche: 1.05,
    scenes: [
      {
        duree: 4.6,
        avant: 1.2,
        j: [
          () => {
            G.tp([0, 0, 16.2, Math.PI]);
            const b = S.bot(0.6, 23);
            S.touche('Digit2');
            return S.plan(
              [
                [-0.05, () => (G.P.ammo[1] = 3)],
                [0.05, () => S.m(true, false)],
                [0.4, () => (S.m(false, false), (G.P.ammo[1] = 0))],
                [0.8, () => S.touche('KeyG')],
                [1.7, () => S.m(true, false)],
                [1.8, () => S.m(false, false)],
                [2.1, () => S.m(true, false)],
                [2.2, () => S.m(false, false)],
                [2.5, () => S.m(true, false)],
                [2.6, () => S.m(false, false)],
                [2.9, () => S.m(true, false)],
                [3, () => (S.m(false, false), S.tient('KeyW', 'ShiftLeft'))],
              ],
              (t) => {
                b.pose(0.6, 23);
                if (b.alive) {
                  if (t < 0.8) b.hp = 100;
                  S.vise(S.buste(b), 14);
                  if (t < 0.7) G.yaw += 0.004; // les premières balles passent à côté
                }
              },
            );
          },
        ],
      },
    ],
  },
  contre: {
    affiche: 1.15,
    scenes: [
      {
        duree: 4.2,
        avant: 1.2,
        j: [
          () => {
            G.tp([0, 0, 16.2, Math.PI]);
            const b = S.bot(0.6, 24);
            S.touche('Digit2');
            G.P.adr = 80;
            return S.plan(
              [
                [0.2, () => S.tient('KeyA')],
                [0.9, () => ((b.bt = 2.5), (b.hp = 45))],
                [1.35, () => S.touche('KeyF')],
                [1.9, () => (S.tient('KeyD'), S.m(true, true))],
                [3.2, () => (S.tient(), S.m(false, false))],
              ],
              (t) => {
                b.pose(0.6 + Math.sin(Math.max(0, t) * 2) * 0.8, 24);
                if (b.alive) S.vise(S.buste(b), 10);
                else S.m(false, false);
              },
            );
          },
        ],
      },
    ],
  },
  parade: {
    affiche: 1.2,
    scenes: [
      {
        duree: 4,
        avant: 1.6,
        j: [
          () => {
            G.tp([0, 0, 16.2, Math.PI]);
            G.STASH.poseLame({ on: 1 });
            const b = S.bot(0, 20);
            let z = 20,
              x = 0;
            return S.plan(
              [
                [-1.4, () => S.touche('Digit4')],
                [1.05, () => (S.touche('KeyX'), Object.assign(G.P, { inv: 0 }))],
                [1.1, () => Object.assign(b, { melT: 0.001, melF: false })],
                [1.55, () => S.m(true, false)],
                [1.62, () => S.m(false, false)],
                [2.1, () => S.m(true, false)],
                [2.17, () => S.m(false, false)],
              ],
              (t) => {
                // il court sur moi, puis reste au contact
                const d = t < 0 ? 5 : Math.max(1.15, 5 - t * 4);
                x = G.P.p.x;
                z = G.P.p.z + d;
                if (t < 1.6 && b.alive) b.hp = 100;
                b.pose(x, z);
                if (t < 0.9) b.melT = 9;
                G.P.hp = 100;
                S.vise(S.buste(b), 10);
              },
            );
          },
        ],
      },
    ],
  },
  rebond: {
    affiche: 1.4,
    scenes: [
      {
        duree: 4.4,
        avant: 1.2,
        j: [
          async () => {
            const { ray, boxNormal, free, groundAt } = await import('./js/level.js'),
              { renvoie } = await import('./js/rebond.js');
            let c = null;
            for (let x = -14; x <= 14 && !c; x += 1)
              for (let z = 18; z <= 46 && !c; z += 1)
                for (let a = 0; a < 24 && !c; a++) {
                  const yaw = (a * Math.PI) / 12 + 0.13,
                    d = { x: -Math.sin(yaw), y: 0, z: -Math.cos(yaw) };
                  if (Math.abs(groundAt(x, z, 1)) > 0.05 || !free(x, 0.02, z, 1.9)) continue;
                  const h = ray({ x, y: 1.35, z }, d, 9);
                  if (!h.box || h.t < 4 || h.t > 8) continue;
                  const e = { x: x + d.x * h.t, y: 1.35, z: z + d.z * h.t },
                    n = boxNormal(e, h.box),
                    k = Math.abs(n[0] * d.x + n[2] * d.z);
                  if (n[1] || k > 0.62 || k < 0.35) continue;
                  const v = renvoie(n, d),
                    q = { x: e.x + v.x * 3.6, z: e.z + v.z * 3.6 };
                  if (ray({ x: e.x + v.x * 0.02, y: 1.35, z: e.z + v.z * 0.02 }, v, 5).box || Math.abs(groundAt(q.x, q.z, 1)) > 0.05 || !free(q.x, 0.02, q.z, 1.9)) continue;
                  c = { x, z, yaw, q, e };
                }
            G.tp([c.x, 0, c.z, c.yaw]);
            const b = S.bot(c.q.x, c.q.z);
            S.touche('Digit1');
            G.P.adr = 100;
            let pret = false;
            return S.plan(
              [
                [0.5, () => S.m(false, true)],
                [0.8, () => S.touche('KeyF')],
                [2.3, () => S.m(true, true)],
                [2.4, () => S.m(false, true)],
                [2.7, () => S.m(true, true)],
                [2.8, () => S.m(false, true)],
                [3.1, () => S.m(true, true)],
                [3.2, () => S.m(false, true)],
                [3.7, () => S.m(false, false)],
              ],
              (t) => {
                b.pose(c.q.x, c.q.z);
                if (b.alive && t < 2) b.hp = 80;
                if (!pret) S.vise({ x: c.e.x, y: 1.25, z: c.e.z }, 8);
                const l = G.essais.apercu();
                if (l && t > 1 && !l.touche && b.alive && !pret) {
                  // il se met sur la ligne : c'est elle qu'on montre
                  const n = Math.hypot(l.z[0] - l.a[0], l.z[2] - l.a[2]) || 1;
                  c.q = { x: l.a[0] + ((l.z[0] - l.a[0]) / n) * 3, z: l.a[2] + ((l.z[2] - l.a[2]) / n) * 3 };
                }
              },
            );
          },
        ],
      },
    ],
  },
  arm: {
    mode: 'arm',
    joueurs: 2,
    hasard: 0.2,
    affiche: 1.2,
    scenes: [
      {
        duree: 3.2,
        j: [
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(), L.yaw]);
            S.touche('Digit2');
            return (t) => S.feu(S.net('Bravo'), t > 0.9);
          },
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(9), L.dos]);
            return S.plan([[0.1, () => S.tient('KeyA')], [0.8, () => S.tient('KeyD')], [1.8, () => S.tient()]], () => ((G.P.inv = G.P.adr = 0), S.vise(S.buste(S.net('Alpha')))));
          },
        ],
      },
      {
        quand: () => G.NET.M.n === 2 && G.NET.M.ph === 'play',
        duree: 3.4,
        j: [
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(), L.yaw]);
            G.P.kit[1] && S.touche('Digit' + (G.P.kit[1] + 1));
            return (t) => (S.feu(S.net('Bravo'), t > 1.1), t > 1.1 && (S.t * 5) % 1 < 0.5 && S.m(false, true));
          },
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(9), L.dos]);
            return S.plan([[0.1, () => S.tient('KeyD')], [0.8, () => S.tient('KeyA')], [2, () => S.tient()]], () => ((G.P.inv = G.P.adr = 0), S.vise(S.buste(S.net('Alpha')))));
          },
        ],
      },
    ],
  },
  balle: {
    mode: 'balle',
    joueurs: 3,
    affiche: 1,
    scenes: [
      {
        duree: 4.4,
        j: [
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(), L.yaw]);
            return S.plan(
              [
                [1, () => S.m(true, true)],
                [1.1, () => S.m(false, true)],
                [2.5, () => S.m(true, true)],
                [2.6, () => S.m(false, true)],
                [3.4, () => S.m(false, false)],
              ],
              (t) => ((G.P.inv = 0), t > 0.4 && t < 0.5 && S.m(false, true), S.vise(S.buste(S.net(t < 1.4 ? 'Bravo' : 'Charlie')), 12)),
            );
          },
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(7, -1.6), L.dos]);
            return S.plan([[0.1, () => S.tient('KeyA')], [0.5, () => S.tient('KeyD')], [0.8, () => S.tient()]], () => ((G.P.inv = G.P.adr = 0), S.vise(S.buste(S.net('Alpha')))));
          },
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(9, 1.8), L.dos]);
            return S.plan([[0.4, () => S.tient('KeyD')], [1.2, () => S.tient('KeyA')], [2, () => S.tient()]], () => ((G.P.inv = G.P.adr = 0), S.vise(S.buste(S.net('Alpha')))));
          },
        ],
      },
    ],
  },
  proie: {
    mode: 'proie',
    joueurs: 3,
    affiche: 1.9,
    scenes: [
      {
        duree: 4,
        avant: 0.5,
        j: [
          async () => {
            G.NET.M.pr = G.NET.moi;
            const L = await S.lieu(9);
            G.tp([...L.a(-3), L.yaw]);
            S.touche('Digit2');
            return S.plan(
              [
                [0.1, () => S.tient('KeyW')],
                [0.9, () => S.touche('KeyF')],
                [1.5, () => S.tient('KeyA')],
                [2.6, () => S.tient()],
              ],
              (t) => {
                G.P.hp = Math.max(G.P.hp, 60);
                const b = S.net('Bravo');
                S.feu(b?.alive ? b : S.net('Charlie'), t > 1.2, 9);
              },
            );
          },
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(8, -1.7), L.dos]);
            S.touche('Digit2');
            return S.plan([[0.6, () => S.m(true, false)], [1, () => S.m(false, false)]], () => ((G.P.inv = G.P.adr = 0), S.vise(S.buste(S.net('Alpha')), 3), (G.pitch += 0.004)));
          },
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(9, 1.8), L.dos]);
            S.touche('Digit2');
            return S.plan([[0.2, () => S.tient('KeyA')], [1, () => (S.tient(), S.m(true, false))], [1.5, () => S.m(false, false)]], () => ((G.P.inv = G.P.adr = 0), S.vise(S.buste(S.net('Alpha')), 3), (G.pitch += 0.004)));
          },
        ],
      },
    ],
  },
  cont: {
    mode: 'cont',
    joueurs: 3,
    hasard: 0,
    affiche: 1.1,
    scenes: [
      {
        duree: 5,
        j: [
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(-3), L.yaw]);
            const frappe = (t) => [
              [t, () => S.m(true, false)],
              [t + 0.08, () => S.m(false, false)],
            ];
            return S.plan(
              [
                [0.1, () => S.tient('KeyW', 'ShiftLeft')],
                [0.75, () => G.hit.add('Dash')],
                ...frappe(1.15),
                ...frappe(1.6),
                [2.6, () => G.hit.add('Dash')],
                ...frappe(3),
                ...frappe(3.45),
              ],
              () => {
                G.P.hp = 100;
                const b = S.net('Bravo'),
                  q = b?.alive && !O.pris ? b : ((O.pris = true), S.net('Charlie'));
                if (!q?.alive) return S.tient();
                S.vise(S.buste(q), 12);
                Math.hypot(q.p.x - G.P.p.x, q.p.z - G.P.p.z) < 1.3 ? S.tient() : S.t > 0.1 && S.tient('KeyW', 'ShiftLeft');
              },
            );
          },
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(5, -1), L.dos]);
            return S.plan([[0.5, () => S.tient('KeyS')], [1.4, () => S.tient()]], () => ((G.P.inv = 0), S.vise(S.buste(S.net('Alpha')), 5)));
          },
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(9, 1.5), L.dos]);
            return S.plan([[1.6, () => S.tient('KeyS')], [2.4, () => S.tient()]], () => ((G.P.inv = 0), S.vise(S.buste(S.net('Alpha')), 5)));
          },
        ],
      },
    ],
  },
  suite: {
    mode: 'suite',
    joueurs: 2,
    affiche: 0.8,
    scenes: [
      {
        // première manche, pas filmée : Bravo gagne et devient la cible
        duree: 0,
        avant: 2.5,
        j: [
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(), L.yaw]);
            return () => (G.P.inv = 0);
          },
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(8), L.dos]);
            S.touche('Digit2');
            return (t) => {
              const a = S.net('Alpha');
              if (a) S.feu({ alive: a.alive, p: { ...a.p, y: a.p.y - 0.25 } }, t > -1.5);
            };
          },
        ],
      },
      {
        quand: () => G.NET.M.n === 2 && G.NET.M.ph === 'play',
        duree: 3.2,
        j: [
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(), L.yaw]);
            S.touche('Digit2');
            return (t) => {
              const b = S.net('Bravo');
              if (b) S.feu({ alive: b.alive, p: { ...b.p, y: b.p.y - 0.2 } }, t > 1.3);
            };
          },
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(9), L.dos]);
            S.m(false, false);
            return S.plan([[0.1, () => S.tient('KeyA')], [0.7, () => S.tient('KeyD')], [1.6, () => S.tient()]], () => ((G.P.inv = G.P.adr = 0), S.vise(S.buste(S.net('Alpha')))));
          },
        ],
      },
      {
        quand: () => G.NET.M.n === 3 && G.NET.M.ph === 'play',
        duree: 3,
        j: [
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(), L.yaw]);
            return (t) => (S.feu(S.net('Bravo'), t > 1), t > 1 && (t * 5) % 1 < 0.5 && S.m(false, true));
          },
          async () => {
            const L = await S.lieu(9);
            G.tp([...L.a(9), L.dos]);
            S.touche('Digit2');
            return S.plan([[0.1, () => S.tient('KeyD')], [0.7, () => S.tient('KeyA')], [1.6, () => S.tient()]], () => ((G.P.inv = G.P.adr = 0), S.vise(S.buste(S.net('Alpha')))));
          },
        ],
      },
    ],
  },
  sol: {
    mode: 'sol',
    joueurs: 2,
    affiche: 0.6,
    scenes: [
      {
        duree: 4.8,
        j: [
          async () => {
            const { ray, free } = await import('./js/level.js');
            let m = null;
            for (const { p, w } of G.essais.sol())
              for (let a = 0; a < 16 && w === 1; a++) {
                const y = (a * Math.PI) / 8,
                  f = { x: -Math.sin(y), z: -Math.cos(y) };
                if ([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7].every((d) => free(p[0] + f.x * d, p[1] + 0.05, p[2] + f.z * d, 1.8)) && !ray({ x: p[0], y: p[1] + 1.2, z: p[2] }, { x: f.x, y: 0, z: f.z }, 7).box) m ||= { p, y, f };
              }
            if (!m) throw new Error('pas de place');
            G.tp([m.p[0] - m.f.x * 4.5, m.p[1], m.p[2] - m.f.z * 4.5, m.y]);
            S.face = m;
            return S.plan(
              [
                [0.2, () => S.tient('KeyW', 'ShiftLeft')],
                [1.15, () => S.tient()],
                [1.6, () => S.m(true, true)],
                [1.75, () => S.m(false, true)],
                [2, () => (S.m(false, false), (G.P.ammo[G.P.w] = 0))],
                [2.7, () => S.touche('KeyG')],
              ],
              (t) => {
                const b = S.net('Bravo');
                if (b?.alive) S.vise(S.buste(b), t < 1 ? 6 : 12);
              },
            );
          },
          () => () => {
            G.P.inv = G.P.adr = 0;
            if (G.P.st !== 'dead') G.P.hp = S.t < 2.3 ? 400 : 30; // il tient jusqu'à l'arme lancée
            const a = S.net('Alpha');
            if (!a || O.pose) return;
            // devant l'autre, à sept mètres de l'arme
            const f = { x: -Math.sin(a.yaw), z: -Math.cos(a.yaw) };
            if (S.t > -0.4) ((O.pose = 1), G.tp([a.p.x + f.x * 11, a.p.y, a.p.z + f.z * 11, a.yaw + Math.PI]));
          },
        ],
      },
    ],
  },
  eject: {
    mode: 'eject',
    joueurs: 2,
    affiche: 1.3,
    scenes: [
      {
        duree: 3.8,
        j: [
          () => {
            G.tp([1, 7, 2.2, -Math.PI / 2]);
            S.touche('Digit3');
            return S.plan(
              [
                [1, () => S.m(true, false)],
                [1.1, () => S.m(false, false)],
                [1.35, () => S.tient('KeyW')],
                [2.1, () => S.tient()],
              ],
              (t) => ((G.P.hp = 100), t < 2.6 && S.vise(S.buste(S.net('Bravo')), 8)),
            );
          },
          () => {
            G.tp([6, 7, 1.4, Math.PI / 2]);
            return () => ((G.P.inv = 0), G.P.st !== 'dead' && S.t < 1 && S.vise(S.buste(S.net('Alpha'))));
          },
        ],
      },
    ],
  },
};
