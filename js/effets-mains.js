/* Ce que l'arme légendaire gagne sur les mains : une matière peinte au pixel (body.js) et de petites pièces en relief posées dessus.
   Les bras ne se voient plus à l'œil : tout tient entre le bout des doigts et la coupure du poignet.
   Quatre paliers : bout des doigts, doigts entiers, dos de la main, main entière. L'effet suit le thème du skin.
   Rien ici ne change une partie : les pièces restent contre la main et se replient dès qu'on vise.
   Repère de la main, en mètres : y le long des doigts, z du pouce vers l'auriculaire, x positif côté paume (main droite). */
import * as THREE from 'three';
import { STYLES, eclair, mets, tend, FORMES } from './styles.js';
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
  // le cristal : il gagne la main facette par facette ; chacune s'allume d'un coup, entière, avec un éclat blanc
  prisme: {
    e: `vec3 cf;k=facette(q*68.+vec3(0.,0.,3.),cf);float dc=d+q.y-cf.y/68.;ne=(A-dc)*48.+(k.x-.5)*2.2;e=(step(0.,ne)-.5)*.02;`,
    k: `float ca=k.x*.9+k.y*.35+uT*.04+nv*.6,neuf=exp(-max(ne,0.)*1.1)*(1.-smoothstep(.24,.27,A));K=vec3(.68,.66,.92)+vec3(.32,.3,.12)*cos(6.2832*(ca+vec3(.0,.38,.62)));K*=K*(.5+.6*k.z);
        float ar=1.-smoothstep(.02,.07,k.w);K=mix(K,vec3(1.),max(ar*.75,neuf*.55));L=vec3(0.);mzR=.06;mzM=.3;
        plN=(k.xyz-.5)*(.85+.5*neuf);mzE=K*(.08+.75*pow(max(0.,sin(k.y*50.+uT*1.5)),14.)+neuf*.5)+vec3(.75,.5,1.)*ar*.3;`,
  },
  // l'orage : la foudre frappe devant, en éclairs brisés et ramifiés ; le noir s'ouvre le long de chaque branche
  orage: {
    e: `vec3 f1=foudre(q,d,A,.0185,72.,0.),f2=foudre(q+vec3(0.,0.,.007),d+.016,A,.0125,118.,31.);
        e0=e=max(f1.x,f2.x);trait=max(f1.y,f2.y*.8)*step(-px,e);tete=max(f1.z,f2.z);`,
    k: `float n1=bz(q*34.+vec3(0.,uT*.35,uT*.2)),n2=bz(q*85.+vec3(0.,uT*.7,0.)),nq=n1*.62+n2*.38;
        K=mix(vec3(.008,.006,.025),vec3(.07,.055,.19),smoothstep(.3,.75,nq));
        float tq=uT*2.2+cote,g=floor(tq),fq=step(.35,hz(vec3(g,cote,2.)))*exp(-fract(tq)*5.);
        float vif=foudre(q,.0,.3,.021,64.,g*7.+3.).y*fq;
        L=vec3(.75,.62,1.)*1.5;mzR=.5;mzM=0.;bord=smoothstep(.0016+px,0.,e)*mz;
        mzE=vec3(.3,.22,.9)*fq*.35+mix(vec3(.55,.4,1.),vec3(1.,.97,.82),trait)*trait*(.45+1.6*tete)+vec3(1.,.97,.85)*vif*2.2+vec3(.3,.22,.8)*pow(1.-nv,3.)*.5;`,
  },
  // les plumes : elles poussent une à une, couchées vers le poignet, chacune par-dessus la suivante ; reflets de corbeau
  corbeau: {
    e: `ec=ecaille(q,d,A,.0155,.036,0.,.5);e0=e=ec.x;`,
    k: `float f=1.-nv,ti=1.-smoothstep(.03,.09,abs(ec.z)),ba=.5+.5*sin((ec.y*9.-abs(ec.z)*2.6)*6.2832),bo=smoothstep(.72,1.,abs(ec.z));
        vec3 ir=vec3(.32,.26,.55)+vec3(.32,.26,.38)*cos(6.2832*(vec3(1.,1.,.9)*(f*1.1+ec.w*.4+ec.y*.35+uT*.03)+vec3(.1,.55,.25)));
        K=vec3(.012,.013,.024)*(.6+ba*.8);L=vec3(.5,.36,1.);mzR=.32;mzM=.35;plN=vec3(0.,0.,ec.z*.35);
        mzE=ir*ir*(.1+.8*pow(max(f,0.),1.5)+.16*ba)+ir*(ti*.45+bo*.55)+vec3(1.,.12,.2)*smoothstep(.82,1.,ec.y)*step(.72,ec.w)*.9;lev=.35;`,
  },
  // les feuilles : elles s'ouvrent en grandissant, nervure après nervure
  vorace: {
    e: `ec=ecaille(q,d,A,.023,.041,1.,1.3);e0=e=ec.x;`,
    k: `float ne1=1.-smoothstep(.03,.09,abs(ec.z)),nv1=1.-smoothstep(.05,.13,abs(fract(ec.y*5.-abs(ec.z)*1.3)-.5));
        K=mix(vec3(.015,.17,.045),vec3(.2,.55,.06),ec.w)*(.65+.6*ec.y);K=mix(K,vec3(.6,.95,.3),max(ne1,nv1*.4)*.75);K*=1.-.4*smoothstep(.7,1.,abs(ec.z));
        L=vec3(.6,1.,.25);mzR=.3;mzM=0.;plN=vec3(0.,0.,ec.z*.45);lev=.3;
        mzE=vec3(.5,1.,.2)*ne1*(.15+.6*pow(max(0.,sin(d*50.-uT*2.4)),8.))+vec3(1.,.15,.45)*smoothstep(.8,1.,ec.y)*step(.6,ec.w)*.55;`,
  },
  // les cartes : distribuées l'une après l'autre, dos rouge treillissé ou face à enseigne
  as: {
    e: `ec=ecaille(q,d,A,.023,.035,2.,.7);e0=e=ec.x;`,
    k: `vec2 cu=vec2(ec.z,(ec.y-.5)*3.);float cb=max(abs(cu.x),abs(cu.y)/1.5),li=smoothstep(.8,.84,cb)*(1.-smoothstep(.9,.94,cb));
        vec2 tr=abs(fract(vec2(cu.x+cu.y,cu.x-cu.y)*2.2)-.5);float tl=smoothstep(.36,.43,max(tr.x,tr.y));
        vec3 dos=mix(vec3(.62,.012,.035),vec3(1.,.76,.55),tl*.7);
        vec2 en=cu*1.15;float fa=step(.52,ec.w)*step(.012,A-d),co=step(.76,ec.w),ca=abs(en.x)*1.25+abs(en.y)-.62,
          pi_=min(min(length(en-vec2(.24,.08))-.27,length(en+vec2(.24,-.08))-.27),max(abs(en.x)*1.05+(en.y-.02)*.95-.5,-en.y)),su=1.-smoothstep(-.03,.03,mix(pi_,ca,co));
        K=mix(dos,mix(vec3(1.,.95,.86),mix(vec3(.02,.012,.03),vec3(.85,.01,.05),co),su),fa);K=mix(K,vec3(1.,.6,.18),li);K*=1.-.35*smoothstep(.94,1.,cb);
        L=vec3(1.,.7,.3);lev=.25;mzR=mix(.24,.18,li);mzM=li*.7;mzE=vec3(1.,.6,.2)*li*.3+K*.08+mix(vec3(1.,.8,.4),vec3(1.,.1,.15),co)*su*fa*(.1+.9*pow(max(0.,cos(uT*1.5-ec.w*20.)),10.));`,
  },
  // l'horloge : les plaques se posent une par une, dans l'ordre, au rythme de la trotteuse
  contretemps: {
    e: `vec2 g=vec2((q.z+q.x*.75)/.0175,-q.y/.0145);g.x+=.5*mod(floor(g.y),2.);vec2 c=floor(g),f=abs(fract(g)-.5);float dc=d+q.y+(c.y+.5)*.0145;
        ne=(A-dc)/.0145-fract(c.x*.2+.03);float cr=clamp(ne*4.,0.,1.);ec=vec4(min(.5-f.x,(.5-f.y)*.83),hz(vec3(c,3.)),c);e0=e=(ec.x-.5*(1.-cr*cr))*.0175;`,
    k: `float jo=1.-smoothstep(.035,.075,ec.x),neuf=exp(-max(ne,0.)*1.3)*(1.-smoothstep(.24,.27,A)),so=step(.8,ec.y),ti=step(.5,ec.y)*(1.-so)*(1.-smoothstep(.03,.05,abs(fract((q.z+q.x*.75)/.0044)-.5)))*step(ec.x,.2);
        K=mix(vec3(.74,.79,.82)*(.86+.18*ec.y),vec3(.04,.055,.07),so);K=mix(K,vec3(.05,.07,.08),ti);L=vec3(.1,1.,.6);lev=.3;mzR=.14;mzM=.03;plN=(vec3(ec.y,fract(ec.y*7.),fract(ec.y*13.))-.5)*.16;
        float bat=pow(max(0.,1.-fract(uT)*3.),2.);mzE=vec3(.1,1.,.62)*(jo*(.75+.7*bat)+neuf*.45);`,
  },
  // le papier : chaque triangle s'ouvre depuis son pli, blanc, rouge, indigo ou doré
  papier: {
    e: `vec2 tq=vec2((q.z+q.x*.75)/.021,-q.y/.019);tq.x+=tq.y*.5;vec2 iq=floor(tq),fq=fract(tq);float h2=step(1.,fq.x+fq.y);vec2 bq=h2>.5?1.-fq:fq;
        float dc=d+q.y+(iq.y+mix(.33,.67,h2))*.019,mi=min(min(bq.x,bq.y),1.-bq.x-bq.y);vec3 iv=vec3(iq*2.+h2,cote+3.);ec=vec4(mi,hz(iv),hz(iv+5.),hz(iv+9.));
        ne=(A-dc)/.019+(ec.z-.5)*1.1;float ou=clamp(ne*1.4,0.,1.);e0=e=(mi-.34*(1.-ou*(2.-ou)))*.019;`,
    k: `float nq=ec.y,pli=1.-smoothstep(.0,.05,ec.x),neuf=1.-clamp(ne*.7,0.,1.);
        K=nq<.6?vec3(.95,.88,.75):nq<.82?vec3(.74,.045,.025):nq<.92?vec3(.02,.04,.17):vec3(.88,.5,.05);K*=.78+.32*ec.w;K*=1.-.4*pli;
        L=vec3(1.,.9,.75);lev=.12;mzR=.8;mzM=0.;plN=(ec.yzw-.5)*(.55+1.2*neuf);mzE=K*(.08+.25*neuf);`,
  },
  // l'or fondu : des coulures à tête ronde, chacune à sa vitesse, qui se rejoignent
  dorure: {
    e: `float s=(q.z+q.x*.75)/.0135,c=floor(s);e=A-.034-d;
        for(float j=-1.;j<=1.;j++){float i=c+j,h=hz(vec3(i,5.,cote)),av=A+(h-.62)*.05,r=.0038+.0042*hz(vec3(i,9.,cote)),x=(s-i-.5-(bz(vec3(i*3.,q.y*32.,1.))-.5)*.7)*.0135;
          float g=r*(1.+.45*smoothstep(.012,0.,abs(d-av)))-length(vec2(x,max(0.,d-av)));float m=clamp(.5+.5*(g-e)/.007,0.,1.);e=mix(e,g,m)+.007*m*(1.-m);}e0=e;`,
    k: `float n=bz(q*60.),re=bz(q*vec3(40.,16.,40.)+vec3(0.,uT*.6,0.));K=mix(vec3(.95,.42,.05),vec3(1.,.66,.2),re);L=vec3(1.,.72,.25);lev=.3;mzR=.12+.1*n;mzM=.75;
        mzE=vec3(1.,.45,.06)*(.14+.6*smoothstep(.62,.8,re))+vec3(1.,.75,.35)*.5*smoothstep(.93,1.,sin(d*32.-uT*1.7+n*2.));mzH=(re-.5)*.003+.0016*smoothstep(0.,.007,e);`,
  },
  // la forge : une croûte noire gagne la main plaque par plaque, les joints rougeoient
  forge: {
    e: `vec3 cf;k=facette(q*58.+vec3(2.,0.,5.),cf);float dc=d+q.y-cf.y/58.;ne=(A-dc)*42.+(k.x-.5)*2.;e=(step(0.,ne)-.5)*.02;`,
    k: `float jo=1.-smoothstep(.03,.16,k.w),neuf=exp(-max(ne,0.)*.8)*(1.-smoothstep(.24,.27,A)),so=.55+.45*sin(uT*1.7+k.y*20.+d*30.);
        K=mix(vec3(.022,.02,.022),vec3(.075,.07,.075),k.z)*(1.-.6*jo);L=vec3(0.);mzR=.6;mzM=.45;plN=(k.xyz-.5)*.7;
        float ch=clamp(jo*(.55+.45*so)+neuf*.8,0.,1.);mzE=mix(vec3(.9,.06,0.),vec3(1.,.55,.12),ch)*ch*1.05+vec3(1.,.2,.02)*step(.86,k.x)*so*.22;`,
  },
  // la ruche : les alvéoles se bâtissent une à une, puis se remplissent de miel
  ruche: {
    e: `vec2 g=vec2(q.z+q.x*.75,-q.y)/.0125,s=vec2(1.,1.7320508),a=mod(g,s)-s*.5,b=mod(g-s*.5,s)-s*.5,h=dot(a,a)<dot(b,b)?a:b,c=g-h;float dc=d+q.y+c.y*.0125,hh=hz(vec3(floor(c*2.+.5),cote+4.));
        ne=(A-dc)/.0125+(hh-.5)*1.4;float cr=clamp(ne*1.6,0.,1.),hd=.5-max(dot(abs(h),vec2(.5,.8660254)),abs(h.x));ec=vec4(hd,hh,h);e0=e=(hd-.5*(1.-cr*(2.-cr)))*.0125;`,
    k: `float mu=1.-smoothstep(.07,.13,ec.x),pl=smoothstep(1.2,3.2,ne),re=smoothstep(.17,.1,length(ec.zw-vec2(-.15,-.18)))*pl;
        K=mix(mix(vec3(.09,.035,.005),mix(vec3(.7,.24,.01),vec3(.95,.45,.03),ec.y),pl),vec3(.86,.5,.12),mu);L=vec3(1.,.7,.2);lev=.3;mzR=mix(mix(.8,.08,pl),.5,mu);mzM=0.;
        plN=vec3(0.,-ec.w,ec.z)*.5*(1.-mu);mzE=vec3(1.,.42,.03)*pl*(1.-mu)*(.22+.14*sin(uT*2.+ec.y*30.))+vec3(1.,.85,.5)*re*.45;`,
  },
  // l'encre : des taches rondes tombent sur la peau, s'élargissent et se rejoignent
  encre: {
    e: `vec2 g=vec2(q.z+q.x*.75,-q.y)/.021,i=floor(g);e=-1.;for(float x=-1.;x<=1.;x++)for(float y=-1.;y<=1.;y++){vec2 c=i+vec2(x,y),o=c+.2+.6*vec2(hz(vec3(c,cote)),hz(vec3(c,cote+9.)));float dc=d+q.y+o.y*.021,R=.0185*sqrt(clamp((A-dc)*22.+(hz(vec3(c,3.))-.4)*.5,0.,1.4));
        float z=R<=0.?-1.:R-length(g-o)*.021+(bz(q*150.)-.5)*.0035;float m=clamp(.5+.5*(z-e)/.004,0.,1.);e=mix(e,z,m)+.004*m*(1.-m)*step(-.5,min(z,e));}e0=e;`,
    k: `float n=bz(q*46.+vec3(0.,uT*.22,0.)),la=smoothstep(.56,.6,n)*(1.-smoothstep(.62,.7,n)),ro=smoothstep(.7,.73,bz(q*30.+vec3(4.,-uT*.1,1.)));
        K=mix(vec3(.007,.007,.012),vec3(.62,.56,.46),la*.75);K=mix(K,vec3(.62,.02,.015),ro);L=vec3(.22,.24,.34);lev=.3;mzR=.09;mzM=0.;mzE=vec3(.3,.36,.6)*pow(1.-nv,3.)*.5+vec3(.7,.02,.01)*ro*.25;mzH=.0014*smoothstep(0.,.005,e);`,
  },
  // le dragon : des écailles de jade, larges et courtes, une lueur de braise qui passe dessous
  dragon: {
    e: `ec=ecaille(q,d,A,.0135,.021,1.,.15);e0=e=ec.x;`,
    k: `float ar=1.-smoothstep(.04,.12,abs(ec.z)),bo=smoothstep(.8,.97,abs(ec.z)),f=max(1.-nv,0.),vg=pow(max(0.,sin(d*42.-uT*2.1+q.z*20.)),6.);
        K=mix(vec3(.004,.12,.07),vec3(.02,.42,.22),ec.w*.6+.4*ec.y);K=mix(K,vec3(.95,.42,.06),max(bo*.7,ar*.2));L=vec3(1.,.5,.1);lev=.5;mzR=mix(.24,.34,ec.w);mzM=.12;plN=vec3(0.,0.,ec.z*.5);
        mzE=vec3(1.,.28,.03)*bo*(.12+1.*vg)+vec3(.05,.9,.45)*pow(f,3.)*.45;`,
  },
  // les spectres : la peau devient brume, des visages passent dessous
  spectre: {
    e: `e0=e=A-d+(bz(q*vec3(60.,34.,60.)+vec3(0.,uT*.6,0.))-.5)*.05+(bz(q*150.)-.5)*.012;`,
    k: `float f=max(1.-nv,0.),n=bz(q*vec3(44.,26.,44.)+vec3(0.,uT*.4,uT*.12)),v=pow(max(0.,1.-abs(n*2.-1.)),5.);vec2 g=vec2(q.z+q.x*.75,q.y)/.024;g.x+=.5*mod(floor(g.y),2.);vec2 i=floor(g),c=fract(g)-.5;
        float h=hz(vec3(i,cote+2.)),vi=.5+.5*sin(uT*1.3+h*40.);c+=(vec2(h,hz(vec3(i,8.)))-.5)*.25;float te=1.-smoothstep(.24,.36,length(c*vec2(1.,.82))),oe=1.-smoothstep(.055,.075,length(vec2(abs(c.x)-.11,(c.y-.06)*.7))),bo=1.-smoothstep(.04,.06,length(vec2(c.x,(c.y+.13)*.6)));
        float vg=step(.45,h)*vi*te;K=mix(vec3(.004,.02,.025),vec3(.01,.1,.1),n);L=vec3(.35,1.,.9);lev=.5;mzR=.35;mzM=0.;mzE=vec3(.16,.95,.8)*(v*.5+pow(f,2.)*.8+vg*.75*(1.-max(oe,bo)));`,
  },
  // les cubes : la main se change en blocs, rangée après rangée, du jaune au violet
  voxel: {
    e: `vec3 g=q/.0092,i=floor(g);float dc=d+q.y-(i.y+.5)*.0092,h=hz(i+cote*7.);ne=(A-dc)/.0092-h*1.8;e=(step(0.,ne)-.5)*.02;ec=vec4(fract(g)-.5,h);`,
    k: `vec3 a=abs(ec.xyz),nq=abs(normalize(cross(dFdx(q),dFdy(q))));vec2 b=nq.x>nq.y&&nq.x>nq.z?a.yz:nq.y>nq.z?a.xz:a.xy;float ar=smoothstep(.4,.47,max(b.x,b.y)),g=floor(clamp((d-.0)/.2*5.+ec.w*1.3-.4,0.,4.99)),neuf=exp(-max(ne,0.)*.9)*(1.-smoothstep(.24,.27,A));
        K=g<1.?vec3(1.,.5,.05):g<2.?vec3(1.,.13,.04):g<3.?vec3(.85,.02,.1):g<4.?vec3(.32,.015,.36):vec3(.08,.015,.32);K*=(.7+.5*ec.w)*(1.-.6*ar);L=vec3(0.);mzR=.35;mzM=0.;plN=(vec3(ec.w,fract(ec.w*7.),fract(ec.w*13.))-.5)*.5;
        mzE=K*(.1+.9*step(.86,fract(ec.w+uT*.35)))+vec3(1.,.85,.5)*neuf*.5;`,
  },
  // l'atome : les traces d'une chambre à brouillard, bulles et spirales qui s'allument
  atome: {
    e: `e0=e=A-d-abs(sin(q.z*90.+q.x*60.))*.012;`,
    k: `float zc=q.z+q.x*.75,li=0.,tt=0.;vec2 g=vec2(zc,q.y)/.03,ig=floor(g);for(float x=-1.;x<=1.;x++)for(float y=-1.;y<=1.;y++){vec2 c=ig+vec2(x,y);float h=hz(vec3(c,cote+1.));vec2 p=g-c-.5-(vec2(h,hz(vec3(c,6.)))-.5)*.6;float r=length(p),a=atan(p.y,p.x)*(h<.5?1.:-1.),s=fract(a/6.2832+log(max(r,.02))*1.35+h);
          float w=(1.-smoothstep(.02,.055,abs(s-.5)*r*1.4))*(1.-smoothstep(.55,.72,r))*step(.05,r);li=max(li,w);tt=max(tt,w*smoothstep(.85,1.,sin(r*9.-uT*3.+h*30.)));}
        float dr=1.-smoothstep(.0,.0007,abs(fract((zc*.8+q.y*.6)/.017+.12*sin(q.y*40.))-.5)*.017);float pt=.55+.45*step(.35,bz(q*700.));
        K=mix(vec3(.006,.012,.045),vec3(.015,.05,.13),bz(q*30.));L=vec3(.35,.85,1.);mzR=.18;mzM=.2;lev=.5;mzE=vec3(.3,.8,1.)*li*pt*.8+vec3(1.,.35,.65)*dr*pt*.45+vec3(1.)*tt*1.1+vec3(.1,.35,1.)*pow(max(1.-nv,0.),3.)*.6;`,
  },
  // le givre : des fougères de glace poussent en avant du bord, la peau gèle derrière
  blizzard: {
    e: `float zc=q.z+q.x*.75,s=zc/.011,c=floor(s),x=abs(s-c-.5-(bz(vec3(q.y*60.,c,cote))-.5)*.5)*.011,av=A+(hz(vec3(c,2.,cote))-.4)*.045-d,br=abs(fract((q.y+x*.9)/.0052)-.5)*.0052,l=clamp(av*.3,0.,.0065);
        float fo=max(min(av,.0011-x),av>0.?min(l-x,.0008-br):-1.);e0=e=max(fo,A-d-.022+(bz(q*70.)-.5)*.02);trait=max(step(0.,.0011-x),step(br,.0008)*step(x,l))*step(0.,av);`,
    k: `float n=bz(q*vec3(90.,60.,90.)),fi=1.-smoothstep(0.,.05,abs(bz(q*38.+5.)-.5)),f=max(1.-nv,0.),sc=pow(hz(floor(q*900.)+floor(uT*2.)),40.);
        K=mix(mix(vec3(.012,.13,.32),vec3(.08,.42,.72),n),vec3(.85,.95,1.),max(trait*.8*smoothstep(.45,.6,bz(q*26.+9.)+.25*step(d,A)*smoothstep(.05,.0,A-d)),fi*.55));L=vec3(.75,.95,1.);lev=.5;mzR=mix(.08,.5,trait);mzM=.05;mzH=(n-.5)*.0025+trait*.0012;mzE=vec3(.06,.42,.85)*(.08+pow(f,2.)*.7)+vec3(.8,.95,1.)*sc*1.2;`,
  },
  // le tombeau : la peau devient grès et or, les signes s'allument l'un après l'autre
  pharaon: {
    e: `e0=e=A-d+(bz(q*55.)-.5)*.03+(hz(floor(q*520.))-.5)*.014;`,
    k: `vec2 g=vec2(q.z+q.x*.75,q.y)/vec2(.0125,.0145),i=floor(g),f=fract(g);float h=hz(vec3(i,cote+2.)),n=bz(q*260.),ba=step(.8,hz(vec3(i.y,3.,cote))),ca=step(.1,f.x)*step(f.x,.9)*step(.12,f.y)*step(f.y,.88);vec2 c=f-.5;
        float si=h<.2?abs(length(c)-.2):h<.36?min(max(abs(c.x)-.02,abs(c.y)-.3),abs(length(c-vec2(0.,.18))-.1)):h<.52?abs(c.y-.09*sin(c.x*24.)):h<.68?min(abs(length(c*vec2(.75,1.5))-.2),length(c)-.05):h<.84?abs(abs(c.x)+abs(c.y)-.23):max(abs(abs(c.x)-.12),abs(c.y)-.26);
        float gr=(1.-smoothstep(.02,.055,si))*ca,li=1.-smoothstep(.0,.05,min(f.y,1.-f.y));K=mix(vec3(.62,.36,.12)*(.75+.5*n),vec3(1.,.62,.16),ba);K*=1.-.6*max(gr,li*.7);L=vec3(1.,.75,.3);lev=.35;mzR=mix(.75,.22,ba);mzM=.65*ba;mzH=-gr*.0009;
        mzE=vec3(.06,1.,.82)*gr*(.18+1.1*pow(max(0.,cos(uT*1.4-h*9.-i.y*.7)),8.))+vec3(1.,.6,.15)*ba*.06;`,
  },
  // les ailes : des écailles bleues, irisées selon l'angle, des nervures noires et un liseré de points blancs
  morpho: {
    e: `float zc=q.z+q.x*.75,s=zc/.026,c=floor(s),x=abs(s-c-.5)*2.,av=A+(hz(vec3(c,4.,cote))-.5)*.03-d;e0=e=min(av-x*x*.018,.03);ec=vec4(x,c,av,s);`,
    k: `float f=max(1.-nv,0.),bd=smoothstep(.017,.012,e),n1=1.-smoothstep(.0004,.0014,abs(fract((q.z+q.x*.75)/.013+.22*sin(q.y*34.))-.5)*.013),n2=1.-smoothstep(.0,.0007,abs(bz(q*46.+3.)-.5)*.022),no=max(bd,max(n1,n2*.8));
        vec3 pl=q*900.;float gr=.85+.3*hz(floor(pl));K=mix(vec3(.0,.035,.42),vec3(.01,.4,.95),smoothstep(.1,.75,f+.25*sin(q.y*60.+uT*.6)))*gr;K=mix(K,vec3(.006,.007,.016),no);
        vec2 pp=vec2(fract((q.z+q.x*.75)/.0052)-.5,(e-.006)/.0052);float pt=1.-smoothstep(.24,.32,length(pp));K=mix(K,vec3(.9,.96,1.),pt*bd);L=vec3(.3,.7,1.);lev=.25;mzR=.26;mzM=.45;
        mzE=(vec3(.0,.18,1.)*.14+vec3(.1,.7,1.)*pow(f,1.8)*.65)*(1.-no)*(.8+.35*sin(uT*1.6+q.y*50.))+vec3(.7,.85,1.)*pt*bd*.4;`,
  },
  /* L'ombre de la lune : un grand bord rond gagne la main, précédé des filets de la couronne. Derrière lui, le ciel de la totalité :
     un couchant orange au ras du bord, violet, puis la nuit, où des étoiles se relient en constellations. */
  ultime: {
    e: `float zc=(q.z+q.x*.75);e0=e=A-d-zc*zc*5.5+.012;
        float fz=zc/.0062+q.y*6.*(hz(vec3(floor(zc/.0062),1.,cote))-.5),fi=floor(fz),fx=abs(fract(fz)-.5)*.0062,fh=hz(vec3(fi,3.,cote)),fl=.012+.032*fh*fh;
        trait=step(e,0.)*smoothstep(-fl,0.,e)*(1.-smoothstep(.0002,.0011*smoothstep(-fl,0.,e)+.0004,fx))*smoothstep(.0,.03,A)*smoothstep(.27,.2,A);tete=e;if(trait>.05)e=.0004;`,
    k: `float zc=q.z+q.x*.75,f=max(1.-nv,0.),pr=max(tete,0.),br=bz(q*vec3(46.,30.,46.)+vec3(0.,uT*.16,0.));
        vec3 nuit=mix(vec3(.006,.007,.03),vec3(.04,.014,.13),br),cou=mix(vec3(1.,.36,.05),vec3(.42,.035,.17),smoothstep(0.,.03,pr+(br-.5)*.016));
        K=mix(cou,nuit,smoothstep(.014,.062,pr+(br-.5)*.02));mzR=.55;mzM=0.;lev=0.;
        // étoiles : une par case, chacune reliée à la suivante de sa rangée
        vec2 g=vec2(zc,q.y)/.0135,ig=floor(g),fg=fract(g);vec2 s0=.22+.56*vec2(hz(vec3(ig,7.)),hz(vec3(ig,11.)));float li=0.,et=0.;
        for(float i=-1.;i<=1.;i++){vec2 o=vec2(i,0.),c1=ig+o;vec2 a=o+.22+.56*vec2(hz(vec3(c1,7.)),hz(vec3(c1,11.)));float h=hz(vec3(c1,17.));vec2 o2=vec2(h<.5?1.:0.,h<.5?0.:1.),c2=c1+o2,b=o+o2+.22+.56*vec2(hz(vec3(c2,7.)),hz(vec3(c2,11.)));
          vec2 pa=fg-a,ba=b-a;float sd=length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));li=max(li,step(.38,hz(vec3(c1,23.)))*(1.-smoothstep(.012,.05,sd)));
          et=max(et,(1.-smoothstep(.03,.05+.1*hz(vec3(c1,5.)),length(pa)))*(.65+.35*sin(uT*2.+h*60.)));}
        float cl_=smoothstep(.03,.06,pr);
        mzE=K*(.55+.5*smoothstep(.03,0.,pr))+vec3(1.,.8,.5)*(li*.28+et*1.5)*cl_+mix(vec3(1.,.42,.1),vec3(1.,.9,.7),pow(f,5.))*pow(f,3.)*.9
          +vec3(1.,.86,.6)*(1.-smoothstep(.0,.0028,abs(tete-.0012)))*1.9;
        if(tete<0.){K=vec3(1.,.6,.25);mzE=mix(vec3(1.,.42,.08),vec3(1.,.9,.66),smoothstep(-.02,0.,tete))*1.5*trait;mz*=trait;}`,
  },
};
/* Un programme par matière : réunies dans un seul, elles demandaient vingt secondes à la carte graphique au premier chargement.
   n : numéro de la matière, 0 pour un corps sans effet (voir la variante dans body.js). */
export const numero = (style) => MATIERE[style] || 0;
const de = (n) => PEAU[Object.keys(MATIERE).find((k) => MATIERE[k] === n)];

export const TETE_V = 'uniform float uT;attribute float fh;varying vec4 vM;varying float vK;';
/* fh vient des doigts articulés (mains.js) : 1 + distance au bout, négatif à gauche. Sinon on est dans le corps : on repasse dans le repère de la main. */
export const SOMMET = (yh) => `
vK=fh==0.?(position.x<0.?-1.:1.):sign(fh);
{vec3 qh=fh==0.?vec3((.2-abs(position.x)),${yh.toFixed(4)}-position.y,position.z):vec3(position.x*vK,position.yz);
float dh=fh==0.?(pid>3.05&&pid<3.5?.105-max(0.,qh.y-.03)*1.1:.162-qh.y):abs(fh)-1.;vM=vec4(qh,dh);
bool sur=fh!=0.||(abs(position.x)>.13&&((pid>2.5&&pid<3.5)||(pid>18.9&&pid<19.1)));
if(uZ.x>.001&&sur)transformed+=normal*(.0026+.0009*sin(qh.y*90.+qh.z*70.-uT*(abs(uZ.y-3.)<.5?3.:0.)))*(abs(uZ.y-2.)<.5||abs(uZ.y-3.)<.5||abs(uZ.y-5.)<.5?1.:0.)*smoothstep(uZ.x+.006,uZ.x-.022,dh);}`; // les matières souples ont une épaisseur

/* Outils : la facette la plus proche et son centre ; et la foudre.
   foudre : des traits brisés, parallèles aux doigts, un par bande de largeur l. Chacun a sa propre avance, s'affine vers sa pointe,
   et la zone couverte s'élargit derrière elle en gardant ses angles. Rend : couvert (mètres), trait lumineux, tête encore vive. */
export const OUTILS = `
vec4 facette(vec3 p,out vec3 ctr){vec3 i=floor(p),f=fract(p),c=i;float a=9.,b=9.;ctr=p;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z)),h=vec3(hz(i+g),hz(i+g+7.),hz(i+g+13.)),r=g+h-f;float d=dot(r,r);if(d<a){b=a;a=d;c=i+g;ctr=c+h;}else if(d<b)b=d;}return vec4(hz(c+1.),hz(c+5.),hz(c+9.),sqrt(b)-sqrt(a));}
float brise(float y,float i,float g){float n=floor(y),f=fract(y);return mix(hz(vec3(n,i,g)),hz(vec3(n+1.,i,g)),f)-.5;}
vec3 foudre(vec3 q,float d,float A,float l,float n,float g){
  float s=(q.z+q.x*.75)/l,c=floor(s);vec3 r=vec3(-1.,0.,0.);
  for(float j=-1.;j<=1.;j++){float i=c+j,av=A+(hz(vec3(i,g,4.))-.55)*.05-d,x=abs(s-i-.5-brise(q.y*n,i,g)*1.5)*l;
    r.x=max(r.x,min(av*.36,.03)-x);float w=.0011*clamp(av*40.,0.,1.);
    r.y=max(r.y,(1.-smoothstep(w*.5,w+.0006,x))*step(0.,av));r.z=max(r.z,(1.-smoothstep(.0,.05,av))*step(0.,av)*step(x,.004));}
  return r;}
/* écailles couchées vers le poignet : 0 plume, 1 feuille, 2 carte. W largeur, H0 longueur, pen inclinaison au hasard. La plus proche
   du bout des doigts passe dessus. Rend : couvert (mètres), place le long de la pièce, place en travers, hasard. */
vec4 ecaille(vec3 q,float d,float A,float W,float H0,float forme,float pen){
  float s=(q.z+q.x*.75)/W,H=H0*.5,y=-q.y/H,r0=floor(y);vec4 R=vec4(-1.,.5,.5,.3);
  if(d<A-H0*1.25)R=vec4(.004,.15,.9,.1);
  for(float a=0.;a<=2.;a++){float r=r0-2.+a,of=.5*mod(r,2.),c=floor(s-of);bool pris=false;
    for(float j=-1.;j<=1.;j++){float i=c+.5+of+j,h=hz(vec3(i,r,7.)),h2=hz(vec3(i,r,17.)),an=(h2-.5)*pen;
      vec2 l=vec2((s-i)*W,-q.y-(r+h*.35)*H);float g=clamp((A-(d-l.y)+(h-.5)*.012)/H0,0.,1.);if(g<.04)continue;
      l=vec2(l.x*cos(an)+l.y*sin(an),l.y*cos(an)-l.x*sin(an));
      if(forme>1.5){g=step(.3,g);}
      float u=l.y/H0/max(g,.01),w,e;
      if(forme>1.5){w=W*.5;e=min(w-abs(l.x),min(u,1.-u)*H0)*(2.*g-1.);}
      else{w=(forme<.5?W*.66*pow(sin(3.1416*clamp(u*.84+.16,0.,1.)),.62):W*.72*sin(3.1416*pow(clamp(u,0.,1.),.72)))*(.35+.65*g);e=u<0.||u>1.?-1.:w-abs(l.x);}
      if(e>0.){if(!pris||h>R.w){R=vec4(e,u,l.x/w,h);pris=true;}}else if(!pris&&R.x<0.)R.x=max(R.x,e);}
    if(pris)break;}
  return R;}
`;

export const PIXEL = (n) => !de(n) ? '' : `
if(uZ.x>.001&&(id==3||id==19)&&vM.y>-.1&&(id==3?vM.y>-.1:vI<19.1&&abs(vB.x)>.13&&vB.y>.8&&vB.y<1.)||(uZ.x>.001&&vI<3.02&&vI>2.98&&abs(vK)>.5&&vM.w<.13)){
  vec3 q=vM.xyz;float d=vM.w,A=uZ.x,cote=vK,e=0.,e0=-1.,nv=abs(dot(normalize(vNormal),normalize(vViewPosition)));vec4 k=vec4(0.),ec=vec4(0.);vec3 K=vec3(0.),L=vec3(0.);
  // finesse d'un pixel, mesurée sur la main et non sur le motif : aucune ligne parasite là où le motif se casse
  float px=length(fwidth(q))*.6+1e-6,force=.6+.4*smoothstep(.05,.2,A),lev=.7,ne=0.,trait=0.,tete=0.;
  {${de(n).e}}
  mz=smoothstep(-px,px,e);float bord=smoothstep(.0055,0.,e)*mz,omb=smoothstep(-.006,0.,e0)*(1.-mz)*(ne<0.?0.:1.);C*=1.-.45*omb;
  {${de(n).k}}
  C=mix(C,K,mz);mzE=(mzE*mz+L*bord*lev)*force*(1.-.55*uZ.z);mzM*=mz;mzH=(mzH+.0012*smoothstep(0.,.005,e))*mz;plN*=mz;cloth*=1.-mz;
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
    if (!A.userData.variante(m)) return void (z.x = 0); // la nouvelle se prépare encore : elle gagnera la main dès qu'elle est prête
    z.y = m;
  }
  const but = !on ? 0 : stade > 2 ? ENTIERE : PALIERS[stade];
  z.x += Math.max(-dt * 0.4, Math.min(dt * (style === 'orage' ? 0.5 : 0.18), but - z.x));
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
    corbeau: {
      forme: () => FORMES.plume(),
      mat: () => FORMES.irise(),
      teinte: () => '#ffffff',
      vit(I, D, o) {
        // des plumes se dressent sur le dos de la main, une collerette au poignet, et quelques-unes s'envolent
        let n = piquants(I, o, { dos: 9, tour: 18, w: 0.5, l: 0.05, axeZ: true, souffle: 0.12 });
        for (let i = 0; n < N; i++) {
          const u = (o.t * (0.22 + 0.1 * h1(i)) + h1(i + 9)) % 1, a = h1(i + 5) * PI2 + u * 2; // prettier-ignore
          POIGNET(_a, a, 1.1 + 1.1 * u, 0.03 * h1(i)).addScaledVector(o.bas, 0.05 * u * u);
          mets(I, n++, _a, 0.026 * Math.sin(Math.PI * u) * o.k[3] * o.calme, 2 * u + i, a + 3 * u, u * 5);
        }
      },
    },
    vorace: {
      forme: () => FORMES.petale(),
      mat: () => FORMES.matVif(),
      teinte: (i) => (i < 24 ? (i % 3 ? '#2fa044' : '#8fdc3e') : i < 34 ? (i % 2 ? '#ff5fa8' : '#ff8cc4') : '#ffe25a'),
      vit(I, D, o) {
        const { k, t, sd, calme } = o;
        let n = piquants(I, o, { dos: 8, tour: 16, w: 0.62, l: 0.036, souffle: 0.08 });
        // une fleur s'ouvre sur le dos de la main : deux rangs de cinq pétales et un cœur
        const f = sm(k[2]) * (0.75 + 0.25 * k[3]) * (0.55 + 0.45 * calme), c = V(-sd * 0.036, 0.014, -0.008); // prettier-ignore
        for (let i = 0; i < 16; i++) {
          const r = i < 5 ? 0 : i < 10 ? 1 : 2, a = (i / (r > 1 ? 6 : 5)) * PI2 + r * 0.63 + 0.12 * Math.sin(t * 0.9), ou = (r > 1 ? 0.35 : 1.15 - 0.45 * r) + 0.1 * Math.sin(t * 1.6); // prettier-ignore
          _b.set(-sd * Math.cos(ou), Math.cos(a) * Math.sin(ou), Math.sin(a) * Math.sin(ou)).normalize();
          mets2(I, n++, c, (r > 1 ? 0.006 : 0.021) * f, (r > 1 ? 0.012 : 0.026 - 0.005 * r) * f, _b);
        }
      },
    },
    as: {
      forme: () => FORMES.carte(),
      mat: () => FORMES.matCarte(),
      teinte: () => '#ffffff',
      vit(I, D, { t, k, bas, calme }) {
        // une main de cartes tourne autour du poignet, puis d'autres sautent du dos de la main
        for (let i = 0; i < N; i++) {
          if (i < 10) {
            const a = (i / 10) * PI2 + t * 1.1; // prettier-ignore
            POIGNET(_a, a, 1.75, 0.006 * Math.sin(a * 2 + t * 2));
            mets(I, i, _a, 0.0155 * k[3] * (0.5 + 0.5 * calme), 0.35, Math.PI / 2 - a, 0.25 * Math.sin(t * 2 + i));
          } else if (i < 16) {
            const u = (t * 0.45 + h1(i)) % 1, a = h1(i + 4) * PI2; // prettier-ignore
            _a.set(Math.cos(a) * 0.045 * (1 + u), 0.01 + 0.03 * h1(i + 6), Math.sin(a) * 0.05 * (1 + u)).addScaledVector(bas, 0.09 * u * u - 0.05 * u);
            mets(I, i, _a, 0.011 * k[2] * Math.sin(Math.PI * u) * calme, u * 6 + i, u * 4, i);
          } else I.setMatrixAt(i, NUL);
        }
      },
    },
    contretemps: {
      forme: barre,
      mat: memo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2, metalness: 0.1, emissive: '#5cffc0', emissiveIntensity: 0.12 })),
      teinte: (i) => (i < 12 ? (i % 3 ? '#e8f0f2' : '#35ffae') : i < 36 ? '#dfe8ea' : '#35ffae'),
      vit(I, D, { t, k, sd, calme }) {
        // un cadran gradué autour du poignet, qui avance d'un cran par seconde ; deux aiguilles sur le dos de la main
        const T = Math.floor(t) + sm(cl((t % 1) * 7)), s = k[3] * (0.6 + 0.4 * calme); // prettier-ignore
        for (let i = 0; i < 36; i++) {
          const g = i < 12, a = g ? (i / 12) * PI2 + (T * PI2) / 12 : ((i - 12) / 24) * PI2 - (T * PI2) / 24; // prettier-ignore
          POIGNET(_a, a, g ? 1.62 : 1.38, g ? 0 : 0.004);
          mets(I, i, _a, g ? [0.0028 * s, 0.009 * s, (i % 3 ? 0.003 : 0.0055) * s] : [0.0022 * s, 0.0045 * s, 0.0118 * s], 0, -a);
        }
        const c = V(-sd * 0.037, 0.014, -0.006), q = sm(k[2]) * (0.6 + 0.4 * calme); // prettier-ignore
        [T * 0.5236, T * 0.0436 + 2].forEach((a, i) => mets(I, 36 + i, _a.copy(c).add(_b.set(-sd * 0.002 * i, Math.cos(a) * (i ? 0.007 : 0.011), Math.sin(a) * (i ? 0.007 : 0.011))), [0.0016 * q, (i ? 0.015 : 0.023) * q, (i ? 0.0042 : 0.0026) * q], a));
        mets(I, 38, c, 0.0055 * q);
        I.setMatrixAt(39, NUL);
      },
    },
    papier: {
      forme: () => FORMES.grue(),
      mat: () => FORMES.matPapier(),
      teinte: (i) => ['#fbf4e4', '#e23a2c', '#fbf4e4', '#25356e', '#efb840'][i % 5],
      vit(I, D, { t, k, calme }) {
        // un vol de grues tourne autour du poignet, en battant des ailes
        for (let i = 0; i < N; i++) {
          if (i > 7) { I.setMatrixAt(i, NUL); continue; } // prettier-ignore
          const a = (i / 8) * PI2 - t * 0.9, s = 0.0135 * (i % 2 ? k[3] : k[2]) * (0.8 + 0.4 * h1(i)) * (0.5 + 0.5 * calme); // prettier-ignore
          POIGNET(_a, a, 1.75 + 0.25 * h1(i + 3), 0.012 + 0.014 * Math.sin(t * 1.4 + i * 2));
          mets(I, i, _a, [s, s * (0.75 + 0.7 * Math.sin(t * 9 + i * 1.7)), s], 0.15 * Math.sin(t + i), -a, 0.25);
        }
      },
    },
    forge: {
      forme: () => FORMES.braise(),
      mat: () => FORMES.matBraise(),
      teinte: (i) => ['#fff0b0', '#ffb63a', '#ff7a18', '#ff4a0c'][i % 4],
      vit(I, D, { t, k, bouts, sd, calme }) {
        // des étincelles sautent des doigts, des braises montent du dos de la main et tournent au poignet
        for (let i = 0; i < N; i++) {
          const u = (t * (0.5 + 0.4 * h1(i)) + h1(i * 7)) % 1, s = 0.0021 * (0.6 + 0.8 * h1(i * 3)) * Math.sin(Math.PI * u) * calme; // prettier-ignore
          if (i < 10) mets(I, i, _a.copy(bouts[i % 5]).add(_b.set((h1(i) - 0.5) * 0.04 * u, 0.022 * u, (h1(i + 3) - 0.5) * 0.04 * u)), [s * k[0], s * k[0], s * 2 * k[0]], u * 5, i);
          else if (i < 22) mets(I, i, _a.set(-sd * (0.034 + 0.03 * u), -0.01 + 0.055 * h1(i + 70), (h1(i + 80) - 0.5) * 0.06), s * 1.2 * k[2], u * 4, i);
          else { const a = h1(i) * PI2 + t * 1.3; POIGNET(_a, a, 1.15 + 0.5 * u, 0.03 * (u - 0.4)); mets(I, i, _a, s * 1.2 * k[3], u * 4, a); } // prettier-ignore
        }
      },
    },
    ruche: {
      forme: () => FORMES.abeille(),
      mat: () => FORMES.matAbeille(),
      teinte: () => '#ffffff',
      vit(I, D, { t, k, sd, calme }) {
        // deux abeilles marchent sur le dos de la main, les autres tournent autour du poignet
        for (let i = 0; i < N; i++) {
          if (i > 9) { I.setMatrixAt(i, NUL); continue; } // prettier-ignore
          if (i < 2) { const a = t * 0.5 * (i ? 1 : -1) + i * 3; mets(I, i, _a.set(-sd * 0.039, 0.012 + 0.017 * Math.sin(a), -0.006 + 0.017 * Math.cos(a)), 0.0052 * k[2] * (0.4 + 0.6 * calme), a, 0, sd * 1.57); continue; } // prettier-ignore
          const w = i % 2 ? 1 : -1, a = (i / 8) * PI2 + w * t * (1.6 + 0.5 * h1(i)); // prettier-ignore
          POIGNET(_a, a, 1.55 + 0.35 * h1(i + 3), 0.012 * Math.sin(t * 3 + i * 2) + 0.0012 * Math.sin(t * 70 + i));
          mets(I, i, _a, 0.0056 * k[3] * calme, 0, -a + (w > 0 ? 0 : Math.PI), 0.3 * w);
        }
      },
    },
    encre: {
      forme: () => FORMES.goutte(),
      mat: () => FORMES.matEncre(),
      teinte: (i) => (i % 9 === 4 ? '#c9241f' : '#0b0b10'),
      vit(I, D, { t, k, bas, bouts, calme }) {
        // des gouttes perlent aux doigts ; un trait de pinceau tourne autour du poignet, plein puis délié
        for (let i = 0; i < N; i++) {
          if (i < 12) {
            const u = (t * (0.3 + 0.14 * h1(i)) + h1(i * 7)) % 1, g = sm(u / 0.6), c = cl((u - 0.6) / 0.4), s = 0.0046 * (0.6 + 0.7 * h1(i * 3)) * k[i < 5 ? 0 : 1] * g * (1 - c * c) * calme; // prettier-ignore
            mets2(I, i, _a.copy(bouts[i % 5]).addScaledVector(bas, 0.011 + 0.16 * c * c), s, s * (1 + 0.8 * Math.sin(Math.PI * cl(u / 0.8))), bas);
          } else {
            const q = (i - 12) / 27, a = q * 4.6 + t * 1.2, w = Math.sin(Math.PI * q) ** 0.7 * k[3] * (0.5 + 0.5 * calme); // prettier-ignore
            POIGNET(_a, a, 1.38, 0.012 * Math.sin(a * 1.5 + t));
            mets(I, i, _a, [0.0034 * w, 0.0052 * w, 0.0085 * w], 0, -a);
          }
        }
      },
    },
    dragon: {
      forme: () => FORMES.vertebre(),
      mat: () => FORMES.matVivante(),
      teinte: () => '#ffffff',
      vit(I, D, { t, k, sd, calme }) {
        // un petit dragon s'enroule deux fois au poignet, sa queue remonte sur le dos de la main ; des épines sur les phalanges
        for (let i = 0; i < N; i++) {
          const q = i / (N - 1), a = q * 11 - t * 1.3, s = 0.0076 * Math.sin(Math.PI * Math.min(1, q * 0.82 + 0.14)) * k[3] * (0.6 + 0.4 * calme); // prettier-ignore
          POIGNET(_a, a, 1.3, -0.006 + 0.03 * q + 0.003 * Math.sin(t * 3 + q * 9));
          mets(I, i, _a, [s, s, s * 1.15], 0, -a + 0.1);
        }
      },
    },
    spectre: {
      forme: () => FORMES.ame(),
      mat: () => FORMES.matAme(),
      teinte: () => '#ffffff',
      vit(I, D, { t, k, bas, bouts, calme }) {
        // des feux follets s'échappent des doigts, d'autres tournent au poignet
        for (let i = 0; i < N; i++) {
          if (i > 12) { I.setMatrixAt(i, NUL); continue; } // prettier-ignore
          if (i < 5) { const u = (t * (0.35 + 0.12 * h1(i)) + h1(i * 7)) % 1; mets2(I, i, _a.copy(bouts[i]).addScaledVector(bas, -0.006 - 0.045 * u), 0.0052 * k[0] * Math.sin(Math.PI * u) * calme, 0.0052 * k[0] * Math.sin(Math.PI * u) * calme, _b.copy(bas).negate()); continue; } // prettier-ignore
          const w = i % 2 ? 1 : -1, a = i * 1.7 + w * t * (0.9 + 0.3 * h1(i)); // prettier-ignore
          POIGNET(_a, a, 1.5 + 0.3 * h1(i + 3), 0.012 * Math.sin(t * 1.6 + i * 2) + 0.008);
          mets(I, i, _a, 0.0088 * k[i < 8 ? 2 : 3] * (0.4 + 0.6 * calme), 0.5, -a + 1.57, 0);
        }
      },
    },
    voxel: {
      forme: () => FORMES.cube(),
      mat: () => FORMES.matCube(),
      teinte: (i) => ['#ffb42a', '#ff5a2a', '#f0204f', '#9a1aa0', '#4a1c98', '#ffe45a'][(i * 5) % 6],
      vit(I, D, { t, k, jointures, sd, calme }) {
        // des cubes sortent des phalanges et du dos de la main cran par cran ; une bague de cubes au poignet
        const p = 0.0046, r = (v) => Math.round(v / p) * p, c = 0.5 + 0.5 * calme; // prettier-ignore
        for (let i = 0; i < N; i++) {
          const q = (t * 0.35 + h1(i * 7)) % 1, m = Math.sin(Math.PI * q); // prettier-ignore
          if (i < 8) mets(I, i, _a.copy(jointures[1 + (i % 4)][i >> 2]).add(_b.set(-sd * (0.009 + p * Math.floor(2 * m)), 0, 0)), 0.0062 * k[i < 4 ? 2 : 1] * c);
          else if (i < 18) mets(I, i, _a.set(-sd * (0.032 + p * Math.floor(2.6 * m)), r(-0.012 + 0.052 * h1(i)), r((h1(i * 3) - 0.5) * 0.05)), 0.0064 * k[2] * c);
          else { const a = ((i - 18) / 22) * PI2 + (Math.floor(t * 4) * PI2) / 88; POIGNET(_a, a, 1.28 + 0.18 * (i % 2) * (0.5 + 0.5 * Math.sin(Math.floor(t * 4) + i)), i % 2 ? 0.006 : -0.001); mets(I, i, _a, 0.0074 * k[3] * c, 0, -a); } // prettier-ignore
        }
      },
    },
    atome: {
      forme: goutte,
      mat: () => FORMES.matVive(),
      teinte: (i) => ['#59dcff', '#ff6ab8', '#ffe066'][i % 3],
      vit(I, D, { t, k, sd, calme }) {
        // trois orbites penchées autour du poignet, un électron et sa traîne chacune ; une quatrième sur le dos de la main
        for (let i = 0; i < N; i++) {
          const o = i % 4, j = i >> 2, w = o % 2 ? -1 : 1, a = w * t * (2.4 + o * 0.5) + o * 2 - w * j * 0.17, s = 0.0034 * (1 - j / 10) * (0.5 + 0.5 * calme); // prettier-ignore
          if (o < 3) { POIGNET(_a, a, 1.42 + 0.08 * o, 0.006 + 0.02 * Math.sin(a + o * 2.1)); mets(I, i, _a, s * k[3]); } // prettier-ignore
          else mets(I, i, _a.set(-sd * (0.042 + 0.004 * Math.sin(a * 2)), 0.014 + 0.017 * Math.cos(a), -0.006 + 0.02 * Math.sin(a)), s * 0.85 * k[2]);
        }
      },
    },
    blizzard: {
      forme: () => FORMES.echarde(),
      mat: () => FORMES.matGlace(),
      teinte: (i) => (i % 3 ? '#ffffff' : '#9fe0ff'),
      vit(I, D, o) {
        // des lames de glace sur le dos de la main et au poignet, des éclats qui flottent autour
        let n = piquants(I, o, { dos: 9, tour: 15, w: 1, l: 0.017, axeZ: true, souffle: 0 });
        for (let i = 0; n < N; i++) {
          const a = h1(i) * PI2 + o.t * (0.5 + 0.4 * h1(i + 2)), u = (o.t * 0.25 + h1(i * 7)) % 1; // prettier-ignore
          POIGNET(_a, a, 1.4 + 0.6 * h1(i + 3), 0.03 * (h1(i + 4) - 0.3)).addScaledVector(o.bas, 0.03 * u);
          mets(I, n++, _a, 0.0048 * Math.sin(Math.PI * u) * o.k[3] * o.calme, o.t + i, a, i);
        }
      },
    },
    pharaon: {
      forme: () => FORMES.scarabee(),
      mat: () => FORMES.matScarabee(),
      teinte: () => '#ffffff',
      vit(I, D, { t, k, jointures, sd, calme }) {
        // une bague en scarabée à chaque doigt, un grand au dos de la main, une ronde au poignet
        const c = 0.6 + 0.4 * calme;
        const pose = (i, p, s) => I.setMatrixAt(i, _m.compose(p, _q.setFromRotationMatrix(_m.makeBasis(_b.set(0, 0, sd).clone(), V(-sd, 0, 0), V(0, -1, 0))), _s.setScalar(Math.max(1e-6, s))));
        for (let i = 0; i < N; i++) {
          if (i < 4) pose(i, _a.copy(jointures[i + 1][0]).setX(jointures[i + 1][0].x - sd * 0.0105), 0.0062 * k[1]);
          else if (i === 4) pose(i, _a.set(-sd * 0.0355, 0.012, -0.005), 0.0165 * sm(k[2]));
          else if (i < 13) { const a = ((i - 5) / 8) * PI2 + t * 0.55; POIGNET(_a, a, 1.24, 0.002 * Math.sin(t * 9 + i)); mets(I, i, _a, 0.0072 * k[3] * c, 0, -a + Math.PI, Math.PI / 2); } // prettier-ignore
          else I.setMatrixAt(i, NUL);
        }
      },
    },
    morpho: {
      forme: () => FORMES.papillon(),
      mat: () => FORMES.matPapillon(),
      teinte: () => '#ffffff',
      vit(I, D, { t, k, jointures, sd, calme }) {
        // un papillon posé au dos de la main, un sur l'index, d'autres qui tournent au poignet
        const pose = (i, p, s) => I.setMatrixAt(i, _m.compose(p, _q.setFromRotationMatrix(_m.makeBasis(V(0, 0, sd), V(-sd, 0, 0), V(0, -1, 0))), _s.setScalar(Math.max(1e-6, s))));
        for (let i = 0; i < N; i++) {
          if (i > 8) { I.setMatrixAt(i, NUL); continue; } // prettier-ignore
          if (!i) pose(i, _a.set(-sd * 0.039, 0.014, -0.005), 0.025 * sm(k[2]) * (0.6 + 0.4 * calme));
          else if (i < 3) pose(i, _a.copy(jointures[i * 2 - 1][1]).setX(jointures[i * 2 - 1][1].x - sd * 0.012), 0.011 * k[1] * (0.5 + 0.5 * calme));
          else { const w = i % 2 ? 1 : -1, a = i * 1.05 + w * t * (0.8 + 0.4 * h1(i)); POIGNET(_a, a, 1.6 + 0.4 * h1(i + 3), 0.014 * Math.sin(t * 2 + i * 2)); mets(I, i, _a, 0.0125 * k[3] * (0.3 + 0.7 * calme), 0.3, -a + (w > 0 ? Math.PI : 0), 0); } // prettier-ignore
        }
      },
    },
    dorure: {
      forme: goutte,
      mat: memo(() => new THREE.MeshStandardMaterial({ color: '#ffb52e', metalness: 0.8, roughness: 0.14, emissive: '#ff9418', emissiveIntensity: 0.35 })),
      teinte: () => '#ffffff',
      vit(I, D, { t, k, bas, bouts, calme }) {
        // des gouttes lourdes pendent des doigts et du poignet, s'étirent, puis se détachent
        for (let i = 0; i < N; i++) {
          const doigt = i < 14, u = (t * (0.24 + 0.1 * h1(i)) + h1(i * 7)) % 1, g = sm(u / 0.7), c = cl((u - 0.7) / 0.3), // prettier-ignore
            s = 0.0058 * (0.7 + 0.6 * h1(i * 3)) * (doigt ? k[i < 5 ? 0 : 1] : k[3]) * (0.35 + 0.65 * g) * (1 - c * c) * (0.3 + 0.7 * calme),
            l = 1 + 1.5 * Math.sin(Math.PI * cl(u / 0.85)) ** 2;
          if (doigt) _a.copy(bouts[i % 5]);
          else POIGNET(_a, ((i - 14) / 26) * PI2, 0.98, 0.01 * h1(i));
          _a.addScaledVector(bas, (doigt ? 0.01 : 0.002) + s * l * 0.7 + 0.15 * c * c);
          mets2(I, i, _a, s, s * l, bas);
        }
      },
    },
    /* Les phases de la lune sur les phalanges, une éclipse en médaillon au dos de la main, une couronne de rayons au poignet. */
    ultime: {
      forme: goutte,
      mat: memo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })),
      teinte: (i) => (i < 5 || i === 10 ? '#ffc06a' : i < 10 || i === 11 ? '#0b0d1c' : i % 2 ? '#ffb050' : '#fff0cf'),
      vit(I, D, { t, k, jointures, sd, calme }) {
        const c = 0.45 + 0.55 * calme;
        // de la fine faucille au pouce au disque presque caché à l'auriculaire
        for (let d = 0; d < 5; d++) {
          const s = 0.0068 * sm(k[1]) * c, q = 1.5 - d * 0.32; // prettier-ignore
          _a.copy(jointures[d][0]);
          _a.x -= sd * 0.0125;
          mets(I, d, _a, [s * 0.22, s, s]);
          _a.x -= sd * s * 0.12;
          _a.y += s * 0.32 * q;
          _a.z += s * 0.62 * q;
          mets(I, 5 + d, _a, [s * 0.24, s * 1.02, s * 1.02]);
        }
        const m = sm(k[2]) * c, C = V(-sd * 0.0335, 0.012, -0.004); // prettier-ignore
        mets(I, 10, C, [0.0022 * m, 0.0128 * m, 0.0128 * m]);
        const w = 0.0045 * Math.sin(t * 0.7); // la lune glisse, sans jamais tout découvrir
        mets(I, 11, _a.copy(C).add(_b.set(-sd * 0.0012 * m, w * 0.25, w * 0.5)), [0.0024 * m, 0.0116 * m, 0.0116 * m]);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * PI2 + t * 0.12, l = (i % 2 ? 0.0036 : 0.0062) * (1 + 0.18 * Math.sin(t * 2.3 + i * 2)); // prettier-ignore
          mets(I, 12 + i, _a.copy(C).add(_b.set(0, Math.cos(a) * (0.0142 + l), Math.sin(a) * (0.0142 + l)).multiplyScalar(m)), [0.0009 * m, l * m, 0.0011 * m], a);
        }
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * PI2 + t * 0.35, l = (i % 2 ? 0.006 : 0.0105) * (1 + 0.15 * Math.sin(t * 2.1 + i * 1.7)) * sm(k[3]) * c; // prettier-ignore
          POIGNET(_a, a, 1.12 + l * 14, 0.002);
          _b.set(Math.cos(a), -0.35, Math.sin(a)).normalize();
          mets2(I, 24 + i, _a, 0.0014 * sm(k[3]) * c, l, _b);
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
  AV = V(0, 0, 1),
  NUL = new THREE.Matrix4().makeScale(0, 0, 0);
// pièce allongée selon une direction : largeur w, longueur l
const mets2 = (I, i, p, w, l, dir) => I.setMatrixAt(i, _m.compose(p, _q.setFromUnitVectors(UP, dir), _s.set(Math.max(1e-6, w), Math.max(1e-6, l), Math.max(1e-6, w))));

/* plumes, feuilles : une sur chaque phalange, un bouquet sur le dos de la main, une collerette au poignet. Rend le nombre posé. */
function piquants(I, { t, k, jointures, sd, calme }, { dos, tour, w, l, axeZ, souffle }) {
  let n = 0;
  const pose = (p, x, y, z, L, kk, i) => {
    const c = sm(cl(kk * 1.6 - h1(i) * 0.6)) * (0.6 + 0.4 * calme);
    _b.set(x + souffle * Math.sin(t * 1.9 + i), y, z + souffle * Math.cos(t * 1.5 + i * 2)).normalize();
    if (axeZ) I.setMatrixAt(n++, _m.compose(p, _q.setFromUnitVectors(AV, _b), _s.setScalar(Math.max(1e-6, L * c))));
    else mets2(I, n++, p, L * w * c, L * c, _b);
  };
  for (let i = 0; i < dos; i++) {
    const y = 0.052 - 0.066 * (i / dos), z = (h1(i + 21) - 0.5) * 0.054; // prettier-ignore
    pose(_a.set(-sd * (0.026 - 5 * z * z), y, z), -sd * 0.55, -1, z * 8, l * (0.75 + 0.4 * h1(i + 41)), k[2], i + 50);
  }
  for (let i = 0; i < tour; i++) {
    const a = ((i + 0.5 * h1(i + 5)) / tour) * PI2;
    pose(POIGNET(_a, a, 0.86, 0.012 - 0.01 * (i % 2)), Math.cos(a) * 0.9, -0.8 - 0.5 * h1(i + 15), Math.sin(a) * 0.9, l * (0.85 + 0.4 * h1(i + 25)), k[3], i + 70);
  }
  return n;
}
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
