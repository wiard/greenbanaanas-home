import { DurableObject } from 'cloudflare:workers';
import {
  hashBlad,
  maakCanoniekeAanroep,
  rfc6962MerkleRoot,
  verifieerEd25519Handtekening
} from '../../core/crypto.js';
import { vindTransitieInWorldOfGrondwet } from '../../core/grondwet.js';
import { PROEF_OMSCHRIJVINGEN, maakAanroep, sanitizeNotitie } from '../../core/proef.js';
import {
  DEFAULT_PASSPORT_CACHE_TTL_SECONDS,
  WANDERER_AVATAR_ID,
  WANDERER_PASSPORT_URL,
  haalWandererSleutelUitBron
} from './wanderer.js';
import { GRONDWET, GRONDWET_HASH, WORLDS } from './world.js';

/**
 * Durable Object met een eigen SQLite-database per gevalideerde World.
 * - Append-only dagboek (SQLite-triggers blokkeren elke UPDATE of DELETE op 'bladen').
 * - Avatars slaan uitsluitend de numerieke GitHub-id op (geen gebruikersnaam, geen e-mailadres).
 * - Wachtrij voor ASK-verzoeken, alleen goed te keuren door de eigenaar buiten MCP om.
 * - Rate limiting per avatar (uur- en daglimiet); limietweigeringen komen niet in het dagboek.
 * - OpenTimestamps-verankeringen met binair .ots-bewijs.
 */
export class StudioWorldDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // De naam zelf is niet op elke runtime beschikbaar; vergelijk de stabiele DO-id.
    const geladen = WORLDS.find(({ world }) =>
      ctx.id.equals(env.STUDIO_WORLD.idFromName(world.id))
    );
    if (!geladen) throw new Error('Onbekende World voor deze Durable Object-instantie.');
    this.world = geladen.world;
    this.worldHash = geladen.worldHash;
    this.sql = ctx.storage.sql;
    this.initSchema();
  }

  initSchema() {
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS avatars (
        github_id TEXT PRIMARY KEY,
        volgnummer INTEGER UNIQUE NOT NULL,
        avatar_id TEXT UNIQUE NOT NULL,
        aangemaakt_op TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS bladen (
        volgnummer INTEGER PRIMARY KEY AUTOINCREMENT,
        tijd TEXT NOT NULL,
        namespace TEXT NOT NULL,
        avatar TEXT NOT NULL,
        rol TEXT NOT NULL,
        world TEXT NOT NULL,
        world_hash TEXT NOT NULL,
        transitie TEXT NOT NULL,
        aanroep TEXT NOT NULL,
        niveau TEXT NOT NULL,
        uitkomst TEXT NOT NULL,
        modus TEXT NOT NULL,
        toelichting TEXT NOT NULL,
        vorige_hash TEXT,
        verzoek_id TEXT,
        hash TEXT NOT NULL
      );

      CREATE TRIGGER IF NOT EXISTS bladen_geen_update
      BEFORE UPDATE ON bladen
      BEGIN
        SELECT RAISE(ABORT, 'Dagboek is append-only: wijzigen van bladen is verboden');
      END;

      CREATE TRIGGER IF NOT EXISTS bladen_geen_delete
      BEFORE DELETE ON bladen
      BEGIN
        SELECT RAISE(ABORT, 'Dagboek is append-only: verwijderen van bladen is verboden');
      END;

      CREATE TABLE IF NOT EXISTS wachtrij (
        id TEXT PRIMARY KEY,
        aangemaakt_op TEXT NOT NULL,
        avatar TEXT NOT NULL,
        rol TEXT NOT NULL,
        transitie TEXT NOT NULL,
        notitie TEXT NOT NULL,
        status TEXT NOT NULL,
        beslist_op TEXT,
        beslist_door TEXT,
        afwijs_reden TEXT
      );

      CREATE TABLE IF NOT EXISTS rate_limits (
        avatar TEXT NOT NULL,
        venster_type TEXT NOT NULL,
        venster_sleutel TEXT NOT NULL,
        aantal INTEGER NOT NULL,
        PRIMARY KEY (avatar, venster_type, venster_sleutel)
      );

      CREATE TABLE IF NOT EXISTS verankeringen (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        root TEXT NOT NULL,
        aantal_bladen INTEGER NOT NULL,
        ingediend_op TEXT NOT NULL,
        status TEXT NOT NULL,
        bitcoin_blok INTEGER,
        kalender_url TEXT,
        ots_hex TEXT NOT NULL,
        bijgewerkt_op TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS gebruikte_nonces (
        nonce TEXT PRIMARY KEY,
        ontvangen_op INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS gebruikte_nonces_ontvangen_op
        ON gebruikte_nonces (ontvangen_op);

      CREATE TABLE IF NOT EXISTS publieke_sleutels (
        avatar_id TEXT PRIMARY KEY,
        bron_url TEXT NOT NULL,
        publieke_sleutel_b64 TEXT NOT NULL,
        publieke_sleutel_hash TEXT NOT NULL,
        opgehaald_op TEXT NOT NULL,
        verloopt_op TEXT NOT NULL
      );
    `);

    // Voeg optionele kolommen toe op bestaande databases zonder bestaande bladen te wijzigen.
    const bladenKolommen = this.sql
      .exec('PRAGMA table_info(bladen)')
      .toArray()
      .map((r) => r.name);
    if (!bladenKolommen.includes('publieke_sleutel_hash')) {
      this.sql.exec('ALTER TABLE bladen ADD COLUMN publieke_sleutel_hash TEXT');
    }
    if (!bladenKolommen.includes('grondwet_hash')) {
      this.sql.exec('ALTER TABLE bladen ADD COLUMN grondwet_hash TEXT');
    }

    // Zet een eventuele bestaande avatar-koppeling van de eigenaar (bijv. BANANA-0001) om naar 'eigenaar'
    // zonder ooit een dagboekblad te wijzigen.
    const ownerId = String(this.env?.OWNER_GITHUB_ID || '').trim();
    if (/^\d+$/.test(ownerId)) {
      this.zetEigenaarKoppelingOm(ownerId);
    }
  }

  /**
   * Zet een bestaande koppeling in 'avatars' voor OWNER_GITHUB_ID om naar avatar_id='eigenaar' (volgnummer 0),
   * zodat BANANA-0001 uitsluitend gereserveerd blijft voor The Wanderer. Raakt 'bladen' nooit aan.
   */
  zetEigenaarKoppelingOm(ownerGithubId) {
    const schoonOwner = String(ownerGithubId || '').trim();
    if (!/^\d+$/.test(schoonOwner)) return;

    const bestaand = this.sql
      .exec('SELECT avatar_id, volgnummer FROM avatars WHERE github_id = ?', schoonOwner)
      .toArray();
    if (
      bestaand.length > 0 &&
      (bestaand[0].avatar_id !== 'eigenaar' || Number(bestaand[0].volgnummer) !== 0)
    ) {
      this.sql.exec(
        'UPDATE avatars SET volgnummer = 0, avatar_id = ? WHERE github_id = ?',
        'eigenaar',
        schoonOwner
      );
    }
  }

  /**
   * Kent eenmalig een lokale identiteit toe op basis van uitsluitend de numerieke GitHub-id:
   * - OWNER_GITHUB_ID krijgt geen BANANA-nummer maar 'eigenaar' met rol 'eigenaar'.
   * - Andere GitHub-gebruikers krijgen BANANA-0002 en hoger met rol 'agent'.
   * - BANANA-0001 blijft altijd gereserveerd voor The Wanderer (Ed25519-paspoort).
   */
  registreerOfHaalAvatar(githubId, ownerGithubId = '') {
    const schoonId = String(githubId || '').trim();
    if (!/^\d+$/.test(schoonId)) {
      throw new Error('Ongeldige numerieke GitHub-id.');
    }
    const schoonOwner = String(ownerGithubId || this.env?.OWNER_GITHUB_ID || '').trim();
    const isEigenaar = Boolean(schoonOwner && schoonId === schoonOwner);

    if (isEigenaar) {
      this.zetEigenaarKoppelingOm(schoonId);
      const bestaandEigenaar = this.sql
        .exec('SELECT avatar_id FROM avatars WHERE github_id = ?', schoonId)
        .toArray();
      if (bestaandEigenaar.length === 0) {
        const nu = new Date().toISOString();
        this.sql.exec(
          'INSERT INTO avatars (github_id, volgnummer, avatar_id, aangemaakt_op) VALUES (?, 0, ?, ?)',
          schoonId,
          'eigenaar',
          nu
        );
      }
      return {
        avatarId: 'eigenaar',
        volgnummer: null,
        rol: 'eigenaar'
      };
    }

    const bestaand = this.sql
      .exec('SELECT avatar_id, volgnummer FROM avatars WHERE github_id = ?', schoonId)
      .toArray();
    if (bestaand.length > 0) {
      return {
        avatarId: bestaand[0].avatar_id,
        volgnummer: bestaand[0].volgnummer,
        rol: 'agent'
      };
    }

    // BANANA-0001 is gereserveerd voor The Wanderer; GitHub-gebruikers starten bij BANANA-0002.
    const maxRow = this.sql
      .exec('SELECT COALESCE(MAX(volgnummer), 1) AS m FROM avatars')
      .one();
    const volgnummer = Math.max(Number(maxRow.m), 1) + 1;
    const avatarId = `BANANA-${String(volgnummer).padStart(4, '0')}`;
    const nu = new Date().toISOString();
    this.sql.exec(
      'INSERT INTO avatars (github_id, volgnummer, avatar_id, aangemaakt_op) VALUES (?, ?, ?, ?)',
      schoonId,
      volgnummer,
      avatarId,
      nu
    );

    return {
      avatarId,
      volgnummer,
      rol: 'agent'
    };
  }

  /**
   * Haalt de openbare Ed25519-sleutel van The Wanderer (BANANA-0001) op uit 001.json en cached die in SQLite.
   */
  async haalOfCacheWandererSleutel() {
    const bronUrl = String(this.env?.WANDERER_PASSPORT_URL || WANDERER_PASSPORT_URL).trim();
    const ttlSec = Math.max(
      10,
      Number.parseInt(
        this.env?.PASSPORT_CACHE_TTL_SECONDS || String(DEFAULT_PASSPORT_CACHE_TTL_SECONDS),
        10
      ) || DEFAULT_PASSPORT_CACHE_TTL_SECONDS
    );

    const cachedRows = this.sql
      .exec(
        'SELECT bron_url, publieke_sleutel_b64, publieke_sleutel_hash, verloopt_op FROM publieke_sleutels WHERE avatar_id = ?',
        WANDERER_AVATAR_ID
      )
      .toArray();
    const cached = cachedRows.length > 0 && cachedRows[0].bron_url === bronUrl ? cachedRows[0] : null;
    if (cached && Date.now() < Date.parse(cached.verloopt_op)) {
      return {
        publiekeSleutelB64: cached.publieke_sleutel_b64,
        publiekeSleutelHash: cached.publieke_sleutel_hash,
        uitCache: true
      };
    }

    try {
      const vers = await haalWandererSleutelUitBron({ url: bronUrl });
      const nuMs = Date.now();
      const nuIso = new Date(nuMs).toISOString();
      const verlooptIso = new Date(nuMs + ttlSec * 1000).toISOString();
      this.sql.exec(
        `INSERT INTO publieke_sleutels (
          avatar_id, bron_url, publieke_sleutel_b64, publieke_sleutel_hash, opgehaald_op, verloopt_op
        ) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(avatar_id) DO UPDATE SET
          bron_url = excluded.bron_url,
          publieke_sleutel_b64 = excluded.publieke_sleutel_b64,
          publieke_sleutel_hash = excluded.publieke_sleutel_hash,
          opgehaald_op = excluded.opgehaald_op,
          verloopt_op = excluded.verloopt_op`,
        WANDERER_AVATAR_ID,
        bronUrl,
        vers.publiekeSleutelB64,
        vers.publiekeSleutelHash,
        nuIso,
        verlooptIso
      );
      return {
        publiekeSleutelB64: vers.publiekeSleutelB64,
        publiekeSleutelHash: vers.publiekeSleutelHash,
        uitCache: false
      };
    } catch (err) {
      if (cached) {
        console.warn(
          `[wanderer-sleutel] Verversen van ${bronUrl} mislukt (${err.message}); gebruik gecachete publieke sleutel.`
        );
        return {
          publiekeSleutelB64: cached.publieke_sleutel_b64,
          publiekeSleutelHash: cached.publieke_sleutel_hash,
          uitCache: true
        };
      }
      throw err;
    }
  }

  /**
   * Controleert en verhoogt uur- en daglimiet voor een avatar.
   * Geweigerde aanroepen komen niet in het dagboek, wel in de logs.
   */
  controleerLimiet(avatar, hourlyLimit = 30, dailyLimit = 200, nowIso = new Date().toISOString()) {
    const uurSleutel = nowIso.slice(0, 13); // YYYY-MM-DDTHH
    const dagSleutel = nowIso.slice(0, 10); // YYYY-MM-DD

    const uurRow = this.sql
      .exec(
        'SELECT aantal FROM rate_limits WHERE avatar = ? AND venster_type = ? AND venster_sleutel = ?',
        avatar,
        'uur',
        uurSleutel
      )
      .toArray();
    const uurAantal = uurRow.length > 0 ? Number(uurRow[0].aantal) : 0;
    if (uurAantal >= hourlyLimit) {
      return {
        toegestaan: false,
        reden: `Limiet bereikt: maximaal ${hourlyLimit} aanroepen per uur voor ${avatar}. Probeer het over een uur opnieuw.`
      };
    }

    const dagRow = this.sql
      .exec(
        'SELECT aantal FROM rate_limits WHERE avatar = ? AND venster_type = ? AND venster_sleutel = ?',
        avatar,
        'dag',
        dagSleutel
      )
      .toArray();
    const dagAantal = dagRow.length > 0 ? Number(dagRow[0].aantal) : 0;
    if (dagAantal >= dailyLimit) {
      return {
        toegestaan: false,
        reden: `Daglimiet bereikt: maximaal ${dailyLimit} aanroepen per dag voor ${avatar}. Probeer het morgen opnieuw.`
      };
    }

    this.sql.exec(
      `INSERT INTO rate_limits (avatar, venster_type, venster_sleutel, aantal)
       VALUES (?, 'uur', ?, 1)
       ON CONFLICT(avatar, venster_type, venster_sleutel) DO UPDATE SET aantal = aantal + 1`,
      avatar,
      uurSleutel
    );
    this.sql.exec(
      `INSERT INTO rate_limits (avatar, venster_type, venster_sleutel, aantal)
       VALUES (?, 'dag', ?, 1)
       ON CONFLICT(avatar, venster_type, venster_sleutel) DO UPDATE SET aantal = aantal + 1`,
      avatar,
      dagSleutel
    );

    return { toegestaan: true };
  }

  /**
   * Append-only: voegt één nieuw blad toe met RFC 6962-bladhash en ketenverwijzing naar vorigeHash.
   */
  schrijfBlad({
    avatar,
    rol,
    transitie,
    niveau,
    uitkomst,
    toelichting,
    verzoekId = null,
    publiekeSleutelHash = null
  }) {
    const laatste = this.sql
      .exec('SELECT volgnummer, hash FROM bladen ORDER BY volgnummer DESC LIMIT 1')
      .toArray();
    const volgnummer = laatste.length > 0 ? Number(laatste[0].volgnummer) + 1 : 1;
    const vorigeHash = laatste.length > 0 ? laatste[0].hash : null;
    const tijd = new Date().toISOString();
    const aanroep = maakAanroep(this.world.namespace, avatar, this.world.id, transitie);

    const modus = transitie === 'dagboekNotitie' ? 'notitie' : 'proef';
    const bladZonderHash = {
      volgnummer,
      tijd,
      namespace: this.world.namespace,
      avatar,
      rol,
      world: this.world.id,
      worldHash: this.worldHash,
      grondwetHash: GRONDWET_HASH,
      transitie,
      aanroep,
      niveau,
      uitkomst,
      modus,
      toelichting,
      vorigeHash
    };
    if (verzoekId) {
      bladZonderHash.verzoekId = verzoekId;
    }
    if (publiekeSleutelHash) {
      bladZonderHash.publiekeSleutelHash = publiekeSleutelHash;
    }

    const hash = hashBlad(bladZonderHash);
    this.sql.exec(
      `INSERT INTO bladen (
        volgnummer, tijd, namespace, avatar, rol, world, world_hash, grondwet_hash,
        transitie, aanroep, niveau, uitkomst, modus, toelichting,
        vorige_hash, verzoek_id, publieke_sleutel_hash, hash
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      volgnummer,
      tijd,
      this.world.namespace,
      avatar,
      rol,
      this.world.id,
      this.worldHash,
      GRONDWET_HASH,
      transitie,
      aanroep,
      niveau,
      uitkomst,
      modus,
      toelichting,
      vorigeHash,
      verzoekId,
      publiekeSleutelHash,
      hash
    );

    return { ...bladZonderHash, hash };
  }

  vindTransitie(transitieId) {
    return vindTransitieInWorldOfGrondwet(this.world, GRONDWET, transitieId);
  }

  proefToelichting(transitie, notitie) {
    const t = typeof transitie === 'string' ? this.vindTransitie(transitie) : transitie;
    const transitieId = t ? t.id : String(transitie);
    if (t?.bron === 'grondwet' && transitieId === 'dagboekNotitie') {
      const maxLengte = Number(t.maxLengte) || 500;
      const schoon = sanitizeNotitie(notitie, maxLengte);
      return `Eigenaarsnotitie: ${schoon}`;
    }
    const schoon = sanitizeNotitie(notitie);
    const basis =
      PROEF_OMSCHRIJVINGEN[transitieId] ||
      `Proefuitvoering van .${transitieId}(): er zijn geen apparaten of bestanden gewijzigd.`;
    return schoon ? `${basis} Notitie: ${schoon}` : basis;
  }

  /**
   * Verwerkt een MCP-aanroep in proefmodus onder de regels van de eigen World.
   * - 'eigenaar' is de menselijke eigenaar (zonder BANANA-nummer).
   * - 'BANANA-0001' is gereserveerd voor The Wanderer en vereist een geldige Ed25519-handtekening
   *   over de canonieke aanroep, gecontroleerd tegen de gecachete publieke sleutel uit 001.json.
   */
  async verwerkAanroep({
    avatar,
    rol,
    transitieId,
    notitie = '',
    handtekening = '',
    tijdstip = '',
    nonce = '',
    hourlyLimit = 30,
    dailyLimit = 200
  }) {
    const schoonAvatar = String(avatar || '').trim();
    if (schoonAvatar !== 'eigenaar' && !/^BANANA-\d{4,}$/.test(schoonAvatar)) {
      throw new Error('Ongeldige avatar-id.');
    }
    let schoonRol = String(rol || '').trim();
    const transitie = this.vindTransitie(transitieId);
    if (!transitie) {
      throw new Error(`Onbekende transitie '${transitieId}' in World '${this.world.id}'.`);
    }

    const limiet = this.controleerLimiet(schoonAvatar, hourlyLimit, dailyLimit);
    if (!limiet.toegestaan) {
      console.warn(`[rate-limit] ${schoonAvatar} geweigerd op .${transitie.id}(): ${limiet.reden}`);
      return {
        ok: false,
        rateLimited: true,
        uitkomst: 'limiet',
        bericht: limiet.reden,
        blad: null
      };
    }

    let publiekeSleutelHash = null;

    // 0. Cryptografische identiteitscontrole voor BANANA-0001 (The Wanderer)
    if (schoonAvatar === WANDERER_AVATAR_ID) {
      // The Wanderer is altijd een agent, gescheiden van de menselijke eigenaar.
      schoonRol = 'agent';

      let sleutel;
      try {
        sleutel = await this.haalOfCacheWandererSleutel();
      } catch (err) {
        const reden = `Publieke sleutel van ${WANDERER_AVATAR_ID} (001.json) kon niet worden geverifieerd: ${err.message}`;
        const blad = this.schrijfBlad({
          avatar: WANDERER_AVATAR_ID,
          rol: 'agent',
          transitie: transitie.id,
          niveau: 'BLOCK',
          uitkomst: 'geweigerd',
          toelichting: `Geweigerd (BLOCK): ${reden}`
        });
        return {
          ok: false,
          uitkomst: 'geweigerd',
          bericht: `Aanroep als ${WANDERER_AVATAR_ID} geweigerd (BLOCK): ${reden}`,
          blad
        };
      }

      publiekeSleutelHash = sleutel.publiekeSleutelHash;
      const schoonHandtekening = String(handtekening || '').trim();
      if (!schoonHandtekening) {
        const reden = `Aanroep als ${WANDERER_AVATAR_ID} vereist een geldige Ed25519-handtekening van The Wanderer (handtekening ontbreekt).`;
        const blad = this.schrijfBlad({
          avatar: WANDERER_AVATAR_ID,
          rol: 'agent',
          transitie: transitie.id,
          niveau: 'BLOCK',
          uitkomst: 'geweigerd',
          publiekeSleutelHash,
          toelichting: `Geweigerd (BLOCK): ${reden}`
        });
        return {
          ok: false,
          uitkomst: 'geweigerd',
          bericht: reden,
          blad
        };
      }

      const canoniekeAanroep = maakCanoniekeAanroep({
        namespace: this.world.namespace,
        avatar: WANDERER_AVATAR_ID,
        world: this.world.id,
        worldHash: this.worldHash,
        transitie: transitie.id,
        rol: 'agent',
        notitie: notitie ?? '',
        tijdstip: tijdstip || undefined,
        nonce: nonce || undefined
      });

      const handtekeningGeldig = await verifieerEd25519Handtekening({
        bericht: canoniekeAanroep,
        handtekeningBase64: schoonHandtekening,
        publiekeSleutelBase64: sleutel.publiekeSleutelB64
      });

      if (!handtekeningGeldig) {
        const reden = `Ongeldige Ed25519-handtekening voor ${WANDERER_AVATAR_ID}: komt niet overeen met de publieke sleutel uit 001.json.`;
        const blad = this.schrijfBlad({
          avatar: WANDERER_AVATAR_ID,
          rol: 'agent',
          transitie: transitie.id,
          niveau: 'BLOCK',
          uitkomst: 'geweigerd',
          publiekeSleutelHash,
          toelichting: `Geweigerd (BLOCK): ${reden}`
        });
        return {
          ok: false,
          uitkomst: 'geweigerd',
          bericht: reden,
          blad
        };
      }

      // Geen await tussen controle en INSERT: gelijktijdige aanroepen kunnen
      // dezelfde nonce binnen dit World-object niet allebei verbruiken.
      const nu = Date.now();
      const tijd = typeof tijdstip === 'string' ? Date.parse(tijdstip) : NaN;
      this.sql.exec(
        'DELETE FROM gebruikte_nonces WHERE ontvangen_op < ?',
        nu - 24 * 60 * 60 * 1000
      );
      let reden;
      if (!Number.isFinite(tijd)) {
        reden = 'Tijdstip ontbreekt of is ongeldig.';
      } else if (tijd < nu - 10 * 60 * 1000) {
        reden = 'Tijdstip is ouder dan 10 minuten.';
      } else if (tijd > nu + 60 * 1000) {
        reden = 'Tijdstip ligt meer dan 1 minuut in de toekomst.';
      } else if (typeof nonce !== 'string' || !nonce.trim()) {
        reden = 'Nonce ontbreekt of is ongeldig.';
      } else if (
        this.sql.exec('SELECT nonce FROM gebruikte_nonces WHERE nonce = ?', nonce).toArray().length
      ) {
        reden = 'Nonce is al gebruikt in deze World.';
      }
      if (reden) {
        const blad = this.schrijfBlad({
          avatar: WANDERER_AVATAR_ID,
          rol: 'agent',
          transitie: transitie.id,
          niveau: 'BLOCK',
          uitkomst: 'geweigerd',
          publiekeSleutelHash,
          toelichting: `Geweigerd (BLOCK): ${reden}`
        });
        return { ok: false, uitkomst: 'geweigerd', bericht: reden, blad };
      }
      this.sql.exec('INSERT INTO gebruikte_nonces (nonce, ontvangen_op) VALUES (?, ?)', nonce, nu);
    }

    // 1. BLOCK altijd geweigerd, ongeacht rol
    if (transitie.niveau === 'BLOCK') {
      const reden = transitie.reden || 'Verboden volgens het huisreglement van deze World.';
      const proef = PROEF_OMSCHRIJVINGEN[transitie.id];
      const toelichting = `Geweigerd (BLOCK): ${reden}${proef ? ` ${proef}` : ''}`;
      const blad = this.schrijfBlad({
        avatar: schoonAvatar,
        rol: schoonRol || 'agent',
        transitie: transitie.id,
        niveau: 'BLOCK',
        uitkomst: 'geweigerd',
        publiekeSleutelHash,
        toelichting
      });
      return {
        ok: false,
        uitkomst: 'geweigerd',
        bericht: toelichting,
        blad
      };
    }

    // 2. Rolcontrole uit de eigen World en grondwet.json (namespace-transities)
    if (!transitie.rollen.includes(schoonRol)) {
      const toegestaan = transitie.rollen.join(', ') || '(geen)';
      const isGrondwetTransitie = transitie.bron === 'grondwet';
      const weigerNiveau = isGrondwetTransitie ? 'BLOCK' : transitie.niveau;
      const blad = this.schrijfBlad({
        avatar: schoonAvatar,
        rol: schoonRol || 'agent',
        transitie: transitie.id,
        niveau: weigerNiveau,
        uitkomst: 'geweigerd',
        publiekeSleutelHash,
        toelichting: isGrondwetTransitie
          ? `Geweigerd (BLOCK): rol '${schoonRol || 'onbekend'}' mag grondwet-transitie .${transitie.id}() niet aanroepen (toegestaan: ${toegestaan}).`
          : `Geweigerd (rol): rol '${schoonRol || 'onbekend'}' mag .${transitie.id}() niet aanroepen (toegestaan: ${toegestaan}).`
      });
      return {
        ok: false,
        uitkomst: 'geweigerd',
        bericht: `Rol '${schoonRol || 'onbekend'}' heeft geen rechten voor .${transitie.id}() (vereist: ${toegestaan}).`,
        blad
      };
    }

    if (
      transitie.notitieVerplicht &&
      !sanitizeNotitie(notitie, Number(transitie.maxLengte) || 500)
    ) {
      throw new Error(`Notitie is verplicht voor ${transitie.id}.`);
    }

    // 3. ASK -> in wachtrij, nooit direct uitvoeren
    if (transitie.niveau === 'ASK') {
      const tel = this.sql.exec('SELECT COUNT(*) AS n FROM wachtrij').one();
      const verzoekId = `ask-${String(Number(tel.n) + 1).padStart(4, '0')}`;
      const schoonNotitie = sanitizeNotitie(notitie);
      const reden = transitie.reden || 'Menselijke goedkeuring vereist.';
      const nu = new Date().toISOString();

      this.sql.exec(
        `INSERT INTO wachtrij (id, aangemaakt_op, avatar, rol, transitie, notitie, status)
         VALUES (?, ?, ?, ?, ?, ?, 'wacht')`,
        verzoekId,
        nu,
        schoonAvatar,
        schoonRol,
        transitie.id,
        schoonNotitie
      );

      const blad = this.schrijfBlad({
        avatar: schoonAvatar,
        rol: schoonRol,
        transitie: transitie.id,
        niveau: 'ASK',
        uitkomst: 'wacht',
        verzoekId,
        publiekeSleutelHash,
        toelichting:
          `Wacht op goedkeuring van een mens (${verzoekId}): ${reden}` +
          (schoonNotitie ? ` Notitie: ${schoonNotitie}` : '')
      });

      return {
        ok: true,
        uitkomst: 'wacht',
        verzoekId,
        bericht: `Transitie .${transitie.id}() staat in de wachtrij als ${verzoekId}. Alleen de eigenaar kan goedkeuren op /goedkeuren.`,
        blad
      };
    }

    // 4. ALLOW -> direct in proefmodus uitvoeren en vastleggen
    const toelichting = this.proefToelichting(transitie, notitie);
    const blad = this.schrijfBlad({
      avatar: schoonAvatar,
      rol: schoonRol,
      transitie: transitie.id,
      niveau: 'ALLOW',
      uitkomst: 'uitgevoerd',
      publiekeSleutelHash,
      toelichting
    });

    return {
      ok: true,
      uitkomst: 'uitgevoerd',
      bericht: toelichting,
      blad
    };
  }

  haalWachtrijOverzicht() {
    const open = this.sql
      .exec(`SELECT * FROM wachtrij WHERE status = 'wacht' ORDER BY aangemaakt_op ASC`)
      .toArray();
    const recent = this.sql
      .exec(`SELECT * FROM wachtrij WHERE status != 'wacht' ORDER BY beslist_op DESC LIMIT 15`)
      .toArray();
    return { open, recent };
  }

  /**
   * Alleen aan te roepen vanuit de beveiligde eigenaar-route /goedkeuren.
   */
  keurGoed(verzoekId, eigenaarAvatar) {
    const rows = this.sql.exec('SELECT * FROM wachtrij WHERE id = ?', verzoekId).toArray();
    if (rows.length === 0) {
      throw new Error(`Verzoek '${verzoekId}' niet gevonden.`);
    }
    const item = rows[0];
    if (item.status !== 'wacht') {
      throw new Error(`Verzoek '${verzoekId}' is al afgehandeld (${item.status}).`);
    }

    const nu = new Date().toISOString();
    this.sql.exec(
      `UPDATE wachtrij SET status = 'goedgekeurd', beslist_op = ?, beslist_door = ? WHERE id = ?`,
      nu,
      eigenaarAvatar,
      verzoekId
    );

    const eigenaarLabel =
      eigenaarAvatar && eigenaarAvatar !== 'eigenaar' ? `de eigenaar (${eigenaarAvatar})` : 'de eigenaar';

    const goedkeuringBlad = this.schrijfBlad({
      avatar: item.avatar,
      rol: 'eigenaar',
      transitie: item.transitie,
      niveau: 'ASK',
      uitkomst: 'goedgekeurd',
      verzoekId,
      toelichting: `Goedgekeurd door ${eigenaarLabel} buiten de AI om (verzoek ${verzoekId}).`
    });

    const uitvoeringBlad = this.schrijfBlad({
      avatar: item.avatar,
      rol: item.rol,
      transitie: item.transitie,
      niveau: 'ASK',
      uitkomst: 'uitgevoerd',
      verzoekId,
      toelichting: this.proefToelichting(item.transitie, item.notitie)
    });

    return { goedkeuringBlad, uitvoeringBlad };
  }

  wijsAf(verzoekId, eigenaarAvatar, reden = '') {
    const rows = this.sql.exec('SELECT * FROM wachtrij WHERE id = ?', verzoekId).toArray();
    if (rows.length === 0) {
      throw new Error(`Verzoek '${verzoekId}' niet gevonden.`);
    }
    const item = rows[0];
    if (item.status !== 'wacht') {
      throw new Error(`Verzoek '${verzoekId}' is al afgehandeld (${item.status}).`);
    }

    const schoneReden = sanitizeNotitie(reden || 'Geen reden opgegeven.');
    const nu = new Date().toISOString();
    this.sql.exec(
      `UPDATE wachtrij SET status = 'afgewezen', beslist_op = ?, beslist_door = ?, afwijs_reden = ? WHERE id = ?`,
      nu,
      eigenaarAvatar,
      schoneReden,
      verzoekId
    );

    const eigenaarLabel =
      eigenaarAvatar && eigenaarAvatar !== 'eigenaar' ? `de eigenaar (${eigenaarAvatar})` : 'de eigenaar';

    const blad = this.schrijfBlad({
      avatar: item.avatar,
      rol: 'eigenaar',
      transitie: item.transitie,
      niveau: 'ASK',
      uitkomst: 'afgewezen',
      verzoekId,
      toelichting: `Afgewezen door ${eigenaarLabel} buiten de AI om (${verzoekId}): ${schoneReden}`
    });

    return { blad };
  }

  haalDagboek() {
    const rows = this.sql.exec('SELECT * FROM bladen ORDER BY volgnummer ASC').toArray();
    const bladen = rows.map((r) => {
      const b = {
        volgnummer: Number(r.volgnummer),
        tijd: r.tijd,
        namespace: r.namespace,
        avatar: r.avatar,
        rol: r.rol,
        world: r.world,
        worldHash: r.world_hash,
        transitie: r.transitie,
        aanroep: r.aanroep,
        niveau: r.niveau,
        uitkomst: r.uitkomst,
        modus: r.modus,
        toelichting: r.toelichting,
        vorigeHash: r.vorige_hash ?? null
      };
      if (r.grondwet_hash) b.grondwetHash = r.grondwet_hash;
      if (r.verzoek_id) b.verzoekId = r.verzoek_id;
      if (r.publieke_sleutel_hash) b.publiekeSleutelHash = r.publieke_sleutel_hash;
      b.hash = r.hash;
      return b;
    });

    const merkleRoot = rfc6962MerkleRoot(bladen.map((b) => b.hash));
    return {
      pact: 'dagboek/0.1',
      namespace: this.world.namespace,
      world: this.world.id,
      worldHash: this.worldHash,
      grondwet: GRONDWET.id,
      grondwetHash: GRONDWET_HASH,
      algoritme: 'RFC6962-SHA256',
      aantalBladen: bladen.length,
      merkleRoot,
      gepubliceerdOp: bladen.length > 0 ? bladen[bladen.length - 1].tijd : new Date().toISOString(),
      bladen
    };
  }

  haalVerankeringen(publicOrigin = 'https://mcp.greenbanaanas.com') {
    const rows = this.sql
      .exec(
        'SELECT id, root, aantal_bladen, ingediend_op, status, bitcoin_blok, kalender_url, bijgewerkt_op FROM verankeringen ORDER BY id DESC'
      )
      .toArray();
    const base = publicOrigin.replace(/\/$/, '');
    return {
      pact: 'verankeringen/0.1',
      namespace: this.world.namespace,
      world: this.world.id,
      worldHash: this.worldHash,
      methode: 'OpenTimestamps',
      aantalVerankeringen: rows.length,
      verankeringen: rows.map((r) => ({
        id: Number(r.id),
        root: r.root,
        aantalBladen: Number(r.aantal_bladen),
        ingediendOp: r.ingediend_op,
        bijgewerktOp: r.bijgewerkt_op,
        status: r.status,
        statusTekst:
          r.status === 'bevestigd' && r.bitcoin_blok
            ? `Bevestigd in Bitcoin-blok ${r.bitcoin_blok}`
            : 'In afwachting van Bitcoin-bevestiging',
        bitcoinBlok: r.bitcoin_blok === null ? null : Number(r.bitcoin_blok),
        kalender: r.kalender_url,
        otsUrl: `${base}/dagboek/${this.world.id}/verankeringen/${r.id}.ots`
      }))
    };
  }

  haalOpenVerankeringenMetOts() {
    return this.sql
      .exec(`SELECT id, root, ots_hex FROM verankeringen WHERE status = 'in_afwachting' ORDER BY id ASC`)
      .toArray();
  }

  heeftVerankeringVoorRoot(root) {
    return (
      this.sql.exec('SELECT 1 FROM verankeringen WHERE root = ? LIMIT 1', root).toArray().length > 0
    );
  }

  slaVerankeringOp({ root, aantalBladen, status, bitcoinBlok = null, kalenderUrl = null, otsHex }) {
    const nu = new Date().toISOString();
    this.sql.exec(
      `INSERT INTO verankeringen (root, aantal_bladen, ingediend_op, status, bitcoin_blok, kalender_url, ots_hex, bijgewerkt_op)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      root,
      aantalBladen,
      nu,
      status,
      bitcoinBlok,
      kalenderUrl,
      otsHex,
      nu
    );
    const row = this.sql.exec('SELECT last_insert_rowid() AS id').one();
    return Number(row.id);
  }

  werkVerankeringBij({ id, status, bitcoinBlok, otsHex }) {
    const nu = new Date().toISOString();
    this.sql.exec(
      `UPDATE verankeringen SET status = ?, bitcoin_blok = ?, ots_hex = ?, bijgewerkt_op = ? WHERE id = ?`,
      status,
      bitcoinBlok,
      otsHex,
      nu,
      id
    );
  }

  haalVerankeringOts(id) {
    const rows = this.sql
      .exec('SELECT id, root, ots_hex FROM verankeringen WHERE id = ?', Number(id))
      .toArray();
    if (rows.length === 0) return null;
    return {
      id: Number(rows[0].id),
      root: rows[0].root,
      otsHex: rows[0].ots_hex
    };
  }
}
