/* Direction artistique : le même jeu, une autre ambiance. 0 l'actuelle (Aero), 1 Néon, 2 Encre, 3 Fin du jour.
   Le décor garde ses objets : tout passe par la lumière, le ciel, la matière des blocs et une étape d'image en plus.
   Le travail est donc pour la carte graphique, pas pour le processeur, qui est ce qui limite le jeu. */
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const C = (h) => new THREE.Color(h),
  V = (x, y, z) => new THREE.Vector3(x, y, z);
export const DAS = [
  { id: 'aero', n: 'Aero', d: 'L’image actuelle' },
  { id: 'neon', n: 'Néon', d: 'Nuit, arêtes allumées, sol mouillé' },
  { id: 'encre', n: 'Encre', d: 'Bande dessinée, traits et trames' },
  { id: 'soir', n: 'Fin du jour', d: 'Soleil bas, rayons, ombres longues' },
];
export const LUM = [
  { sun: '#fff6e2', i: 2.6, dir: V(-0.5, 0.78, 0.46), ciel: '#f4fbff', sol: '#d6f2dc', h: 1.35, env: 0.7, fog: '#bfe6fa', near: 110, far: 380, bloom: [0.3, 0.5, 1.5] },
  { sun: '#8fa2ff', i: 1.05, dir: V(-0.5, 0.78, 0.46), ciel: '#6f6bff', sol: '#ff4fb4', h: 0.62, env: 0.55, fog: '#1a0f3d', near: 25, far: 230, bloom: [0.5, 0.62, 1.05] },
  { sun: '#fff3d8', i: 3.1, dir: V(-0.62, 0.62, 0.48), ciel: '#ffffff', sol: '#ffe2c0', h: 1.5, env: 0.25, fog: '#ffe9c4', near: 90, far: 320, bloom: [0.12, 0.4, 1.9] },
  { sun: '#ff9a4a', i: 6.2, dir: V(-0.62, 0.36, -0.7), ciel: '#7f98ff', sol: '#ff9d6a', h: 0.72, env: 0.42, fog: '#f0966a', near: 40, far: 260, bloom: [0.28, 0.6, 1.4] },
];
for (const l of LUM) l.dir.normalize();
/* uTn : le temps ; uRal : le ralenti, de 0 à 1 ; da : la direction ; uS : vers le soleil, partagé par le ciel et les rayons */
export const U = { da: { value: 0 }, uTn: { value: 0 }, uRal: { value: 0 }, uS: { value: LUM[0].dir.clone() } };
export const DA = { n: 0 };

// ---------- ciel ----------
export const CIEL_DA = `uniform float da;uniform vec3 uS;
vec3 cielDA(vec3 c,vec3 e){
  float h=max(e.y,0.),z=max(dot(e,uS),0.);vec2 p=e.xz/(h+.16)*1.15;float n=fb(p*1.5+3.);
  if(da<1.5){
    vec3 q=mix(vec3(.62,.09,.5),vec3(.13,.045,.34),smoothstep(0.,.2,h));q=mix(q,vec3(.012,.012,.055),smoothstep(.14,.7,h));
    q=mix(q,vec3(.3,.09,.42),smoothstep(.45,.75,n)*smoothstep(.02,.15,h)*smoothstep(.9,.2,h)*.6);
    vec3 g=e*70.,i=floor(g);float v=fract(sin(dot(i,vec3(12.98,78.23,37.72)))*43758.5453);
    q+=vec3(.8,.9,1.)*step(.972,v)*smoothstep(.3,0.,length(fract(g)-.5))*smoothstep(.1,.4,h)*1.3;
    q+=vec3(.35,.45,1.)*pow(z,40.)*.35;float m=smoothstep(.9935,.9942,z);q=mix(q,vec3(1.15,1.2,1.5)*(.72+.4*fb(e.xy*34.)),m);
    return q;
  }
  if(da<2.5){
    vec3 q=mix(vec3(1.,.86,.55),vec3(.1,.62,.82),smoothstep(.1,.11,h+.02*sin(e.x*9.+e.z*7.)));q=mix(q,vec3(.03,.36,.66),smoothstep(.42,.43,h+.03*sin(e.x*6.+e.z*5.)));
    float m=smoothstep(.54,.548,n)*smoothstep(.04,.1,h);q=mix(q,mix(vec3(1.,.97,.88),vec3(.98,.72,.42),smoothstep(.62,.628,n)),m);
    q=mix(q,vec3(1.,.3,.14),smoothstep(.972,.9725,z));q=mix(q,vec3(1.,.8,.2),smoothstep(.98,.9805,z));return q;
  }
  vec3 q=mix(vec3(1.25,.55,.22),vec3(.86,.36,.36),smoothstep(0.,.14,h));q=mix(q,vec3(.3,.25,.52),smoothstep(.1,.38,h));q=mix(q,vec3(.06,.1,.32),smoothstep(.34,.95,h));
  float m=smoothstep(.46,.74,n)*smoothstep(.01,.1,h),l=smoothstep(.4,.8,fb(p*1.5+3.+uS.xz*.22));
  q=mix(q,mix(vec3(1.5,.62,.32),vec3(.34,.2,.4),l),m*.85);
  q+=vec3(1.3,.55,.18)*pow(z,9.)*.5+vec3(1.6,.9,.4)*pow(z,90.)+vec3(3.,2.2,1.3)*smoothstep(.9982,.9992,z);return q;
}
`;

// ---------- matière des blocs ----------
export const GEL_DA = {
  avec: 'uniform float da,uTn;',
  // remplace la laque : arêtes allumées, aplats, ou béton chaud
  corps: `
    vec3 k0=diffuseColor.rgb;float mx=max(k0.r,max(k0.g,k0.b)),mn=min(k0.r,min(k0.g,k0.b)),sa=(mx-mn)/(mx+.001);
    if(da<1.5){
      vec3 vif=pow((k0-mn*.92)/(mx-mn*.92+.001),vec3(1.6)),nu=mix(vec3(.05,.75,1.),vec3(1.,.12,.62),step(.5,fract(vF.z*.37+H*.21)));
      vif=mix(nu,vif,smoothstep(.22,.4,sa));
      float dh=vF.w>0.?H-vF.y:d,lg=1.-smoothstep(.03,.03+w*1.5,dh),ha=exp(-dh*5.);
      float fin=1.-smoothstep(.018,.018+w*1.5,d);
      diffuseColor.rgb=mix(k0,vec3(dot(k0,vec3(.3,.59,.11))),.35)*vec3(.2,.2,.32);
      float g=big>.5?.55:1.;
      // sur les grands murs, une rampe basse où passent des impulsions
      float ra=vF.w>2.4?1.-smoothstep(.022,.022+w*1.5,abs(vF.y-.42)):0.,im=exp(-fract(vF.x*.07-uTn*.16)*7.),rh=vF.w>2.4?exp(-abs(vF.y-.42)*4.5):0.;
      totalEmissiveRadiance+=vif*((lg*2.1+ha*.16+fin*.22)*g+ra*(.5+2.2*im)+rh*(.035+.2*im));
    }else if(da<2.5){
      k0=vColor.rgb;diffuseColor.rgb=max(mix(vec3(dot(k0,vec3(.3,.59,.11))),k0,1.35),0.)*vec3(1.,.97,.9); // sans les carreaux : des aplats
    }else{
      diffuseColor.rgb=mix(k0,vec3(dot(k0,vec3(.3,.59,.11))),mix(.1,.55,smoothstep(0.,.3,k0.b-k0.r)))*vec3(.98,.86,.78);
      diffuseColor.rgb*=mix(.82,1.,smoothstep(0.,.5,d));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.93,.84),rim*.35*(1.-big));
    }`,
};
// immeubles du fond : fenêtres allumées la nuit et au couchant
export function fenetresNuit(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.da = U.da;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float da;').replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      if(da>.5&&(da<1.5||da>2.5)){vec2 q=vMapUv*4.;vec2 i=floor(q);float v=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),f=smoothstep(.35,.12,sampledDiffuseColor.r);
        vec3 l=da<1.5?mix(vec3(.1,.7,1.),vec3(1.,.2,.7),step(.6,fract(v*7.))):vec3(1.,.55,.2);
        totalEmissiveRadiance+=l*f*step(da<1.5?.45:.72,v)*(da<1.5?.9:1.3);diffuseColor.rgb*=da<1.5?.22:.75;}`,
    );
  };
  m.customProgramCacheKey = () => 'ville-da';
  return m;
}
// ennemis lisibles de nuit : un liseré de leur couleur
export const CORPS_DA = 'if(da>1.5&&da<2.5&&uRal>.01&&uAmi<.5){float q=uRal;diffuseColor.rgb*=1.-q;totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(1.5,.05,.06),q);}' + 'if(da>.5&&da<1.5)totalEmissiveRadiance+=(uK*1.3+diffuseColor.rgb*.5)*pow(max(f,0.),2.)*.9+diffuseColor.rgb*.1;';

// ---------- étape d'image ----------
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  BASE = `varying vec2 u;uniform sampler2D tC,tD;uniform mat4 uIP,uCW;uniform vec2 px;uniform float da,uT;uniform vec3 uS,uO;
float prof(vec2 q){return texture2D(tD,q).r;}
vec3 vue(vec2 q,float z){vec4 p=uIP*vec4(vec3(q,z)*2.-1.,1.);return p.xyz/p.w;}
float ha(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
`;
/* Demi-définition : reflets du sol mouillé (Néon) ou rayons du soleil à travers les ombres (Fin du jour). */
const FS_AUX = `${BASE}uniform sampler2DShadow tS;uniform mat4 uP,uSM;uniform float uSh,uN;
vec3 normale(vec2 q,vec3 p){
  vec3 a=vue(q+vec2(px.x,0.),prof(q+vec2(px.x,0.)))-p,b=p-vue(q-vec2(px.x,0.),prof(q-vec2(px.x,0.))),c=vue(q+vec2(0.,px.y),prof(q+vec2(0.,px.y)))-p,d=p-vue(q-vec2(0.,px.y),prof(q-vec2(0.,px.y)));
  return normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));}
void main(){
  float z=prof(u);vec3 p=vue(u,z);float D=length(p);gl_FragColor=vec4(0.);
  float j=ha(gl_FragCoord.xy);
  if(da<1.5){
    if(z>=1.||D>60.||D<1.1)return;
    vec3 n=normale(u,p),w=mat3(uCW)*n;if(w.y<.9)return;
    vec3 W=(uCW*vec4(p,1.)).xyz;
    float fl=smoothstep(.38,.62,ns(W.xz*.55)+.25*ns(W.xz*2.3)-.1);
    vec2 r=vec2(ns(W.xz*7.+uT*.6),ns(W.zx*7.-uT*.5))-.5;
    n=normalize(n+mat3(transpose(mat3(uCW)))*vec3(r.x,0.,r.y)*mix(.045,.014,fl));
    vec3 v=normalize(p),R=reflect(v,n);float F=.12+.88*pow(1.-max(dot(-v,n),0.),4.);
    vec3 c=vec3(0.);float ok=0.,t=.12+.25*j,pas=.22;
    for(float i=0.;i<uN;i++){
      vec3 q=p+R*t;if(q.z>-.1)break;vec4 s=uP*vec4(q,1.);vec2 m=s.xy/s.w*.5+.5;if(m.x<0.||m.x>1.||m.y<0.||m.y>1.)break;
      float g=vue(m,prof(m)).z,e=g-q.z;
      if(e>0.&&e<pas*1.6+.25){vec2 b=abs(m-.5)*2.;c=min(texture2D(tC,m).rgb,vec3(4.));ok=(1.-smoothstep(.8,1.,max(b.x,b.y)))*step(1.,-g);break;}
      t+=pas;pas*=1.27;
    }
    c=mix(vec3(.05,.02,.12),c,ok);
    gl_FragColor=vec4(c,F*mix(.35,.95,fl)*(1.-smoothstep(35.,60.,D)));
  }else{
    if(uSh<.5)return;
    vec3 d=mat3(uCW)*normalize(p);float L=min(z>=1.?60.:D,42.),s=0.,k=L/uN;
    for(float i=0.;i<uN;i++){vec3 q=uO+d*k*(i+j);vec4 c=uSM*vec4(q,1.);vec3 m=c.xyz/c.w;
      float in_=step(0.,m.x)*step(m.x,1.)*step(0.,m.y)*step(m.y,1.);
      s+=(in_>.5?texture(tS,vec3(m.xy,m.z-.0006)):1.)*exp(-max(q.y,0.)*.09);}
    float co=max(dot(d,uS),0.);
    gl_FragColor=vec4(vec3(1.,.52,.22)*s*k*(z>=1.?.4:1.)*(.0045+.022*pow(co,4.)+.018*pow(co,30.)),1.);
  }
}`,
  // le soleil est-il caché ? Compté une fois par image, au coin de l'écran, pas à chaque pixel
  VS_S = `varying vec2 u;varying float vS;uniform sampler2D tD;uniform vec4 uL;uniform vec2 px;
void main(){u=uv;vS=0.;if(uL.z>.001){for(int i=0;i<16;i++){float a=float(i)*2.4,r=sqrt(float(i)+.5)*.0055;vec2 q=uL.xy+vec2(cos(a)*px.x/px.y,sin(a))*r;
vS+=q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.?step(1.,textureLod(tD,q,0.).r)/16.:0.;}}gl_Position=vec4(position.xy,0.,1.);}`,
  FS = `${BASE}varying float vS;uniform sampler2D tA;uniform vec2 pa;uniform vec4 uI;uniform vec4 uL;uniform float uB,uH;
float lin(vec2 q){return -vue(q,prof(q)).z;}
vec4 aux(vec2 q,float z){vec4 s=vec4(0.);float w=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 m=q+vec2(float(x),float(y))*pa;float k=1./(.02+abs(lin(m)-z)/z);s+=texture2D(tA,m)*k;w+=k;}return s/w;}
vec3 teinte(vec3 c,float s){float l=dot(c,vec3(.3,.59,.11));return max(mix(vec3(l),c,s),0.);}
void main(){
  float z=prof(u);vec3 p=vue(u,z);float D=length(p),Z=-p.z;bool ciel=z>=1.;
  vec2 q=u,asp=vec2(px.y/px.x,1.);
  // onde d'une élimination : uI = place à l'écran, taille, avancée (0 à 1)
  vec2 v=(u-uI.xy)*asp;float r=length(v),on=0.;
  if(uI.w<1.&&da<1.5){float a=uI.w,R=uI.z*(.15+1.5*sqrt(a));on=smoothstep(.13*uI.z,0.,abs(r-R))*(1.-a);q-=v/(r+.001)/asp*on*.035;}
  vec3 c=texture2D(tC,q).rgb;
  if(da<1.5){
    if(on>.01){c.r=texture2D(tC,q+v/asp*.03*on).r;c.b=texture2D(tC,q-v/asp*.03*on).b;c+=mix(vec3(1.,.1,.6),vec3(.1,.8,1.),uI.w)*on*.55;}
    if(!ciel&&D>1.1){vec4 a=aux(u,Z);c=c*(1.-a.a*.45)+a.rgb*a.a*1.15;}
    float y=(uCW*vec4(p,1.)).y,b=ciel?0.:(1.-exp(-max(D-6.,0.)*.011))*exp(-max(y,0.)*.12);
    c=mix(c,vec3(.17,.045,.27),b*.55);
    // ralenti : le décor s'éteint, seules les lumières restent
    if(uB>.01){float l=dot(c,vec3(.3,.59,.11));c*=mix(1.,.35+.95*smoothstep(.12,.7,l),uB);c=mix(c,c*vec3(.7,.95,1.35),uB*.6);}
    c=teinte(c,1.12);
  }else if(da<2.5){
    float e=max(1.,uH/900.),T=1.25*e;vec2 o=px*T;
    // trait : là où la profondeur casse, ou plie
    float a=lin(u+vec2(o.x,0.)),b=lin(u-vec2(o.x,0.)),g=lin(u+vec2(0.,o.y)),h=lin(u-vec2(0.,o.y));
    float a2=lin(u+o),b2=lin(u-o),g2=lin(u+vec2(o.x,-o.y)),h2_=lin(u-vec2(o.x,-o.y));
    float i0=1./Z,k=max(max(abs(1./a+1./b-2.*i0),abs(1./g+1./h-2.*i0)),max(abs(1./a2+1./b2-2.*i0),abs(1./g2+1./h2_-2.*i0)))*Z;
    float seuil=Z<1.4?.03:.0045;
    float tr=ciel?step(1e-6,max(max(1./a,1./b),max(1./g,1./h))-1./600.):smoothstep(seuil,seuil*2.6,k);
    if(ciel)tr=min(a,min(b,min(g,h)))<300.?1.:0.;
    tr*=1.-smoothstep(60.,170.,min(Z,min(min(a,b),min(g,h))))*.75;
    float l=dot(c,vec3(.3,.59,.11));vec3 t=c/(l+.001);
    float cr=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
    // aplats : trois tons francs, une trame de points entre l'ombre et la lumière
    float pr=1.35*l;
    vec2 d=mat2(.7071,.7071,-.7071,.7071)*gl_FragCoord.xy/(4.6*e);vec2 f=fract(d)-.5;float pt=length(f);
    float s1=smoothstep(.44,.47,pr),s2=smoothstep(1.02,1.06,pr);
    float niv=ciel?l:mix(mix(.3,.62,s1),.92,s2);
    if(!ciel){float ta=(1.-smoothstep(.34,.62,pr))*.52*smoothstep(.0,.2,pr);niv=mix(niv,niv*.62,(1.-smoothstep(ta-.06,ta+.06,pt))*step(1.4,Z));}
    vec3 B=min(t,vec3(3.))*niv;B*=smoothstep(.0,.09,l)*.88+.12;B=mix(B,B*vec3(.72,.7,1.12),(1.-s1)*(ciel?0.:1.));B=teinte(B,ciel?1.:1.22);
    c=B;
    // ralenti : tout devient noir et papier, seul le rouge reste
    float ro=smoothstep(.6,.7,(B.r-max(B.g,B.b))/(B.r+.001))*step(.15,B.r);vec3 nb=mix(vec3(.05,.045,.07),vec3(1.,.95,.84),smoothstep(.3,.33,niv*(.7+.4*l)+.12*step(pt,.3)));
    c=mix(c,mix(nb,vec3(.95,.06,.08),ro),uB);
    c=mix(c,vec3(.018,.014,.045),tr);
    // lignes de vitesse au bord, pendant le ralenti ou une élimination
    vec2 m=(u-.5)*asp;float an=atan(m.y,m.x),se=floor(uT*14.),li=smoothstep(.62,.95,ns(vec2(an*26.,se*7.3)))*smoothstep(.42,.95,length(m)+.12*ns(vec2(an*40.,se)));
    c=mix(c,vec3(.018,.014,.045),li*uB*.9);
    // éclat dessiné sur une élimination
    if(uI.w<1.){float A=atan(v.y,v.x),po=abs(fract(A*7./6.2832+h2(vec2(uI.z,3.)))-.5)*2.,R=uI.z*.72*smoothstep(0.,.16,uI.w)*(.5+.55*pow(po,1.6)),tr0=uI.z*smoothstep(.12,1.,uI.w)*.85;
      float de=1.-smoothstep(R,R+.003,r),tu=smoothstep(tr0,tr0+.003,r),co=1.-smoothstep(R*.62,R*.62+.003,r),bo=smoothstep(R-.012*e,R-.012*e+.002,r);
      c=mix(c,mix(mix(vec3(1.,.72,.06),vec3(1.,.97,.86),co),vec3(.018,.014,.045),bo),de*tu*.92);}
  }else{
    vec3 a=aux(u,Z).rgb;a=a/(1.+dot(a,vec3(.5)));c+=a*(1.+uB*.6);
    float l=dot(c,vec3(.3,.59,.11));c*=mix(.72,1.,smoothstep(0.,.35,l));c=mix(c*vec3(.84,.94,1.25),c*vec3(1.1,1.,.86),smoothstep(.08,.75,l));c=teinte(c,1.12);
    // éblouissement : halo large, trait horizontal et reflets d'objectif quand le soleil est visible
    if(uL.z*vS>.001){vec2 s=(u-uL.xy)*asp;float f=uL.z*vS;
      c+=vec3(1.,.5,.2)*f*(.1*exp(-dot(s,s)*9.)+.42*exp(-abs(s.y)*95.)*exp(-abs(s.x)*2.4));
      vec2 o=u-.5,w=.5-uL.xy;for(int i=0;i<4;i++){float k=.45+float(i)*.5;vec2 g=(o-w*k)*asp;float R=.03+.028*float(i);c+=mix(vec3(1.,.45,.15),vec3(.35,.5,1.),float(i)/3.)*smoothstep(R,R-.012,length(g))*(.35+.65*smoothstep(R*.5,R,length(g)))*.07*f;}}
    if(uI.w<1.){float a=1.-uI.w;c+=vec3(1.4,.72,.3)*a*a*(.9*exp(-r*r/(uI.z*uI.z*.09))+.7*exp(-abs(v.y)/(uI.z*.03))*exp(-abs(v.x)/(uI.z*1.2)));}
  }
  gl_FragColor=vec4(c,1.);
}`;

const impact = { p: V(0, 0, 0), t: 9, k: 1 };
export const DUREE = 0.5;
// une élimination, à cet endroit : chaque direction a son effet
export function eclat(p, tete) {
  impact.p.set(p.x, p.y, p.z);
  impact.t = 0;
  impact.k = tete ? 1.35 : 1;
}
export class StylePass extends Pass {
  constructor(comp, scene, cam, w, h, beau) {
    super();
    Object.assign(this, { comp, cam, sun: null, bt: 0, needsSwap: false });
    const x = Math.max(1, w >> 1),
      y = Math.max(1, h >> 1);
    this.aux = new THREE.WebGLRenderTarget(x, y, { type: THREE.HalfFloatType, depthBuffer: false });
    const u = { tC: { value: null }, tD: { value: null }, uIP: { value: null }, uCW: { value: null }, uO: { value: V(0, 0, 0) }, px: { value: new THREE.Vector2(1 / w, 1 / h) }, da: U.da, uS: U.uS, uT: { value: 0 } };
    this.a = new THREE.ShaderMaterial({ uniforms: { ...u, tS: { value: null }, uP: { value: null }, uSM: { value: new THREE.Matrix4() }, uSh: { value: 0 }, uN: { value: beau ? 20 : 12 } }, vertexShader: VS, fragmentShader: FS_AUX, depthTest: false, depthWrite: false });
    this.s = new THREE.ShaderMaterial({ uniforms: { ...u, tA: { value: this.aux.texture }, pa: { value: new THREE.Vector2(1 / x, 1 / y) }, uI: { value: new THREE.Vector4(0, 0, 0, 1) }, uL: { value: new THREE.Vector4() }, uB: { value: 0 }, uH: { value: h } }, vertexShader: VS_S, fragmentShader: FS, depthTest: false, depthWrite: false });
    this.qa = new FullScreenQuad(this.a);
    this.qs = new FullScreenQuad(this.s);
    this.v = V(0, 0, 0);
  }
  avance(dt) {
    impact.t += dt;
    U.uTn.value = this.s.uniforms.uT.value = this.a.uniforms.uT.value = (this.s.uniforms.uT.value + dt) % 600;
  }
  render(rd, ecrit, lu) {
    const { a, s, cam, v, sun } = this,
      A = a.uniforms,
      S = s.uniforms;
    for (const q of [A, S]) {
      q.tC.value = lu.texture;
      q.tD.value = lu.depthTexture;
      q.uIP.value = cam.projectionMatrixInverse;
      q.uCW.value = cam.matrixWorld;
      q.uO.value.setFromMatrixPosition(cam.matrixWorld);
    }
    A.uP.value = cam.projectionMatrix;
    const T = sun?.castShadow && sun.shadow.map?.depthTexture;
    A.uSh.value = T ? 1 : 0;
    A.tS.value = T || null;
    if (T) A.uSM.value.copy(sun.shadow.matrix);
    // place à l'écran de la dernière élimination et du soleil
    v.copy(impact.p).applyMatrix4(cam.matrixWorldInverse);
    const d = -v.z;
    v.applyMatrix4(cam.projectionMatrix);
    S.uI.value.set(v.x / 2 + 0.5, v.y / 2 + 0.5, Math.min(0.42, (impact.k * 0.95) / Math.max(d, 1) + 0.045), d > 0.2 ? Math.min(1, impact.t / (DA.n === 2 ? 0.26 : DUREE)) : 1);
    v.copy(U.uS.value).multiplyScalar(400).add(S.uO.value).applyMatrix4(cam.matrixWorldInverse);
    const dev = v.z < 0;
    v.applyMatrix4(cam.projectionMatrix);
    const b = Math.max(Math.abs(v.x), Math.abs(v.y));
    S.uL.value.set(v.x / 2 + 0.5, v.y / 2 + 0.5, dev && DA.n === 3 ? Math.max(0, 1 - Math.max(0, b - 0.7) / 0.5) : 0, 0);
    S.uB.value = U.uRal.value = this.bt;
    if (DA.n !== 2) {
      rd.setRenderTarget(this.aux);
      this.qa.render(rd);
    }
    rd.setRenderTarget(ecrit);
    this.qs.render(rd);
    this.comp.apresStyle();
  }
  dispose() {
    this.aux.dispose();
    this.a.dispose();
    this.s.dispose();
    this.qa.dispose();
    this.qs.dispose();
  }
}
