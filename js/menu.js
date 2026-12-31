/* Menu : une grande liste à gauche, le personnage au milieu, le panneau de la rubrique à droite. Sert d'accueil et de pause.
   À l'accueil, on choisit où aller, puis on lance. */
const SC = { jouer: '#solo', multi: '#mp', equip: '#equip', lab: '#lab', options: '#set' };
export function createMenu({ $, onGo, onPlace, onTourne, lance, dernier, garde }) {
  const M = { s: 'jouer', dest: null },
    menu = $('#menu'),
    B = [...document.querySelectorAll('#mnav button')],
    Z = [...document.querySelectorAll('#zones button')];
  // le repère vert glisse jusqu'à la rubrique ; la scène apprend la place qui reste entre les panneaux
  M.mesure = () => {
    if (menu.hidden) return;
    const b = B.find((b) => b.dataset.s === M.s),
      c = $('#mcur').style;
    c.width = b.offsetWidth + 'px';
    c.height = b.offsetHeight + 'px';
    c.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`;
    const n = $('#pan').getBoundingClientRect(),
      p = $('#mbox').getBoundingClientRect(),
      haut = p.left < innerWidth * 0.25; // petit écran : tout est empilé, il passe derrière
    onPlace(haut ? 0 : (n.right * 0.85) / innerWidth, haut ? 1 : p.left / innerWidth);
  };
  M.go = (s) => {
    const neuf = s !== M.s || menu.dataset.s !== s;
    M.s = s;
    menu.dataset.s = s;
    for (const k in SC) $(SC[k]).hidden = k !== s;
    for (const b of B) b.dataset.s === s ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    $('#mbox').scrollTop = 0;
    if (neuf) M.entre();
    onGo(s);
    M.mesure();
  };
  // les blocs du panneau arrivent l'un après l'autre
  M.entre = () => {
    const x = $('#mbox');
    x.classList.remove('in');
    x.offsetWidth;
    x.classList.add('in');
  };
  // destination : null reprend la partie en cours
  const NOM = { hub: 'Entrer dans le hub', carte: 'Visiter' };
  M.choix = (d) => {
    M.dest = d;
    if (d) garde(d);
    for (const b of Z) b.setAttribute('aria-pressed', b.dataset.z === d);
    $('#cartes').hidden = d !== 'carte';
    $('#bots').hidden = d !== 'arene';
    $('#vagues').hidden = d !== 'vagues';
    if (window.ready || d === null) $('#play').textContent = d === null ? 'Reprendre' : NOM[d] || 'Jouer';
  };
  for (const b of Z) {
    b.onclick = () => {
      M.choix(b.dataset.z);
      for (const id of ['#cartes', '#bots', '#vagues']) $(id).hidden || $(id).scrollIntoView({ block: 'nearest' }); // petit écran : les réglages de ce choix restent visibles
    };
    b.ondblclick = () => lance();
  }
  M.choix(Z.some((b) => b.dataset.z === dernier) ? dernier : 'hub');
  $('#play').onclick = lance;
  for (const b of B) b.onclick = () => M.go(b.dataset.s);
  // Échap dans le menu : retour au premier écran
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && !menu.hidden && !e.defaultPrevented && M.s !== 'jouer') M.go('jouer');
  });
  // dans l'équipement, on fait tourner le personnage en glissant à côté des panneaux
  let x = null;
  menu.addEventListener('pointerdown', (e) => {
    if (e.target === menu && M.s === 'equip') ((x = e.clientX), menu.setPointerCapture(e.pointerId));
  });
  menu.addEventListener('pointermove', (e) => {
    if (x !== null) (onTourne((e.clientX - x) * 0.01), (x = e.clientX));
  });
  for (const t of ['pointerup', 'pointercancel']) menu.addEventListener(t, () => (x = null));
  addEventListener('resize', M.mesure);
  new ResizeObserver(M.mesure).observe($('#mbox'));
  document.fonts?.ready.then(M.mesure);
  return M;
}
