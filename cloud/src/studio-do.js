import { DurableObject } from 'cloudflare:workers';
import { hashBlad, rfc6962MerkleRoot } from '../../core/crypto.js';
import { PROEF_OMSCHRIJVINGEN, maakAanroep, sanitizeNotitie } from '../../core/proef.js';
import { WORLD, WORLD_HASH } from './world.js';

/**
 * Durable Object met SQLite voor de World iridium.
 * - Append-only dagboek (SQLite-triggers blokkeren elke UPDATE of DELETE op 'bladen').
 * - Avatars slaan uitsluitend de numerieke GitHub-id op (geen gebruikersnaam, geen e-mailadres).
 * - Wachtrij voor ASK-verzoeken, alleen goed te keuren door de eigenaar buiten MCP om.
 * - Rate limiting per avatar (uur- en daglimiet); limietweigeringen komen niet in het dagboek.
 * - OpenTimestamps-verankeringen met binair .ots-bewijs.
 */
export class StudioWorldDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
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
    `);
  }

  /**
   * Kent eenmalig een lokale avatar-naam (BANANA-nnnn) toe op basis van alleen de numerieke GitHub-id.
   * Reserveert BANANA-0001 voor OWNER_GITHUB_ID wanneer die is ingesteld.
   */
  registreerOfHaalAvatar(githubId, ownerGithubId = '') {
    const schoonId = String(githubId || '').trim();
    if (!/^\d+$/.test(schoonId)) {
      throw new Error('Ongeldige numerieke GitHub-id.');
    }
    const schoonOwner = String(ownerGithubId || '').trim();
    const isEigenaar = Boolean(schoonOwner && schoonId === schoonOwner);

    const bestaand = this.sql
      .exec('SELECT avatar_id, volgnummer FROM avatars WHERE github_id = ?', schoonId)
      .toArray();
    if (bestaand.length > 0) {
      return {
        avatarId: bestaand[0].avatar_id,
        volgnummer: bestaand[0].volgnummer,
        rol: isEigenaar ? 'eigenaar' : 'agent'
      };
    }

    let volgnummer;
    if (isEigenaar) {
      const nr1Bezet = this.sql
        .exec('SELECT 1 FROM avatars WHERE volgnummer = 1')
        .toArray().length > 0;
      if (!nr1Bezet) {
        volgnummer = 1;
      } else {
        const maxRow = this.sql
          .exec('SELECT COALESCE(MAX(volgnummer), 0) AS m FROM avatars')
          .one();
        volgnummer = Number(maxRow.m) + 1;
      }
    } else {
      // Reserveer volgnummer 1 voor de eigenaar als OWNER_GITHUB_ID ingesteld is.
      const startMin = schoonOwner ? 1 : 0;
      const maxRow = this.sql
        .exec('SELECT COALESCE(MAX(volgnummer), ?) AS m FROM avatars', startMin)
        .one();
      volgnummer = Math.max(Number(maxRow.m), startMin) + 1;
    }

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
      rol: isEigenaar ? 'eigenaar' : 'agent'
    };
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
  schrijfBlad({ avatar, rol, transitie, niveau, uitkomst, toelichting, verzoekId = null }) {
    const laatste = this.sql
      .exec('SELECT volgnummer, hash FROM bladen ORDER BY volgnummer DESC LIMIT 1')
      .toArray();
    const volgnummer = laatste.length > 0 ? Number(laatste[0].volgnummer) + 1 : 1;
    const vorigeHash = laatste.length > 0 ? laatste[0].hash : null;
    const tijd = new Date().toISOString();
    const aanroep = maakAanroep(WORLD.namespace, avatar, WORLD.id, transitie);

    const bladZonderHash = {
      volgnummer,
      tijd,
      namespace: WORLD.namespace,
      avatar,
      rol,
      world: WORLD.id,
      worldHash: WORLD_HASH,
      transitie,
      aanroep,
      niveau,
      uitkomst,
      modus: 'proef',
      toelichting,
      vorigeHash
    };
    if (verzoekId) {
      bladZonderHash.verzoekId = verzoekId;
    }

    const hash = hashBlad(bladZonderHash);
    this.sql.exec(
      `INSERT INTO bladen (
        volgnummer, tijd, namespace, avatar, rol, world, world_hash,
        transitie, aanroep, niveau, uitkomst, modus, toelichting,
        vorige_hash, verzoek_id, hash
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      volgnummer,
      tijd,
      WORLD.namespace,
      avatar,
      rol,
      WORLD.id,
      WORLD_HASH,
      transitie,
      aanroep,
      niveau,
      uitkomst,
      'proef',
      toelichting,
      vorigeHash,
      verzoekId,
      hash
    );

    return { ...bladZonderHash, hash };
  }

  vindTransitie(transitieId) {
    return WORLD.transities.find((t) => t.id === transitieId) || null;
  }

  proefToelichting(transitieId, notitie) {
    const schoon = sanitizeNotitie(notitie);
    const basis =
      PROEF_OMSCHRIJVINGEN[transitieId] ||
      `Proefuitvoering van .${transitieId}(): er zijn geen apparaten of bestanden gewijzigd.`;
    return schoon ? `${basis} Notitie: ${schoon}` : basis;
  }

  /**
   * Verwerkt een MCP-aanroep in proefmodus onder de regels van iridium.json.
   */
  verwerkAanroep({ avatar, rol, transitieId, notitie = '', hourlyLimit = 30, dailyLimit = 200 }) {
    const schoonAvatar = String(avatar || '').trim();
    if (!/^BANANA-\d{4,}$/.test(schoonAvatar)) {
      throw new Error('Ongeldige avatar-id.');
    }
    const schoonRol = String(rol || '').trim();
    const transitie = this.vindTransitie(transitieId);
    if (!transitie) {
      throw new Error(`Onbekende transitie '${transitieId}' in World '${WORLD.id}'.`);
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

    // 1. BLOCK altijd geweigerd, ongeacht rol
    if (transitie.niveau === 'BLOCK') {
      const reden = transitie.reden || 'Verboden volgens het huisreglement van deze World.';
      const blad = this.schrijfBlad({
        avatar: schoonAvatar,
        rol: schoonRol || 'agent',
        transitie: transitie.id,
        niveau: 'BLOCK',
        uitkomst: 'geweigerd',
        toelichting: `Geweigerd (BLOCK): ${reden}`
      });
      return {
        ok: false,
        uitkomst: 'geweigerd',
        bericht: `Transitie .${transitie.id}() is verboden (BLOCK): ${reden}`,
        blad
      };
    }

    // 2. Rolcontrole uit iridium.json
    if (!transitie.rollen.includes(schoonRol)) {
      const toegestaan = transitie.rollen.join(', ') || '(geen)';
      const blad = this.schrijfBlad({
        avatar: schoonAvatar,
        rol: schoonRol || 'agent',
        transitie: transitie.id,
        niveau: transitie.niveau,
        uitkomst: 'geweigerd',
        toelichting: `Geweigerd (rol): rol '${schoonRol || 'onbekend'}' mag .${transitie.id}() niet aanroepen (toegestaan: ${toegestaan}).`
      });
      return {
        ok: false,
        uitkomst: 'geweigerd',
        bericht: `Rol '${schoonRol || 'onbekend'}' heeft geen rechten voor .${transitie.id}() (vereist: ${toegestaan}).`,
        blad
      };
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
    const toelichting = this.proefToelichting(transitie.id, notitie);
    const blad = this.schrijfBlad({
      avatar: schoonAvatar,
      rol: schoonRol,
      transitie: transitie.id,
      niveau: 'ALLOW',
      uitkomst: 'uitgevoerd',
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

    const goedkeuringBlad = this.schrijfBlad({
      avatar: item.avatar,
      rol: 'eigenaar',
      transitie: item.transitie,
      niveau: 'ASK',
      uitkomst: 'goedgekeurd',
      verzoekId,
      toelichting: `Goedgekeurd door de eigenaar (${eigenaarAvatar}) buiten de AI om (verzoek ${verzoekId}).`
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

    const blad = this.schrijfBlad({
      avatar: item.avatar,
      rol: 'eigenaar',
      transitie: item.transitie,
      niveau: 'ASK',
      uitkomst: 'afgewezen',
      verzoekId,
      toelichting: `Afgewezen door de eigenaar (${eigenaarAvatar}) buiten de AI om (${verzoekId}): ${schoneReden}`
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
      if (r.verzoek_id) b.verzoekId = r.verzoek_id;
      b.hash = r.hash;
      return b;
    });

    const merkleRoot = rfc6962MerkleRoot(bladen.map((b) => b.hash));
    return {
      pact: 'dagboek/0.1',
      namespace: WORLD.namespace,
      world: WORLD.id,
      worldHash: WORLD_HASH,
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
      namespace: WORLD.namespace,
      world: WORLD.id,
      worldHash: WORLD_HASH,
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
        otsUrl: `${base}/dagboek/iridium/verankeringen/${r.id}.ots`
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
