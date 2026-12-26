import grondwet from '../../site/worlds/grondwet.json' with { type: 'json' };
import iridiumWorld from '../../site/worlds/iridium.json' with { type: 'json' };
import wifiWorld from '../../site/worlds/wifi.json' with { type: 'json' };
import teslaWorld from '../../site/worlds/tesla.json' with { type: 'json' };
import bitmapWorld from '../../site/worlds/bitmap.json' with { type: 'json' };
import { haalNamespaceTransities, valideerEnHashWorld } from '../../core/grondwet.js';

/** Keurt elke gebundelde World bij het laden; een afkeuring stopt de Worker. */
export function laadWorld(world, bestandsnaam) {
  try {
    return valideerEnHashWorld(world, grondwet, bestandsnaam);
  } catch (error) {
    throw new Error(`World-bestand '${bestandsnaam}' kon niet worden geladen: ${error.message}`);
  }
}

export const WORLDS = [
  laadWorld(iridiumWorld, 'site/worlds/iridium.json'),
  laadWorld(wifiWorld, 'site/worlds/wifi.json'),
  laadWorld(teslaWorld, 'site/worlds/tesla.json'),
  laadWorld(bitmapWorld, 'site/worlds/bitmap.json')
];
const gevalideerd = WORLDS[0];

export const VERWACHTE_IRIDIUM_HASH =
  '4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76';

export const GRONDWET = gevalideerd.grondwet;
export const GRONDWET_HASH = gevalideerd.grondwetHash;
export const NAMESPACE_TRANSITIES = haalNamespaceTransities(GRONDWET);
export const WORLD = gevalideerd.world;
export const WORLD_HASH = gevalideerd.worldHash;
