/* Mises à jour par le serveur de jeu (serveur/maj.sh) : la version publiée est téléchargée une fois, dans le dossier de données
   de l'application, puis jouée de là, même sans Internet. Seuls les fichiers qui ont changé sont téléchargés, et chacun est
   vérifié par son empreinte. Tant que tout n'est pas arrivé, rien ne change : on joue l'ancienne version. */
const { createHash } = require('node:crypto');
const { mkdir, readFile, readdir, rename, rm, writeFile } = require('node:fs/promises');
const path = require('node:path');

const CHEMIN = /^(index\.html|(js|img|son)\/[\w-][\w./-]*)$/,
  empreinte = (b) => createHash('sha256').update(b).digest('hex'),
  nombre = (s) => (/^\d{6,14}$/.test(s) ? +s : 0);

// la version déjà téléchargée : { version, dossier }, ou null
async function installee(maj) {
  const v = Math.max(0, ...(await readdir(maj).catch(() => [])).map(nombre));
  return v ? { version: v, dossier: path.join(maj, String(v)) } : null;
}

/* serveur : https://…/jeu/ ; version : celle qu'on a ; sources : les dossiers où reprendre un fichier inchangé.
   Rend la nouvelle version, ou null s'il n'y en a pas. Une erreur laisse tout comme avant. */
async function telecharge({ fetch, serveur, maj, version, sources, avance = () => {} }) {
  const demande = async (u, ms) => {
      const r = await fetch(serveur + u, { cache: 'no-store', signal: AbortSignal.timeout(ms) });
      if (!r.ok) throw new Error(u + ' : ' + r.status);
      return r;
    },
    v = nombre(String((await (await demande('version.json', 4000)).json()).version));
  if (v <= version) return null;
  const liste = (await (await demande(v + '/fichiers.txt', 8000)).text())
    .split('\n')
    .filter(Boolean)
    .map((l) => /^([0-9a-f]{64}) [ *](.+)$/.exec(l)?.slice(1));
  if (!liste.length || liste.length > 2000 || liste.some((l) => !l || !CHEMIN.test(l[1]) || l[1].includes('..'))) throw new Error('liste de fichiers refusée');
  const neuf = path.join(maj, 'neuf');
  await rm(neuf, { recursive: true, force: true });
  let fait = 0;
  const reste = liste.slice(),
    un = async ([h, f]) => {
      let corps = null;
      for (const s of sources) if (!corps && empreinte((corps = await readFile(path.join(s, f)).catch(() => Buffer.alloc(0)))) !== h) corps = null;
      for (let k = 0; !corps; k++)
        try {
          corps = Buffer.from(await (await demande(v + '/' + f, 30000)).arrayBuffer());
          if (empreinte(corps) !== h) throw new Error(f + ' : fichier abîmé');
        } catch (e) {
          corps = null;
          if (k >= 2) throw e;
        }
      await mkdir(path.dirname(path.join(neuf, f)), { recursive: true });
      await writeFile(path.join(neuf, f), corps);
      avance(++fait / liste.length);
    };
  await Promise.all(Array.from({ length: 8 }, async () => { for (let l; (l = reste.shift()); ) await un(l); })); // prettier-ignore
  const dossier = path.join(maj, String(v));
  await rename(neuf, dossier);
  for (const d of await readdir(maj)) if (d !== String(v)) await rm(path.join(maj, d), { recursive: true, force: true }).catch(() => {});
  return { version: v, dossier };
}

module.exports = { installee, telecharge };
