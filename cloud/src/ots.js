import crypto from 'node:crypto';

/**
 * OpenTimestamps (.ots v1) client en parser in pure JavaScript (gratis kalenders).
 *
 * Bestandsformaat:
 * - Magic header (31 bytes): \x00OpenTimestamps\x00\x00Proof\x00\xbf\x89\xe2\xe8\x84\xe8\x92\x94
 * - Major version (varuint): 0x01
 * - File hash op tag: 0x08 (SHA-256)
 * - 32-byte digest (de RFC 6962 Merkle-root)
 * - Timestamp-boom (operaties + attestations)
 */
export const OTS_MAGIC = Buffer.from(
  '004f70656e54696d657374616d7073000050726f6f6600bf89e2e884e89294',
  'hex'
);
export const OTS_VERSION = 0x01;
export const OP_SHA1 = 0x02;
export const OP_RIPEMD160 = 0x03;
export const OP_SHA256 = 0x08;
export const OP_APPEND = 0xf0;
export const OP_PREPEND = 0xf1;
export const OP_REVERSE = 0xf2;
export const OP_HEXLIFY = 0xf3;
export const TAG_FORK = 0xff;
export const TAG_ATTESTATION = 0x00;

export const ATTESTATION_PENDING = '83dfe30d2ef90c8e';
export const ATTESTATION_BITCOIN = '0588960d73d71901';

export const STANDAARD_KALENDERS = [
  'https://a.pool.opentimestamps.org',
  'https://b.pool.opentimestamps.org',
  'https://alice.btc.calendar.opentimestamps.org'
];

function readVarUint(buf, offset) {
  let value = 0;
  let shift = 0;
  let pos = offset;
  while (pos < buf.length) {
    const byte = buf[pos++];
    value |= (byte & 0x7f) << shift;
    if ((byte & 0x80) === 0) {
      return { value, next: pos };
    }
    shift += 7;
    if (shift > 49) throw new Error('Ongeldige varuint in .ots-bestand');
  }
  throw new Error('Onverwacht einde van .ots-bestand bij varuint');
}

function readVarBytes(buf, offset) {
  const { value: len, next } = readVarUint(buf, offset);
  if (next + len > buf.length) {
    throw new Error('Onverwacht einde van .ots-bestand bij varbytes');
  }
  return { bytes: buf.subarray(next, next + len), next: next + len };
}

function applyOp(op, msg, arg) {
  if (op === OP_APPEND) return Buffer.concat([msg, arg]);
  if (op === OP_PREPEND) return Buffer.concat([arg, msg]);
  if (op === OP_SHA256) return crypto.createHash('sha256').update(msg).digest();
  if (op === OP_SHA1) return crypto.createHash('sha1').update(msg).digest();
  if (op === OP_RIPEMD160) return crypto.createHash('ripemd160').update(msg).digest();
  if (op === OP_REVERSE) return Buffer.from(msg).reverse();
  if (op === OP_HEXLIFY) return Buffer.from(msg.toString('hex'), 'ascii');
  throw new Error(`Onbekende OTS-operatie: 0x${op.toString(16)}`);
}

/**
 * Bouwt een standaard .ots v1-bestand uit een 32-byte SHA-256 digest (hex) en de ruwe kalenderrespons.
 */
export function bouwOtsBestand(rootHex, calendarResponseBytes) {
  const digest = Buffer.from(rootHex, 'hex');
  if (digest.length !== 32) {
    throw new Error('Merkle-root moet 32 bytes (64 hex-tekens) zijn.');
  }
  const body = Buffer.isBuffer(calendarResponseBytes)
    ? calendarResponseBytes
    : Buffer.from(calendarResponseBytes);
  return Buffer.concat([OTS_MAGIC, Buffer.from([OTS_VERSION, OP_SHA256]), digest, body]);
}

/**
 * Parseert een .ots v1-bestand en haalt alle openstaande (Pending) en bevestigde (Bitcoin) attestations op,
 * inclusief het exacte commitment (hex) en de byte-offset om een pending attestation te kunnen upgraden.
 */
export function parseOtsBestand(otsBytes) {
  const buf = Buffer.isBuffer(otsBytes) ? otsBytes : Buffer.from(otsBytes);
  if (buf.length < OTS_MAGIC.length + 34) {
    throw new Error('Ongeldig of te kort .ots-bestand.');
  }
  if (!buf.subarray(0, OTS_MAGIC.length).equals(OTS_MAGIC)) {
    throw new Error('Ongeldige OpenTimestamps magic header.');
  }
  let pos = OTS_MAGIC.length;
  const { value: version, next: afterVer } = readVarUint(buf, pos);
  if (version !== OTS_VERSION) {
    throw new Error(`Niet-ondersteunde OTS-versie: ${version}`);
  }
  pos = afterVer;
  const hashOp = buf[pos++];
  if (hashOp !== OP_SHA256) {
    throw new Error(`Verwachte SHA-256 hash-op (0x08), kreeg 0x${hashOp.toString(16)}`);
  }
  const digest = buf.subarray(pos, pos + 32);
  pos += 32;

  const pending = [];
  const bitcoin = [];

  function walk(offset, currentMsg) {
    let p = offset;
    while (p < buf.length) {
      const tag = buf[p];
      if (tag === TAG_FORK) {
        p = walk(p + 1, currentMsg);
        continue;
      }
      if (tag === TAG_ATTESTATION) {
        const startOffset = p;
        p += 1;
        if (p + 8 > buf.length) throw new Error('Onvolledige attestation tag');
        const attTag = buf.subarray(p, p + 8).toString('hex');
        p += 8;
        const { bytes: payload, next } = readVarBytes(buf, p);
        const endOffset = next;

        if (attTag === ATTESTATION_PENDING) {
          const { bytes: uriBytes } = readVarBytes(payload, 0);
          pending.push({
            kalenderUrl: uriBytes.toString('utf8'),
            commitmentHex: currentMsg.toString('hex'),
            startOffset,
            endOffset
          });
        } else if (attTag === ATTESTATION_BITCOIN) {
          const { value: blok } = readVarUint(payload, 0);
          bitcoin.push({
            bitcoinBlok: blok,
            commitmentHex: currentMsg.toString('hex')
          });
        }
        return endOffset;
      }

      p += 1;
      if (tag === OP_APPEND || tag === OP_PREPEND) {
        const { bytes: arg, next } = readVarBytes(buf, p);
        p = next;
        currentMsg = applyOp(tag, currentMsg, arg);
      } else {
        currentMsg = applyOp(tag, currentMsg);
      }
    }
    return p;
  }

  walk(pos, digest);
  return {
    rootHex: digest.toString('hex'),
    pending,
    bitcoin
  };
}

/**
 * Dient een SHA-256 Merkle-root (64 hex-tekens) in bij de eerste bereikbare gratis OTS-kalender.
 */
export async function dienRootInBijKalender(
  rootHex,
  { kalenders = STANDAARD_KALENDERS, fetchFn = fetch } = {}
) {
  const digestBytes = Buffer.from(rootHex, 'hex');
  if (digestBytes.length !== 32) {
    throw new Error('Ongeldige Merkle-root voor OpenTimestamps.');
  }

  const fouten = [];
  for (const kalender of kalenders) {
    try {
      const resp = await fetchFn(`${kalender.replace(/\/$/, '')}/digest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/vnd.opentimestamps.v1',
          'User-Agent': 'greenbanaanas-mcp/0.1'
        },
        body: digestBytes
      });
      if (!resp.ok) {
        fouten.push(`${kalender}: HTTP ${resp.status}`);
        continue;
      }
      const raw = Buffer.from(await resp.arrayBuffer());
      if (raw.length === 0) {
        fouten.push(`${kalender}: lege respons`);
        continue;
      }
      const otsBytes = bouwOtsBestand(rootHex, raw);
      const parsed = parseOtsBestand(otsBytes);
      return {
        kalenderUrl: parsed.pending[0]?.kalenderUrl || kalender,
        otsHex: otsBytes.toString('hex'),
        status: parsed.bitcoin.length > 0 ? 'bevestigd' : 'in_afwachting',
        bitcoinBlok: parsed.bitcoin[0]?.bitcoinBlok ?? null
      };
    } catch (err) {
      fouten.push(`${kalender}: ${err.message}`);
    }
  }

  throw new Error(`Geen OpenTimestamps-kalender bereikbaar: ${fouten.join('; ')}`);
}

/**
 * Probeert een openstaand .ots-bewijs bij te werken via GET <kalender>/timestamp/<commitment>.
 * Geeft { geupgrade: true, otsHex, bitcoinBlok } terug zodra de Bitcoin-bevestiging beschikbaar is.
 */
export async function upgradeOtsBewijs(otsHex, { fetchFn = fetch } = {}) {
  const buf = Buffer.from(otsHex, 'hex');
  const parsed = parseOtsBestand(buf);
  if (parsed.bitcoin.length > 0) {
    return {
      geupgrade: false,
      status: 'bevestigd',
      bitcoinBlok: parsed.bitcoin[0].bitcoinBlok,
      otsHex
    };
  }

  for (const p of parsed.pending) {
    const base = p.kalenderUrl.replace(/\/$/, '');
    try {
      const resp = await fetchFn(`${base}/timestamp/${p.commitmentHex}`, {
        method: 'GET',
        headers: {
          Accept: 'application/vnd.opentimestamps.v1',
          'User-Agent': 'greenbanaanas-mcp/0.1'
        }
      });
      if (!resp.ok) continue;
      const upgradeBytes = Buffer.from(await resp.arrayBuffer());
      if (upgradeBytes.length === 0) continue;

      // Vervang de pending-attestation op [startOffset..endOffset] door het volledige pad naar het Bitcoin-blok.
      const nieuwOts = Buffer.concat([
        buf.subarray(0, p.startOffset),
        upgradeBytes,
        buf.subarray(p.endOffset)
      ]);
      const nieuwParsed = parseOtsBestand(nieuwOts);
      if (nieuwParsed.bitcoin.length > 0) {
        return {
          geupgrade: true,
          status: 'bevestigd',
          bitcoinBlok: nieuwParsed.bitcoin[0].bitcoinBlok,
          otsHex: nieuwOts.toString('hex')
        };
      }
    } catch {
      // Probeer eventuele volgende pending attestation
    }
  }

  return {
    geupgrade: false,
    status: 'in_afwachting',
    bitcoinBlok: null,
    otsHex
  };
}
