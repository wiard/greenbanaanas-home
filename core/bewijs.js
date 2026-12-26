import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { hashBlad, rfc6962NodeHash } from './crypto.js';
import { maakBewijsMet, controleerBewijsMet } from '../site/bewijs-pad.js';

// Hex-hashes, nulgebaseerde index; zusterhashes van blad naar root.
export const maakBewijs = (hashes, index) => maakBewijsMet(hashes, index, rfc6962NodeHash);
export const controleerBewijs = (hash, index, aantal, bewijs, root) =>
  controleerBewijsMet(hash, index, aantal, bewijs, root, rfc6962NodeHash);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [, , bestand, nummer] = process.argv;
    if (process.argv.length !== 4 || !/^[1-9][0-9]*$/.test(nummer || '')) {
      throw new Error('Gebruik: node core/bewijs.js <dagboek.json> <volgnummer>');
    }
    const dagboek = JSON.parse(await readFile(bestand, 'utf8'));
    const index = dagboek.bladen.findIndex((b) => b.volgnummer === Number(nummer));
    const hashes = dagboek.bladen.map(hashBlad);
    const bewijs = await maakBewijs(hashes, index);
    console.log(JSON.stringify({ blad: dagboek.bladen[index], bladhash: hashes[index], index,
      aantal: hashes.length, bewijs, root: dagboek.merkleRoot,
      geldig: await controleerBewijs(hashes[index], index, hashes.length, bewijs, dagboek.merkleRoot)
    }, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
