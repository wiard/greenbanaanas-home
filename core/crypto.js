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
 * Hash van grondwet.json volgens exact dezelfde canonieke JSON + SHA-256-regel.
 */
export function hashGrondwet(grondwet) {
  const canonical = canonicalize(grondwet);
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
 * Decodeert standaard base64 of base64url naar een Uint8Array.
 * Geeft null terug bij ongeldige tekens of lengte.
 */
export function decodeBase64Bytes(input) {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  const normalized = trimmed.replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalized)) return null;
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  const buf = Buffer.from(padded, 'base64');
  // Controleer op round-trip (sluit vuile trailing bits/tekens uit)
  const reEncoded = buf.toString('base64').replace(/=+$/, '');
  if (reEncoded !== normalized.replace(/=+$/, '')) return null;
  return new Uint8Array(buf);
}

/**
 * SHA-256-vingerafdruk (hex) van een ruwe 32-byte Ed25519 publieke sleutel (base64 of bytes).
 */
export function hashPubliekeSleutel(publicKeyBase64OrBytes) {
  const bytes =
    typeof publicKeyBase64OrBytes === 'string'
      ? decodeBase64Bytes(publicKeyBase64OrBytes)
      : publicKeyBase64OrBytes instanceof Uint8Array
        ? publicKeyBase64OrBytes
        : null;
  if (!bytes || bytes.length !== 32) {
    throw new Error('Ongeldige Ed25519 publieke sleutel: verwacht exact 32 bytes.');
  }
  return sha256Hex(Buffer.from(bytes));
}

/**
 * Bouwt de canonieke JSON-string waarover The Wanderer (BANANA-0001) een Ed25519-handtekening zet.
 * Sleutels alfabetisch gesorteerd, geen witruimte, directe UTF-8.
 */
export function maakCanoniekeAanroep({
  namespace,
  avatar,
  world,
  worldHash,
  transitie,
  rol,
  notitie = '',
  tijdstip,
  nonce
}) {
  const payload = {
    avatar: String(avatar),
    namespace: String(namespace),
    notitie: String(notitie ?? ''),
    rol: String(rol),
    transitie: String(transitie),
    world: String(world),
    worldHash: String(worldHash)
  };
  if (tijdstip !== undefined && tijdstip !== null && String(tijdstip) !== '') {
    payload.tijdstip = String(tijdstip);
  }
  if (nonce !== undefined && nonce !== null && String(nonce) !== '') {
    payload.nonce = String(nonce);
  }
  return canonicalize(payload);
}

/**
 * Verifieert een Ed25519-handtekening (base64, 64 bytes) over een UTF-8-bericht of byte-array
 * met een ruwe 32-byte Ed25519 publieke sleutel (base64).
 */
export async function verifieerEd25519Handtekening({
  bericht,
  handtekeningBase64,
  publiekeSleutelBase64
}) {
  try {
    const pubBytes = decodeBase64Bytes(publiekeSleutelBase64);
    const sigBytes = decodeBase64Bytes(handtekeningBase64);
    if (!pubBytes || pubBytes.length !== 32 || !sigBytes || sigBytes.length !== 64) {
      return false;
    }
    const msgBytes =
      typeof bericht === 'string'
        ? new TextEncoder().encode(bericht)
        : bericht instanceof Uint8Array
          ? bericht
          : null;
    if (!msgBytes) return false;

    const cryptoKey = await globalThis.crypto.subtle.importKey(
      'raw',
      pubBytes,
      { name: 'Ed25519' },
      false,
      ['verify']
    );
    return await globalThis.crypto.subtle.verify('Ed25519', cryptoKey, sigBytes, msgBytes);
  } catch {
    return false;
  }
}

/**
 * Verifieert alle bladen, ketenverwijzingen (vorigeHash) en RFC 6962 Merkle-root.
 * Bladen zonder grondwetHash (van vóór grondwetHash) blijven geldig en worden
 * eerlijk gerapporteerd in grondwetStatus.
 */
export function verifieerDagboek(bladen, verwachteRoot = null) {
  const fouten = [];
  const berekendeBladHashes = [];
  const grondwetStatus = [];
  let aantalZonderGrondwetHash = 0;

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

    if (blad.grondwetHash === undefined || blad.grondwetHash === null || blad.grondwetHash === '') {
      aantalZonderGrondwetHash += 1;
      grondwetStatus.push({
        volgnummer: verwachtVolgnummer,
        heeftGrondwetHash: false,
        grondwetHash: null,
        label: 'van vóór grondwetHash'
      });
    } else {
      const gh = String(blad.grondwetHash);
      grondwetStatus.push({
        volgnummer: verwachtVolgnummer,
        heeftGrondwetHash: true,
        grondwetHash: gh,
        label: gh.slice(0, 12)
      });
      if (!/^[0-9a-f]{64}$/.test(gh)) {
        fouten.push({
          volgnummer: verwachtVolgnummer,
          index: i,
          type: 'grondwetHash',
          bericht: `Blad #${verwachtVolgnummer} heeft een ongeldige grondwetHash '${gh}'.`
        });
      }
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
    aantalZonderGrondwetHash,
    grondwetStatus,
    berekendeRoot,
    berekendeBladHashes,
    fouten
  };
}
