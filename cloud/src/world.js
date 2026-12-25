import grondwet from '../../site/worlds/grondwet.json' with { type: 'json' };
import iridiumWorld from '../../site/worlds/iridium.json' with { type: 'json' };
import { haalNamespaceTransities, valideerEnHashWorld } from '../../core/grondwet.js';

/**
 * Keurt iridium.json direct bij het laden van de Worker tegen grondwet.json.
 * Als de keuring faalt, gooit deze module een fout en weigert de Worker te starten.
 */
const gevalideerd = valideerEnHashWorld(iridiumWorld, grondwet, 'site/worlds/iridium.json');

export const VERWACHTE_IRIDIUM_HASH =
  '4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76';

export const GRONDWET = gevalideerd.grondwet;
export const GRONDWET_HASH = gevalideerd.grondwetHash;
export const NAMESPACE_TRANSITIES = haalNamespaceTransities(GRONDWET);
export const WORLD = gevalideerd.world;
export const WORLD_HASH = gevalideerd.worldHash;
