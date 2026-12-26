/** RFC 6962 PATH, met een ingespoten (synchrone of asynchrone) knoophash. */
const isHash = (h) => typeof h === 'string' && /^[0-9a-f]{64}$/.test(h);
const positieGeldig = (index, aantal) => Number.isSafeInteger(aantal) && aantal > 0 &&
  Number.isSafeInteger(index) && index >= 0 && index < aantal;
function splits(n) {
  let k = 1;
  while (k * 2 < n) k *= 2;
  return k;
}

export async function maakBewijsMet(bladhashes, index, knoop) {
  if (!Array.isArray(bladhashes) || !positieGeldig(index, bladhashes.length) || !bladhashes.every(isHash)) {
    throw new TypeError('Verwacht SHA-256-bladhashes en een geldige nulgebaseerde index.');
  }
  async function root(hashes) {
    if (hashes.length === 1) return hashes[0];
    const k = splits(hashes.length);
    return knoop(await root(hashes.slice(0, k)), await root(hashes.slice(k)));
  }
  async function pad(hashes, i) {
    if (hashes.length === 1) return [];
    const k = splits(hashes.length);
    return i < k
      ? [...await pad(hashes.slice(0, k), i), await root(hashes.slice(k))]
      : [...await pad(hashes.slice(k), i - k), await root(hashes.slice(0, k))];
  }
  return pad(bladhashes, index);
}

export async function controleerBewijsMet(bladhash, index, aantal, bewijs, root, knoop) {
  if (!positieGeldig(index, aantal) || !isHash(bladhash) || !isHash(root) ||
      !Array.isArray(bewijs) || !bewijs.every(isHash)) return false;
  let cursor = 0;
  async function herstel(i, n) {
    if (n === 1) return bladhash;
    const k = splits(n);
    const links = i < k;
    const kind = await herstel(links ? i : i - k, links ? k : n - k);
    if (cursor >= bewijs.length) throw new Error('Bewijs te kort');
    const zus = bewijs[cursor++];
    return links ? knoop(kind, zus) : knoop(zus, kind);
  }
  try {
    return await herstel(index, aantal) === root && cursor === bewijs.length;
  } catch {
    return false;
  }
}
