/* Prototype : sacrifier son arme. Lancer une arme longue encore chargée donne un élan : un grand saut avec le fusil à pompe,
   une ruée vers l'endroit visé avec les autres. L'arme est perdue jusqu'à ce qu'on la ramasse, et elle est alors vide. */
export const SACR = {
  saut: 12.4, // fusil à pompe : vitesse vers le haut (m/s), soit un peu moins de 4 m
  avant: 3, // et un peu vers l'avant
  ruee: 17, // les autres : vitesse vers l'avant (m/s), qui s'éteint en moins d'une seconde
  leve: 3.6,
  perdue: 5, // secondes avant de pouvoir la ramasser : la ruée passe dessus
  haut: 7, // en plus quand on vise vers le haut
};
export function elanDe(w, yaw, pitch) {
  const f = { x: -Math.sin(yaw), z: -Math.cos(yaw) };
  if (w === 2) return { y: SACR.saut, x: f.x * SACR.avant, z: f.z * SACR.avant };
  const k = SACR.ruee * Math.cos(pitch);
  return { y: SACR.leve + Math.max(0, Math.sin(pitch)) * SACR.haut, x: f.x * k, z: f.z * k };
}
/* Une poussée qui s'ajoute au déplacement normal, puis s'éteint : sert à la ruée et au mode Éjection. e : { x, z }, sol : pieds au sol. */
export function eteint(e, dt, sol) {
  const k = Math.exp(-(sol ? 4 : 1.6) * dt);
  e.x *= k;
  e.z *= k;
  return Math.hypot(e.x, e.z) > 0.4;
}
