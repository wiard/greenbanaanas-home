import { decodeBase64Bytes, hashPubliekeSleutel } from '../../core/crypto.js';

export const WANDERER_AVATAR_ID = 'BANANA-0001';
export const WANDERER_PASSPORT_URL = 'https://wanderer.greenbanaanas.com/agents/001.json';
export const DEFAULT_PASSPORT_CACHE_TTL_SECONDS = 600;

/**
 * Haalt het openbare paspoort van The Wanderer (BANANA-0001) op en valideert de 32-byte Ed25519 publieke sleutel.
 * De cloud kent nooit een privésleutel — uitsluitend deze openbare sleutel en haar SHA-256-hash.
 */
export async function haalWandererSleutelUitBron({
  url = WANDERER_PASSPORT_URL,
  fetchFn = fetch
} = {}) {
  const resp = await fetchFn(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'User-Agent': 'greenbanaanas-mcp/0.2'
    }
  });
  if (!resp.ok) {
    throw new Error(`Ophalen van ${url} mislukt (HTTP ${resp.status}).`);
  }

  let data;
  try {
    data = await resp.json();
  } catch {
    throw new Error(`Ongeldige JSON in paspoort ${url}.`);
  }

  if (data?.name !== WANDERER_AVATAR_ID) {
    throw new Error(`Paspoort op ${url} hoort niet bij ${WANDERER_AVATAR_ID}.`);
  }

  const publiekeSleutelB64 = String(data?.publicKey || '').trim();
  const rawBytes = decodeBase64Bytes(publiekeSleutelB64);
  if (!rawBytes || rawBytes.length !== 32) {
    throw new Error(`Ongeldige Ed25519 publieke sleutel in paspoort ${url}.`);
  }

  const publiekeSleutelHash = hashPubliekeSleutel(rawBytes);

  return {
    avatarId: WANDERER_AVATAR_ID,
    bronUrl: url,
    publiekeSleutelB64,
    publiekeSleutelHash
  };
}
