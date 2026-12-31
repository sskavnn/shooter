/* Fait dist/FPS-installer.exe à partir de dist/win-unpacked, avec le makensis fourni à electron-builder
   (ou celui du système). */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
const cherche = (d, nom) => {
  if (!existsSync(d)) return null;
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const f = join(d, e.name);
    if (e.isDirectory()) {
      const t = cherche(f, nom);
      if (t) return t;
    } else if (e.name === nom && (process.platform === 'win32' || f.includes(process.platform === 'darwin' ? 'mac' : 'linux'))) return f;
  }
  return null;
};
const cache = process.env.ELECTRON_BUILDER_CACHE || join(homedir(), process.platform === 'win32' ? 'AppData/Local/electron-builder/Cache' : '.cache/electron-builder'),
  makensis = cherche(cache, process.platform === 'win32' ? 'makensis.exe' : 'makensis') || 'makensis';
// NSISDIR : les fichiers d'appoint, à côté du programme téléchargé
const env = { ...process.env };
if (makensis !== 'makensis') env.NSISDIR = dirname(makensis).replace(/[\\/](linux|mac|Bin)$/, '');
execFileSync(makensis, ['-V2', '-INPUTCHARSET', 'UTF8', join(ici, 'installeur.nsi')], { stdio: 'inherit', env });
