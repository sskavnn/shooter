/* Ce que l'arme légendaire gagne sur les mains : une matière peinte au pixel (body.js) et de petites pièces en relief posées dessus.
   Les bras ne se voient plus à l'œil : tout tient entre le bout des doigts et la coupure du poignet.
   Quatre paliers : bout des doigts, doigts entiers, dos de la main, main entière. L'effet suit le thème du skin.
   Rien ici ne change une partie : les pièces restent contre la main et se replient dès qu'on vise.
   Repère de la main, en mètres : y le long des doigts, z du pouce vers l'auriculaire, x positif côté paume (main droite). */
import * as THREE from 'three';
import { STYLES, eclair, mets, tend } from './styles.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  sm = (t) => ((t = cl(t)), t * t * (3 - 2 * t)),
  h1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, // prettier-ignore
  PI2 = Math.PI * 2,
  // tour du poignet : un ovale au ras de la coupure, r = 1 sur la peau
  POIGNET = (v, a, r, y = 0) => v.set(Math.cos(a) * 0.031 * r, y - 0.032, Math.sin(a) * 0.036 * r - 0.007);

// distance gagnée depuis le bout des doigts, par palier ; le dernier va jusqu'à la coupure du poignet
export const PALIERS = [0.066, 0.116, 0.18, 0.202],
  ENTIERE = 0.27;
const MATIERE = { prisme: 1, dorure: 2, abysse: 3, contretemps: 4, ultime: 5, ...Object.fromEntries(Object.entries(STYLES).map(([n, s]) => [n, s.id])) };

// ---------- la matière ----------
/* Entrées : q, la place dans la main ; d, la distance au bout des doigts ; A, l'avancée ; cote ; nv, 1 de face et 0 au bord.
   e > 0 : couvert. K couleur, L lèvre au bord, mzR rugosité, mzM métal, mzE lumière, mzH relief en mètres, plN facettes. */
const PEAU = {
  // l'eau : une vague au bord, des gouttes en avant, la lumière qui danse dessous
  abysse: {
    e: `float vg=sin(q.z*70.+q.y*38.-uT*1.7)*.007+(bz(q*42.+vec3(0.,uT*.55,0.))-.5)*.03;e0=e=A-d+vg;
        vec3 pg=q*105.;float hg=hz(floor(pg)),bg=length(fract(pg)-.5);float eg=(.2+.2*hg-bg)*.02-step(e,-.028)*.1-step(hg,.72);if(eg>e){e=eg;lev=.2;}`,
    k: `vec3 qt=q*vec3(1.,.8,1.);float c1=abs(bz(qt*52.+vec3(uT*.35,-uT*.5,0.))-.5),c2=abs(bz(qt*88.+vec3(0.,uT*.6,uT*.3)+7.)-.5);
        float li=(1.-smoothstep(0.,.075,c1))*.8+(1.-smoothstep(0.,.06,c2))*.35,fo=bz(q*30.+vec3(0.,-uT*.3,0.));
        K=mix(vec3(.004,.02,.14),vec3(.0,.2,.42),fo);L=vec3(.75,1.,1.);mzR=.05;mzM=.1;
        mzE=vec3(.08,.72,.95)*li*.75+mix(vec3(.1,.8,1.),vec3(1.,.35,.85),smoothstep(.35,.7,fo))*pow(1.-nv,2.2)*.9;
        mzH=(bz(q*60.+vec3(0.,uT*.9,uT*.4))-.5)*.0035;`,
  },
  // le cristal : des facettes qui prennent la lumière chacune à son tour
  prisme: {
    e: `k=cz(q*62.+vec3(0.,0.,3.));e0=e=A-d+(k.x-.5)*.03;e=min(e,k.w*.02-.0004+step(.012,e));`,
    k: `float ca=k.x*.9+k.y*.35+uT*.04+nv*.6;K=vec3(.68,.66,.92)+vec3(.32,.3,.12)*cos(6.2832*(ca+vec3(.0,.38,.62)));K*=K*(.5+.6*k.z);
        float ar=1.-smoothstep(.02,.07,k.w);K=mix(K,vec3(1.),ar*.75);L=vec3(.9,.6,1.);mzR=.06;mzM=.3;
        plN=(k.xyz-.5)*.85;mzE=K*(.08+.75*pow(max(0.,sin(k.y*50.+uT*1.5)),14.))+vec3(.75,.5,1.)*ar*.3;`,
  },
  // l'orage : des nuages d'encre, des veines de foudre qui courent dessous
  orage: {
    e: `float vg=bz(q*38.+vec3(0.,uT*.35,0.))*.6+bz(q*95.+vec3(0.,uT*.7,3.))*.4;e0=e=A-d+(vg-.5)*.05;`,
    k: `float n1=bz(q*34.+vec3(0.,uT*.35,uT*.2)),n2=bz(q*85.+vec3(0.,uT*.7,0.)),nq=n1*.62+n2*.38;
        K=mix(vec3(.006,.005,.02),vec3(.06,.05,.16),smoothstep(.3,.66,nq));K=mix(K,vec3(.3,.27,.5),smoothstep(.58,.82,nq)*.75);
        float tq=uT*1.6+cote,fq=step(.4,hz(vec3(floor(tq),cote,2.)))*(exp(-fract(tq)*6.)+.6*step(.24,fract(tq))*exp(-(fract(tq)-.24)*10.));
        vec3 sq=q*vec3(46.,30.,46.)+floor(tq)*3.7;float vn=abs(bz(sq)-.5+(bz(q*150.)-.5)*.16),rq=(1.-smoothstep(.004,.03,vn))*smoothstep(.36,.55,bz(q*24.+floor(tq)*2.));
        L=vec3(.62,.5,1.);mzR=.6;mzM=0.;mzE=vec3(.42,.32,1.)*fq*smoothstep(.35,.8,nq)*.7+mix(vec3(.6,.45,1.),vec3(1.,.97,.8),rq)*rq*(.35+2.2*fq)+vec3(.3,.22,.8)*pow(1.-nv,3.)*.5;
        mzH=(nq-.5)*.006;`,
  },
};
// les autres thèmes gardent le dessin fait pour les bras, resserré : 2,3 fois plus fin
const SERRE = 2.3;
const parStyle = (f) => Object.entries(MATIERE).filter(([n]) => PEAU[n]).map(([n, i], j) => `${j ? 'else ' : ''}if(abs(uZ.y-${i}.)<.5){${f(PEAU[n])}}`).join(''); // prettier-ignore
const ids = Object.keys(PEAU).map((n) => `abs(uZ.y-${MATIERE[n]}.)<.5`).join('||');

export const TETE_V = 'uniform float uT;attribute float fh;varying vec4 vM;varying float vK;';
/* fh vient des doigts articulés (mains.js) : 1 + distance au bout, négatif à gauche. Sinon on est dans le corps : on repasse dans le repère de la main. */
export const SOMMET = (yh) => `
vK=fh==0.?(position.x<0.?-1.:1.):sign(fh);
{vec3 qh=fh==0.?vec3((.2-abs(position.x)),${yh.toFixed(4)}-position.y,position.z):vec3(position.x*vK,position.yz);
float dh=fh==0.?(pid>3.05&&pid<3.5?.105-max(0.,qh.y-.03)*1.1:.162-qh.y):abs(fh)-1.;vM=vec4(qh,dh);
bool sur=fh!=0.||(abs(position.x)>.13&&((pid>2.5&&pid<3.5)||(pid>18.9&&pid<19.1)));
if(uZ.x>.001&&sur)transformed+=normal*(.0026+.0009*sin(qh.y*90.+qh.z*70.-uT*(abs(uZ.y-3.)<.5?3.:0.)))*smoothstep(uZ.x+.006,uZ.x-.022,dh);}`; // la matière a une épaisseur

/* anciens : le code des autres thèmes, [bord, matière], écrit pour un bras de 56 cm */
export const PIXEL = (bordA, matA) => `
if(uZ.x>.001&&(id==3||id==19)&&vM.y>-.1&&(id==3?vM.y>(uO>6.5?-.1:-.045):vI<19.1&&abs(vB.x)>.13&&vB.y>.8&&vB.y<1.)||(uZ.x>.001&&vI<3.02&&vI>2.98&&abs(vK)>.5&&vM.w<.13)){
  vec3 q=vM.xyz;float d=vM.w,A=uZ.x,cote=vK,e=0.,e0=-1.,nv=abs(dot(normalize(vNormal),normalize(vViewPosition)));vec4 k=vec4(0.);vec3 K=vec3(0.),L=vec3(0.);
  // finesse d'un pixel, mesurée sur la main et non sur le motif : aucune ligne parasite là où le motif se casse
  float px=length(fwidth(q))*.6+1e-6,force=.6+.4*smoothstep(.05,.2,A),lev=.7;
  if(${ids}){${parStyle((s) => s.e)}
    mz=smoothstep(-px,px,e);float bord=smoothstep(.0055,0.,e)*mz,omb=smoothstep(-.006,0.,e0)*(1.-mz);C*=1.-.45*omb;
    ${parStyle((s) => s.k)}
    C=mix(C,K,mz);mzE=(mzE*mz+L*bord*lev)*force*(1.-.55*uZ.z);mzM*=mz;mzH=(mzH+.0012*smoothstep(0.,.005,e))*mz;plN*=mz;
  }else{
    vec3 vB=vec3(q.x*${SERRE},.75+d*${SERRE},q.z*${SERRE}),uL=uZ,uZ=vec3(uL.x*${SERRE},uL.yz);float x=1.,y=vB.y,an=atan(q.x,q.z),n=bz(vB*vec3(26.,20.,26.));d=d*${SERRE};vec2 ro=vec2(cos(an),sin(an));
    ${bordA}
    float w=px*${SERRE};mz=smoothstep(-w,w,e);float bord=smoothstep(.013,0.,e)*mz,omb=smoothstep(-.014,0.,e0)*(1.-mz);C*=1.-.45*omb;
    ${matA}
    C=mix(C,K,mz);mzE=(mzE*mz+L*bord*.7)*force*(1.-.55*uL.z);mzM*=mz;
  }
  cloth*=1.-mz;
}`;
// relief : la pente de mzH, prise à l'écran, bornée pour ne jamais faire d'étincelles
export const RELIEF = `if(mz>.001){normal=normalize(normal+plN);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt_=dot(sx,r1);
vec3 gr=sign(dt_)*(dFdx(mzH)*r1+dFdy(mzH)*r2)/max(abs(dt_),1e-12);gr*=min(1.,.9/max(length(gr),1e-4));normal=normalize(normal-gr);}`;

/* Fait gagner ou reculer la matière sur les mains. stade : -1 rien, puis 0 à 3. L'arme rangée, elle reflue. */
export function contamine(A, style, stade, dt, vise = 0) {
  const U = A.userData.U,
    z = U.uZ.value,
    on = style && stade >= 0 && !(U.uO.value === { contretemps: 4, papier: 6 }[style]), // la tenue de la collection est déjà faite de cette matière
    m = MATIERE[style] || 0;
  z.z = vise;
  if (!on && z.x <= 0) return;
  if (on && z.y !== m) {
    // autre matière : l'ancienne se retire d'abord
    if (z.x > 0.02 && z.y) return void (z.x = Math.max(0, z.x - dt * 0.7));
    z.y = m;
  }
  const but = !on ? 0 : stade > 2 ? (U.uO.value > 6 ? ENTIERE : PALIERS[3]) : PALIERS[stade];
  z.x += Math.max(-dt * 0.4, Math.min(dt * 0.18, but - z.x));
}

// ---------- les pièces en relief ----------
const memo = (f) => { let v; return () => (v ||= f()); }; // prettier-ignore
const goutte = memo(() => new THREE.SphereGeometry(1, 12, 9)),
  barre = memo(() => new THREE.BoxGeometry(1, 1, 1));
// un prisme à six pans et sa pointe, d'un seul tenant, axe y
const aiguille = memo(() => {
  const P = [], f = (...T) => T.forEach((t) => P.push(...t)), c = (i, r, y) => [Math.cos((i / 6) * PI2) * r, y, Math.sin((i / 6) * PI2) * r]; // prettier-ignore
  for (let i = 0; i < 6; i++) {
    const a = c(i, 0.2, 0), b = c(i + 1, 0.2, 0), a2 = c(i, 0.25, 0.66), b2 = c(i + 1, 0.25, 0.66), h = [0.03, 1, 0.02]; // prettier-ignore
    f(a, a2, b, b, a2, b2, a2, h, b2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
});
const N = 40,
  RELIEFS = {
    abysse: {
      forme: goutte,
      mat: memo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.05, metalness: 0.45, emissive: '#0a6fa8', emissiveIntensity: 0.22 })),
      teinte: (i) => (i < 12 ? (i % 3 ? '#2fb4ea' : '#8df0ff') : '#35c0f0'),
      vit(I, D, { t, k, bas, bouts, sd, calme }) {
        let n = 0;
        // des gouttes gonflent au bout des doigts, s'étirent, tombent
        for (let i = 0; i < 8; i++) {
          const f = i % 5, u = (t * (0.42 + 0.16 * h1(i)) + h1(i * 7)) % 1, g = sm(u / 0.55), c = cl((u - 0.55) / 0.45), // prettier-ignore
            s = 0.0062 * (0.7 + 0.6 * h1(i * 3)) * k[i < 5 ? 0 : 1] * g * (1 - c * c) * calme;
          _a.copy(bouts[f]).addScaledVector(bas, 0.012 + 0.006 * g + 0.17 * c * c);
          mets2(I, n++, _a, s * (1 - 0.25 * Math.sin(Math.PI * g)), s * (1 + 0.8 * Math.sin(Math.PI * cl(u / 0.75))), bas);
        }
        // des bulles montent du dos de la main
        for (let i = 0; i < 4; i++) {
          const u = (t * (0.3 + 0.2 * h1(i + 40)) + h1(i + 50)) % 1, s = 0.0042 * (0.5 + h1(i + 60)) * k[2] * Math.sin(Math.PI * u) * calme; // prettier-ignore
          _a.set(-sd * 0.036, -0.01 + 0.05 * h1(i + 70), (h1(i + 80) - 0.5) * 0.06).addScaledVector(bas, -0.055 * u);
          _a.z += 0.004 * Math.sin(t * 5 + i);
          mets(I, n++, _a, s);
        }
        // et un courant tourne autour du poignet
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * PI2 + t * 0.8, w = 0.5 + 0.5 * Math.sin(a * 3 - t * 4.2), r = 1.32 + 0.07 * Math.sin(a * 2 + t * 2); // prettier-ignore
          POIGNET(_a, a, r, 0.007 * Math.sin(a * 2 - t * 2.4));
          const s = (0.003 + 0.0042 * w * w) * k[3] * (0.55 + 0.45 * calme);
          mets(I, n++, _a, [s, s, 0.0095 * k[3]], 0, -a);
        }
      },
    },
    prisme: {
      forme: aiguille,
      mat: memo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.3, roughness: 0.05, flatShading: true, emissive: '#5a6bff', emissiveIntensity: 0.3 })),
      teinte: (i) => ['#ff8ae0', '#7fe0ff', '#b096ff', '#ffffff'][i % 4],
      vit(I, D, { t, k, jointures, sd, calme }) {
        let n = 0;
        const pose = (p, x, y, z, l, kk, i) => {
          _b.set(x, y, z).normalize();
          const c = sm(cl(kk * 1.6 - h1(i) * 0.6)) * (1 + 0.04 * Math.sin(t * 2 + i)) * (0.6 + 0.4 * calme);
          mets2(I, n++, p, l * 0.62 * c, l * c, _b);
        };
        // une pointe sur chaque phalange, une grappe sur le dos, une couronne au poignet
        for (let f = 1; f < 5; f++) for (let j = 0; j < 2; j++) pose(_a.copy(jointures[f][j]).setX(jointures[f][j].x - sd * 0.006), -sd, 0.1 - 0.5 * j, (h1(f * 3 + j) - 0.5) * 0.7, j ? 0.021 : 0.027, k[j ? 1 : 2], f * 5 + j); // prettier-ignore
        for (let i = 0; i < 12; i++) {
          const y = 0.004 + 0.052 * h1(i + 11), z = (h1(i + 21) - 0.5) * 0.056; // prettier-ignore
          pose(_a.set(-sd * (0.02 - 4 * z * z), y, z), -sd, -0.55 + 0.5 * h1(i + 31), z * 16, 0.032 + 0.026 * h1(i + 41) ** 2, k[2], i + 50);
        }
        for (let i = 0; i < 16; i++) {
          const a = ((i + 0.6 * h1(i + 5)) / 16) * PI2, c = Math.cos(a), z = Math.sin(a); // prettier-ignore
          pose(POIGNET(_a, a, 0.72, 0.008 - 0.012 * (i % 2)), c, -0.75 - 0.5 * h1(i + 15), z, 0.03 + 0.022 * h1(i + 25), k[3], i + 70);
        }
      },
    },
    orage: {
      forme: barre,
      mat: memo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })),
      teinte: (i) => (i % 5 === 4 ? '#fff3a0' : i % 2 ? '#ffffff' : '#b9a8ff'),
      vit(I, D, { t, k, jointures, sd, calme }) {
        // huit arcs de cinq morceaux : entre les doigts, vers le dos de la main, autour du poignet ; chacun s'allume à son tour
        const tic = Math.floor(t * 13);
        for (let a = 0; a < 8; a++) {
          const cyc = t * (0.9 + 0.35 * h1(a)) + h1(a + 3) * 5, u = cyc % 1, g = Math.floor(cyc), p = a < 3 ? k[1] : a < 5 ? k[2] : k[3], // prettier-ignore
            on = p > 0.05 && u < 0.6 && h1(g * 3 + a) > 0.15,
            w = 0.0023 * p * (1 - u) * (0.5 + 0.5 * calme);
          if (!on) { for (let j = 0; j < 5; j++) I.setMatrixAt(a * 5 + j, NUL); continue; } // prettier-ignore
          let A, B;
          if (a < 3) (A = jointures[a + 1][1]), (B = jointures[a + 2][1]);
          else if (a < 5) (A = jointures[1 + ((g + a) % 4)][0]), (B = _b.set(-sd * 0.034, -0.02, (h1(g + a) - 0.5) * 0.05));
          else {
            const c = h1(g * 5 + a) * PI2, l = 1.1 + 0.8 * h1(g + a * 7); // prettier-ignore
            let P = POIGNET(V(), c, 1.25);
            for (let j = 0; j < 5; j++) {
              const b = c + (l * (j + 1)) / 5, r = 1.22 + (j % 2 ? 0.3 : 0) * h1(tic + j * 3 + a), q = POIGNET(V(), b, r, 0.022 * (h1(tic * 3 + j + a) - 0.5)); // prettier-ignore
              tend(I, a * 5 + j, P, q, w);
              P = q;
            }
            continue;
          }
          const h = 0.017;
          eclair(I, a * 5, 5, V(A.x - sd * h, A.y, A.z), V(B.x - sd * (a < 3 ? h : 0), B.y, B.z), 0.03, w, tic * 7 + a * 31);
        }
      },
    },
  };
const _a = V(),
  _b = V(),
  _q = new THREE.Quaternion(),
  _m = new THREE.Matrix4(),
  _s = V(),
  UP = V(0, 1, 0),
  NUL = new THREE.Matrix4().makeScale(0, 0, 0);
// pièce allongée selon une direction : largeur w, longueur l
const mets2 = (I, i, p, w, l, dir) => I.setMatrixAt(i, _m.compose(p, _q.setFromUnitVectors(UP, dir), _s.set(Math.max(1e-6, w), Math.max(1e-6, l), Math.max(1e-6, w))));

/* mains : les deux mains de mains.js. Les pièces suivent leurs os ; elles poussent palier par palier et se retirent avec la matière. */
export function reliefs(mains, A, vise, t, dt) {
  const z = A.userData.U.uZ.value,
    st = Object.keys(MATIERE).find((n) => MATIERE[n] === z.y),
    R = z.x > 0.001 && RELIEFS[st];
  mains.forEach((M, c) => {
    let D = M.rel;
    if (D && D.st !== st) {
      D.I.removeFromParent();
      D.I.dispose();
      D = M.rel = null;
    }
    if (!R) return void (D && (D.I.visible = false));
    if (!D) {
      const I = new THREE.InstancedMesh(R.forme(), R.mat(), N);
      for (let i = 0; i < N; i++) (I.setMatrixAt(i, NUL), I.setColorAt(i, new THREE.Color(R.teinte(i))));
      I.frustumCulled = false;
      I.userData.keep = true;
      M.me.parent.add(I);
      D = M.rel = { st, I, k: [0, 0, 0, 0], bouts: Array.from({ length: 5 }, () => V()), jointures: Array.from({ length: 5 }, () => [V(), V()]) };
    }
    D.I.visible = M.me.visible;
    if (!D.I.visible) return;
    PALIERS.forEach((p, i) => { const but = z.x > p - 0.012 ? 1 : 0; D.k[i] += (but - D.k[i]) * (1 - Math.exp(-(but ? 5 : 9) * dt)); }); // prettier-ignore
    const os = M.me.skeleton.bones;
    for (let d = 0; d < 5; d++) {
      _m.identity();
      for (let j = 0; j < 3; j++) {
        const b = os[d * 3 + j];
        b.updateMatrix();
        _m.multiply(b.matrix);
        if (j < 2) D.jointures[d][j].setFromMatrixPosition(_m);
      }
      D.bouts[d].set(0, 0.022, 0).applyMatrix4(_m);
    }
    const bas = V(0, -1, 0).applyQuaternion(_q.copy(M.me.parent.quaternion).invert());
    R.vit(D.I, D, { t: t + c * 1.7, k: D.k, bas, bouts: D.bouts, jointures: D.jointures, sd: c ? -1 : 1, calme: 1 - vise });
    D.I.instanceMatrix.needsUpdate = true;
  });
}
