import { StudioEngine, STANDAARD_PUBLICATIE_PAD } from './dagboek.js';

const uitvoerPad = process.argv[2] || STANDAARD_PUBLICATIE_PAD;

try {
  const engine = new StudioEngine();
  const gepubliceerd = engine.publiceer(uitvoerPad);
  console.log(`Dagboek gepubliceerd naar ${uitvoerPad}`);
  console.log(`  World:       ${gepubliceerd.namespace}::${gepubliceerd.world} (${gepubliceerd.worldHash.slice(0, 12)})`);
  console.log(`  Bladen:      ${gepubliceerd.aantalBladen}`);
  console.log(`  Merkle-root: ${gepubliceerd.merkleRoot}`);
} catch (err) {
  console.error('Publiceren mislukt:', err.message);
  process.exit(1);
}
