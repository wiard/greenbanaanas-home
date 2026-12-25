import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashWorld } from './crypto.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '..', '..');
export const STANDAARD_GRONDWET_PAD = path.join(REPO_ROOT, 'site', 'worlds', 'grondwet.json');
export const STANDAARD_IRIDIUM_PAD = path.join(REPO_ROOT, 'site', 'worlds', 'iridium.json');

/**
 * Keurt een World-object aan de zeven regels uit grondwet.json en de veldeisen uit schema.md.
 */
export function keurWorld(world, grondwet) {
  const fouten = [];
  const w = world && typeof world === 'object' ? world : {};
  const rollen = Array.isArray(w.rollen) ? w.rollen : [];
  const transities = Array.isArray(w.transities) ? w.transities : [];
  const roleIds = new Set(rollen.map((r) => String(r?.id || '').trim()).filter(Boolean));

  for (const regel of grondwet.regels) {
    if (regel.type === 'raakt_niveau') {
      for (const t of transities) {
        const raakt = Array.isArray(t?.raakt) ? t.raakt : [];
        if (raakt.includes(regel.raakt) && !regel.toegestaneNiveaus.includes(t?.niveau)) {
          fouten.push(
            `Regel ${regel.nummer} (${regel.id}): transitie .${t?.id || '?'}() raakt '${regel.raakt}' maar heeft niveau '${t?.niveau}' (minimaal ${regel.minimaalNiveau}).`
          );
        }
      }
    } else if (regel.type === 'reden_verplicht') {
      for (const t of transities) {
        const reden = String(t?.reden || '').trim();
        if (regel.niveaus.includes(t?.niveau) && !reden) {
          fouten.push(
            `Regel ${regel.nummer} (${regel.id}): transitie .${t?.id || '?'}() heeft niveau ${t?.niveau} zonder reden.`
          );
        }
      }
    } else if (regel.type === 'rollen_en_transities') {
      if (transities.length < (regel.minimaalTransities || 1)) {
        fouten.push(`Regel ${regel.nummer} (${regel.id}): World heeft geen transities.`);
      }
      for (const t of transities) {
        const tRollen = Array.isArray(t?.rollen) ? t.rollen : [];
        const onbekend = tRollen.filter((r) => !roleIds.has(r));
        if (onbekend.length > 0) {
          fouten.push(
            `Regel ${regel.nummer} (${regel.id}): transitie .${t?.id || '?'}() gebruikt onbekende rol(len): ${onbekend.join(', ')}.`
          );
        }
      }
    } else if (regel.type === 'grondwet_intact') {
      const vereist = regel.vereisteGrondwet || 'greenbanaanas/grondwet/1';
      const allowedWorld = new Set(grondwet.toegestaneVelden.world);
      const allowedRol = new Set(grondwet.toegestaneVelden.rol);
      const allowedTrans = new Set(grondwet.toegestaneVelden.transitie);
      const verboden = new Set(grondwet.verbodenVelden || []);

      if (w.grondwet !== vereist) {
        fouten.push(
          `Regel ${regel.nummer} (${regel.id}): grondwet is '${String(w.grondwet)}' in plaats van '${vereist}'.`
        );
      }
      const extraWorld = Object.keys(w).filter((k) => verboden.has(k) || !allowedWorld.has(k));
      if (extraWorld.length > 0) {
        fouten.push(
          `Regel ${regel.nummer} (${regel.id}): niet-toegestane velden op World: ${extraWorld.join(', ')}.`
        );
      }
      for (const r of rollen) {
        if (!r || typeof r !== 'object') continue;
        const extra = Object.keys(r).filter((k) => verboden.has(k) || !allowedRol.has(k));
        if (extra.length > 0) {
          fouten.push(
            `Regel ${regel.nummer} (${regel.id}): niet-toegestane velden op rol '${r.id || '?'}': ${extra.join(', ')}.`
          );
        }
      }
      for (const t of transities) {
        if (!t || typeof t !== 'object') continue;
        const extra = Object.keys(t).filter((k) => verboden.has(k) || !allowedTrans.has(k));
        if (extra.length > 0) {
          fouten.push(
            `Regel ${regel.nummer} (${regel.id}): niet-toegestane velden op transitie .${t.id || '?'}(): ${extra.join(', ')}.`
          );
        }
      }
    }
  }

  // Basisformaat volgens schema.md
  if (w.pact !== 'world/0.1') fouten.push(`Veld 'pact' moet 'world/0.1' zijn.`);
  if (w.namespace !== grondwet.namespace) fouten.push(`Veld 'namespace' moet '${grondwet.namespace}' zijn.`);
  if (!/^[a-z0-9]+$/.test(String(w.id || ''))) fouten.push(`Ongeldige World-id '${w.id}'.`);
  if (!String(w.naam || '').trim()) fouten.push(`Veld 'naam' is verplicht.`);
  if (!grondwet.districten.includes(w.district)) fouten.push(`Onbekend district '${w.district}'.`);

  for (const t of transities) {
    if (!/^[a-z][a-zA-Z0-9]*$/.test(String(t?.id || ''))) {
      fouten.push(`Ongeldige transitie-id '${t?.id}' (verwacht camelCase).`);
    }
    if (!grondwet.niveaus.includes(t?.niveau)) {
      fouten.push(`Ongeldig niveau '${t?.niveau}' op transitie .${t?.id || '?'}().`);
    }
  }

  return {
    geslaagd: fouten.length === 0,
    fouten
  };
}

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
  const keuring = keurWorld(world, grondwet);

  if (!keuring.geslaagd) {
    throw new Error(
      `World '${world?.id || worldPad}' is afgekeurd door de grondwet en de server start niet:\n- ` +
        keuring.fouten.join('\n- ')
    );
  }

  const worldHash = hashWorld(world);
  return { grondwet, world, worldHash };
}
