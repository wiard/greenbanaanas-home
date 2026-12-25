import crypto from 'node:crypto';

/**
 * Canonieke JSON conform site/worlds/schema.md:
 * - Object-sleutels alfabetisch gesorteerd (Unicode-/ASCII-codepuntvolgorde)
 * - Arrays behouden hun volgorde
 * - Geen witruimte tussen tokens
 * - UTF-8 zonder onnodige \uXXXX-escapes (standaard JSON.stringify)
 * - undefined-sleutels worden weggelaten
 */
export function canonicalize(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalize).join(',') + ']';
  }
  const keys = Object.keys(value)
    .filter((k) => value[k] !== undefined)
    .sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalize(value[k])).join(',') + '}';
}

export function sha256Buffer(data) {
  return crypto.createHash('sha256').update(data).digest();
}

export function sha256Hex(data) {
  return sha256Buffer(data).toString('hex');
}

/**
 * Hash van een World-bestand conform site/worlds/schema.md:
 * SHA-256 over de UTF-8-bytes van de canonieke JSON.
 */
export function hashWorld(world) {
  const canonical = canonicalize(world);
  return sha256Hex(Buffer.from(canonical, 'utf8'));
}

/**
 * RFC 6962 sectie 2.1:
 * MTH({d(0)}) = SHA-256(0x00 || d(0))
 */
export function rfc6962LeafHashBuffer(data) {
  const bytes = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
  return sha256Buffer(Buffer.concat([Buffer.from([0x00]), bytes]));
}

export function rfc6962LeafHash(data) {
  return rfc6962LeafHashBuffer(data).toString('hex');
}

/**
 * RFC 6962 sectie 2.1:
 * Knooppunt = SHA-256(0x01 || links || rechts)
 */
export function rfc6962NodeHashBuffer(left, right) {
  const l = Buffer.isBuffer(left) ? left : Buffer.from(left, 'hex');
  const r = Buffer.isBuffer(right) ? right : Buffer.from(right, 'hex');
  return sha256Buffer(Buffer.concat([Buffer.from([0x01]), l, r]));
}

export function rfc6962NodeHash(left, right) {
  return rfc6962NodeHashBuffer(left, right).toString('hex');
}

/**
 * Grootste macht van 2 strikt kleiner dan n (voor n >= 2).
 */
export function grootsteMachtVan2KleinerDan(n) {
  let k = 1;
  while (k * 2 < n) {
    k *= 2;
  }
  return k;
}

/**
 * RFC 6962 sectie 2.1 Merkle Tree Hash (MTH) over een lijst van bladhashes (hex of Buffer).
 * - n == 0: SHA-256("") = e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
 * - n == 1: bladhash[0]
 * - n > 1:  SHA-256(0x01 || MTH(D[0:k]) || MTH(D[k:n])) met k = grootste macht van 2 < n
 */
export function rfc6962MerkleRoot(leafHashes) {
  const bufs = leafHashes.map((h) => (Buffer.isBuffer(h) ? h : Buffer.from(h, 'hex')));
  return mthFromBuffers(bufs).toString('hex');
}

function mthFromBuffers(bufs) {
  const n = bufs.length;
  if (n === 0) {
    return sha256Buffer(Buffer.alloc(0));
  }
  if (n === 1) {
    return bufs[0];
  }
  const k = grootsteMachtVan2KleinerDan(n);
  const left = mthFromBuffers(bufs.slice(0, k));
  const right = mthFromBuffers(bufs.slice(k));
  return rfc6962NodeHashBuffer(left, right);
}

/**
 * Bladhash van een dagboekblad volgens RFC 6962:
 * SHA-256(0x00 || UTF-8(canonicalize(blad zonder veld 'hash')))
 */
export function hashBlad(blad) {
  const zonderHash = { ...blad };
  delete zonderHash.hash;
  const canonical = canonicalize(zonderHash);
  return rfc6962LeafHash(Buffer.from(canonical, 'utf8'));
}

/**
 * Verifieert alle bladen, ketenverwijzingen (vorigeHash) en RFC 6962 Merkle-root.
 */
export function verifieerDagboek(bladen, verwachteRoot = null) {
  const fouten = [];
  const berekendeBladHashes = [];

  for (let i = 0; i < bladen.length; i++) {
    const blad = bladen[i];
    const verwachtVolgnummer = i + 1;

    if (blad.volgnummer !== verwachtVolgnummer) {
      fouten.push({
        volgnummer: blad.volgnummer ?? verwachtVolgnummer,
        index: i,
        type: 'volgnummer',
        bericht: `Blad op positie ${verwachtVolgnummer} heeft volgnummer ${blad.volgnummer}.`
      });
    }

    const verwachteVorige = i === 0 ? null : bladen[i - 1].hash;
    if (blad.vorigeHash !== verwachteVorige) {
      fouten.push({
        volgnummer: verwachtVolgnummer,
        index: i,
        type: 'vorigeHash',
        bericht: `Ketenbreuk bij blad #${verwachtVolgnummer}: vorigeHash komt niet overeen met blad #${verwachtVolgnummer - 1}.`
      });
    }

    const berekend = hashBlad(blad);
    berekendeBladHashes.push(berekend);
    if (blad.hash !== berekend) {
      fouten.push({
        volgnummer: verwachtVolgnummer,
        index: i,
        type: 'bladHash',
        bericht: `Blad #${verwachtVolgnummer} (${blad.transitie || 'onbekend'}) is gewijzigd: berekende hash ${berekend.slice(0, 12)} wijkt af van opgeslagen hash ${String(blad.hash || '').slice(0, 12)}.`
      });
    }
  }

  const berekendeRoot = rfc6962MerkleRoot(berekendeBladHashes);
  if (verwachteRoot !== null && berekendeRoot !== verwachteRoot) {
    fouten.push({
      volgnummer: null,
      index: -1,
      type: 'merkleRoot',
      bericht: `Merkle-root wijkt af: berekend ${berekendeRoot.slice(0, 12)}, gepubliceerd ${String(verwachteRoot).slice(0, 12)}.`
    });
  }

  return {
    geldig: fouten.length === 0,
    aantalBladen: bladen.length,
    berekendeRoot,
    berekendeBladHashes,
    fouten
  };
}
