/* Scène du menu : ton personnage devant le hub, et tes amis à côté en multijoueur.
   Elle est à part du terrain : ouvrir le menu en pleine partie ne touche ni au match, ni à la caméra du jeu. */
import * as THREE from 'three';
import { makeMan, setKit, setGun, poseMan, drawTime } from './man.js';
import { WEAPONS } from './config.js';
import { STUDIO } from './level.js';
import { vie as vieLame } from './lame.js';

const cl = (x, a, b) => Math.min(b, Math.max(a, x)),
  vers = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)),
  H = 2.52, // hauteur vue à la distance normale, en mètres
  FOV = 22,
  D = H / 2 / Math.tan((FOV * Math.PI) / 360),
  // recul de la caméra, décalage et flou du décor pour chaque rubrique
  // place de chaque ami, [côté, recul] en mètres : deux à côté de toi, les suivants derrière, dans les intervalles
  PLACE = [[-0.82, 0.5], [0.82, 0.5], [-0.41, 1.5], [0.41, 1.5], [1.23, 1.5]], // prettier-ignore
  VUE = { jouer: [1, 0, 0], multi: [1.12, 0.012, 0], equip: [0.86, -0.02, 2.5], options: [1.1, 0.024, 0.8] };

export function createSceneMenu({ rd, env, skins, moi, amis, calme }) {
  const sc = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50),
    sol = new THREE.Vector3(STUDIO, 0, 0);
  sc.environment = env;
  sc.environmentIntensity = 0.7;
  const sun = new THREE.DirectionalLight('#fff6e2', 2.6);
  sc.add(sun, sun.target, new THREE.HemisphereLight('#f4fbff', '#d6f2dc', 1.35));
  sun.target.position.copy(sol);

  // décor : une vue du hub, gardée en lumière (racine de la valeur / 4) pour passer par les mêmes réglages d'image que le jeu
  const U = { t: { value: null }, r: { value: new THREE.Vector2(1, 1) }, d: { value: new THREE.Vector2() }, f: { value: 0 } },
    fond = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: U,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
        fragmentShader: 'uniform sampler2D t;uniform vec2 r,d;uniform float f;varying vec2 u;void main(){vec3 c=texture2D(t,(u-.5)*r+.5+d,f).rgb;gl_FragColor=vec4(c*c*4.,1.);}',
      }),
    );
  fond.frustumCulled = false;
  fond.renderOrder = -9;
  fond.visible = false;
  sc.add(fond);
  new THREE.TextureLoader().load('./img/menu.webp', (t) => {
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    U.t.value = t;
    fond.visible = true;
  });

  // ombre douce sous les pieds
  const og = document.createElement('canvas');
  og.width = og.height = 64;
  {
    const g = og.getContext('2d'),
      q = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    q.addColorStop(0, 'rgba(4,41,79,.9)');
    q.addColorStop(1, 'rgba(4,41,79,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 64);
  }
  const ombreT = Object.assign(new THREE.CanvasTexture(og), { colorSpace: THREE.SRGBColorSpace }),
    ombreG = new THREE.PlaneGeometry(1.35, 1.05).rotateX(-Math.PI / 2);

  /* Un personnage du menu : sk, sa tenue ; fins, lv, kit, lw, w, lame : son équipement. Il n'est refait que si la tenue change. */
  const debout = (p, x) => ({
    p, v: { x: 0, y: 0, z: 0 }, lean: 0, scare: 0, tip: 0, mode: 'ground', aimYaw: 0, pitch: 0, combat: false, crouch: 0, dd: { x: 0, z: -1 }, n: null, wd: 0, side: 1, prog: 0,
    wl: null, fast: false, spin: false, g: true, cover: null, cs: 1, blind: false, bo: 0, top: 0, reload: 0, insp: -1, leg: false, empty: false, bolt: 0, mel: 9, lame: null, dash: false, tuck: 0, sh: 1, ...x,
  }); // prettier-ignore
  const jette = (h) => {
    if (!h.m) return;
    sc.remove(h.m.root);
    h.m.root.traverse((o) => {
      if (o.userData.keep) return;
      if (o.userData.skin) {
        o.skeleton.dispose();
        return o.material.dispose();
      }
      o.geometry?.dispose();
      o.material?.dispose();
    });
    h.m = null;
  };
  const nouveau = () => {
    const o = new THREE.Mesh(ombreG, new THREE.MeshBasicMaterial({ map: ombreT, transparent: true, depthWrite: false, toneMapped: false }));
    sc.add(o);
    return { m: null, sk: '', eq: '', w: -1, x: 0, z: 0, p: { x: STUDIO, y: 0, z: 0 }, t: Math.random() * 9, ombre: o };
  };
  const habille = (h, q) => {
    if (h.sk !== q.sk || !h.m) {
      jette(h);
      h.m = makeMan(sc, { accent: '#19c3e6', ...skins[q.sk] });
      h.sk = q.sk;
      h.eq = '';
      h.w = -1;
    }
    const eq = [q.fins, q.lv, q.kit, q.lw, !!q.lame, q.lameN, q.lameF].join('/');
    if (h.eq === eq && h.w === q.w) return;
    const m = h.m,
      av = WEAPONS[h.w];
    m.fins = q.fins;
    if (q.lv) m.lv = q.lv;
    m.lame = !!q.lame;
    m.lameN = q.lameN || 0;
    m.lameF = q.lameF || 0;
    const change = av && h.w !== q.w && h.eq;
    setKit(m, q.kit, q.lw);
    setGun(m, WEAPONS[q.w], undefined, change ? drawTime(WEAPONS[q.w], av, WEAPONS[q.lw]) : 0);
    h.eq = eq;
    h.w = q.w;
  };

  const je = nouveau(),
    potes = new Map(),
    M = { cam, sc },
    œil = { r: 1.05, x: 0.5, a: 0, dx: 0, f: 0, part: 0 },
    but = { a: 0 },
    souris = { x: 0, y: 0 };
  let s = 'jouer',
    zone = null, // place laissée libre par les panneaux : [gauche, droite], en part de l'écran
    neuf = true;
  const boite = document.createElement('div');
  boite.id = 'potes';
  document.querySelector('#menu').prepend(boite);

  addEventListener('pointermove', (e) => {
    souris.x = (e.clientX / innerWidth) * 2 - 1;
    souris.y = 1 - (e.clientY / innerHeight) * 2;
  });

  M.va = (k) => {
    s = k;
    if (k !== 'equip') but.a = 0;
  };
  M.place = (g, d) => (zone = [g, d]);
  M.tourne = (da) => (but.a += da);
  M.part = () => (œil.part = 1e-3); // il part en courant vers la caméra
  M.ouvre = () => {
    œil.part = 0;
    œil.r = 1.12;
    neuf = true;
  };

  const v = new THREE.Vector3();
  M.rend = (dt, comp) => {
    const W = innerWidth,
      Hh = innerHeight,
      doux = calme() ? 1e3 : 5;
    dt = Math.min(dt, 0.05);
    // qui est là
    habille(je, moi());
    const L = s === 'multi' ? amis().slice(0, 5) : [],
      ids = new Set(L.map((q) => q.id));
    for (const [id, h] of potes)
      if (!ids.has(id)) {
        jette(h);
        sc.remove(h.ombre);
        h.ombre.material.dispose();
        h.nom.remove();
        potes.delete(id);
      }
    boite.className = L.length > 2 ? 'serre' : '';
    L.forEach((q, i) => {
      let h = potes.get(q.id);
      const [px, pz] = PLACE[i],
        c = Math.sign(px);
      if (!h) {
        h = nouveau();
        h.nom = document.createElement('b');
        h.x = px + c * 1.75;
        boite.append(h.nom);
        potes.set(q.id, h);
      }
      habille(h, q);
      h.x = vers(h.x, px, doux, dt);
      h.z = pz;
      const t = L.length > 2 ? (q.rd ? '✓ ' : '') + q.n : q.n + (q.rd ? ' · prêt' : ''); // à plusieurs, les noms se serrent
      if (h.nom.textContent !== t) h.nom.textContent = t;
      h.nom.className = (q.rd ? 'pret ' : '') + (q.ok ? '' : 'off');
    });

    // caméra : elle tourne autour du personnage, qui reste au milieu de la place libre
    const [r0, dx, f] = VUE[s] || VUE.jouer,
      [g, d] = zone || [0.3, 0.7],
      large = ((d - g) * W * H) / Hh, // mètres visibles entre les panneaux
      besoin = L.length ? 2.39 + (L.length > 4 ? 0.82 : 0) : 0.95,
      recul = Math.max(r0, Math.min(2.4, besoin / Math.max(0.2, large)));
    const saut = neuf ? 1e3 : doux;
    neuf = false;
    if (œil.part) œil.part = Math.min(1, œil.part + dt / 0.55);
    œil.r = vers(œil.r, recul, calme() ? 1e3 : 5, dt);
    œil.x = vers(œil.x, (g + d) / 2, saut, dt);
    œil.a = vers(œil.a, but.a, calme() ? 1e3 : 7, dt);
    œil.dx = vers(œil.dx, dx, saut, dt);
    œil.f = vers(œil.f, f, saut, dt);
    const e = œil.part ** 2,
      R = D * œil.r * (1 - 0.5 * e),
      A = œil.a;
    cam.position.set(STUDIO - Math.sin(A) * R, 1.35, -Math.cos(A) * R);
    cam.lookAt(STUDIO, 0.975 + 0.25 * e, 0);
    cam.aspect = W / Hh;
    cam.setViewOffset(W, Hh, (0.5 - œil.x) * W, 0, W, Hh);
    cam.updateMatrixWorld();
    sun.position.set(0.55 * Math.cos(A) - 0.6 * Math.sin(A), 0.78, -0.55 * Math.sin(A) - 0.6 * Math.cos(A)).add(sol); // la lumière suit la vue
    const ra = W / Hh / (16 / 9),
      z = 0.93 - 0.3 * e;
    U.r.value.set(z * Math.min(1, ra), z * Math.min(1, 1 / ra));
    U.d.value.set(œil.dx, 0);
    U.f.value = œil.f;

    // il regarde le pointeur ; au départ il court vers la caméra
    v.set(souris.x, souris.y, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(R * 0.55).add(cam.position);
    const S = debout(je.p, { gaze: Math.abs(A) < 0.6 && !calme() ? { x: v.x, y: v.y, z: v.z } : null });
    if (je.m.lame) S.lame = { u: 9, n: 0, da: 0, m: je.m.lameN, insp: -1, vie: vieLame(je.m.lameN, 9, -1, 0) };
    if (œil.part) S.v = { x: 0, y: 0, z: -7.5 };
    poseMan(je.m, S, dt);
    je.ombre.position.set(STUDIO, 0.004, 0);
    for (const h of potes.values()) {
      h.p.x = STUDIO + h.x;
      h.p.z = h.z;
      poseMan(h.m, debout(h.p, h.m.lame ? { lame: { u: 9, n: 0, da: 0, m: h.m.lameN, insp: -1, vie: vieLame(h.m.lameN, 9, -1, 0) } } : null), dt);
      h.ombre.position.set(h.p.x, 0.004, h.z);
      v.set(h.p.x, h.z > 1 ? 2.45 : 2.08, h.z).project(cam);
      h.nom.style.maxWidth = ((L.length > 2 ? 0.8 : 1.6) * Hh) / (H * œil.r) + 'px'; // pas plus large que l'écart entre deux voisins
      h.nom.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2) * W}px,${((1 - v.y) / 2) * Hh}px)`;
    }
    if (!comp) return rd.render(sc, cam);
    // même chaîne d'images que le jeu (bords lissés, halo), le temps d'une image
    const p = comp.passes[0],
      a = [p.scene, p.camera],
      q = comp.grade;
    if (comp.style) comp.style.enabled = false;
    p.scene = sc;
    p.camera = cam;
    q.zoom.value = q.pop.value = q.bt.value = q.ca.value = q.hurt.value = 0;
    comp.render();
    [p.scene, p.camera] = a;
  };
  return M;
}
