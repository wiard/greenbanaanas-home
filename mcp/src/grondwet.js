import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  haalNamespaceTransities,
  keurWorld,
  valideerEnHashWorld,
  vindTransitieInWorldOfGrondwet
} from '../../core/grondwet.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '..', '..');
export const STANDAARD_GRONDWET_PAD = path.join(REPO_ROOT, 'site', 'worlds', 'grondwet.json');
export const STANDAARD_IRIDIUM_PAD = path.join(REPO_ROOT, 'site', 'worlds', 'iridium.json');

export { haalNamespaceTransities, keurWorld, valideerEnHashWorld, vindTransitieInWorldOfGrondwet };

/**
 * Leest grondwet.json en het World-bestand, voert de keuring uit en berekent de World-hash.
 * Gooit een fout als de keuring faalt zodat de server weigert te starten.
 */
export function laadEnKeurWorld({
  grondwetPad = STANDAARD_GRONDWET_PAD,
  worldPad = STANDAARD_IRIDIUM_PAD
} = {}) {
  const grondwet = JSON.parse(fs.readFileSync(grondwetPad, 'utf8'));
  const world = JSON.parse(fs.readFileSync(worldPad, 'utf8'));
  return valideerEnHashWorld(world, grondwet, worldPad);
}
