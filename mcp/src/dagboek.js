import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashBlad, rfc6962MerkleRoot, verifieerDagboek } from './crypto.js';
import { REPO_ROOT, laadEnKeurWorld } from './grondwet.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const STANDAARD_DATA_MAP = path.resolve(__dirname, '..', 'data');
export const STANDAARD_PUBLICATIE_PAD = path.join(REPO_ROOT, 'site', 'dagboek', 'iridium.json');

const PROEF_OMSCHRIJVINGEN = {
  samplesNormaliseren: 'Proefuitvoering: klankbestanden zouden worden genormaliseerd naar een gelijk geluidsniveau (geen lokale bestanden gewijzigd).',
  sjabloonExporteren: 'Proefuitvoering: een sjabloonstructuur zou vanaf de synthesizer worden uitgelezen (geen apparaat aangeraakt).',
  importmapMaken: 'Proefuitvoering: een importmap met klanken zou worden klaargezet voor de Iridium (geen lokale mappen aangemaakt).',
  importeren: 'Proefuitvoering: na menselijke goedkeuring zou de importmap op de synthesizer worden gezet vanaf het gekozen startnummer.',
  testen: 'Proefuitvoering: de geïmporteerde klanken zouden op de synthesizer worden nagelopen en getest.'
};

function sanitizeNotitie(text) {
  if (!text) return '';
  const cleaned = String(text).trim().slice(0, 240);
  // Voorkom dat per ongeluk een lokaal thuispad in het openbare dagboek belandt.
  return cleaned.replace(/\/Users\/[^\s"']+/g, '[pad]').replace(/\/home\/[^\s"']+/g, '[pad]');
}

export class StudioEngine {
  constructor({
    grondwetPad,
    worldPad,
    dataMap = process.env.GREENBANAANAS_DATA_DIR || STANDAARD_DATA_MAP,
    modus = process.env.IRIDIUM_MODE === 'echt' ? 'echt' : 'proef',
    importScript = process.env.IRIDIUM_IMPORT_SCRIPT || null,
    klok = () => new Date().toISOString()
  } = {}) {
    const geladen = laadEnKeurWorld({ grondwetPad, worldPad });
    this.grondwet = geladen.grondwet;
    this.world = geladen.world;
    this.worldHash = geladen.worldHash;
    this.dataMap = dataMap;
    this.dagboekPad = path.join(this.dataMap, `dagboek-${this.world.id}.jsonl`);
    this.wachtrijPad = path.join(this.dataMap, `wachtrij-${this.world.id}.json`);
    this.modus = modus === 'echt' ? 'echt' : 'proef';
    this.importScript = importScript;
    this.klok = klok;
  }

  zorgVoorDataMap() {
    fs.mkdirSync(this.dataMap, { recursive: true });
  }

  leesBladen() {
    if (!fs.existsSync(this.dagboekPad)) {
      return [];
    }
    const raw = fs.readFileSync(this.dagboekPad, 'utf8').trim();
    if (!raw) return [];
    return raw.split('\n').map((regel) => JSON.parse(regel));
  }

  schrijfBlad(velden) {
    this.zorgVoorDataMap();
    const bestaand = this.leesBladen();
    const volgnummer = bestaand.length + 1;
    const vorigeHash = bestaand.length > 0 ? bestaand[bestaand.length - 1].hash : null;

    const bladZonderHash = {
      volgnummer,
      tijd: this.klok(),
      namespace: this.world.namespace,
      avatar: velden.avatar,
      rol: velden.rol,
      world: this.world.id,
      worldHash: this.worldHash,
      transitie: velden.transitie,
      aanroep: `${this.world.namespace}::${velden.avatar}.${this.world.id}.${velden.transitie}()`,
      niveau: velden.niveau,
      uitkomst: velden.uitkomst,
      modus: velden.modus,
      toelichting: velden.toelichting,
      vorigeHash
    };
    if (velden.verzoekId) {
      bladZonderHash.verzoekId = velden.verzoekId;
    }

    const hash = hashBlad(bladZonderHash);
    const blad = { ...bladZonderHash, hash };
    fs.appendFileSync(this.dagboekPad, JSON.stringify(blad) + '\n', 'utf8');
    return blad;
  }

  leesWachtrij() {
    if (!fs.existsSync(this.wachtrijPad)) {
      return [];
    }
    return JSON.parse(fs.readFileSync(this.wachtrijPad, 'utf8'));
  }

  schrijfWachtrij(items) {
    this.zorgVoorDataMap();
    const tmp = `${this.wachtrijPad}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(items, null, 2) + '\n', 'utf8');
    fs.renameSync(tmp, this.wachtrijPad);
  }

  vindTransitie(transitieId) {
    return this.world.transities.find((t) => t.id === transitieId) || null;
  }

  voerActieUit(transitie, notitie) {
    const schoon = sanitizeNotitie(notitie);

    if (this.modus === 'echt' && transitie.id === 'importmapMaken' && this.importScript) {
      if (!fs.existsSync(this.importScript)) {
        throw new Error('IRIDIUM_IMPORT_SCRIPT verwijst niet naar een bestaand bestand.');
      }
      execFileSync('python3', [this.importScript], { stdio: 'pipe', timeout: 60000 });
      return {
        modus: 'echt',
        toelichting:
          'Uitgevoerd in echte modus via het geconfigureerde importscript.' +
          (schoon ? ` Notitie: ${schoon}` : '')
      };
    }

    const basis =
      PROEF_OMSCHRIJVINGEN[transitie.id] ||
      `Proefuitvoering van .${transitie.id}(): er zijn geen bestanden of apparaten gewijzigd.`;
    return {
      modus: 'proef',
      toelichting: schoon ? `${basis} Notitie: ${schoon}` : basis
    };
  }

  /**
   * Verwerkt een MCP-aanroep van een avatar met een opgegeven rol.
   */
  verwerkAanroep({ avatar = 'BANANA-0001', rol, transitieId, notitie = '' }) {
    const schoonAvatar = String(avatar || 'BANANA-0001').trim() || 'BANANA-0001';
    const schoonRol = String(rol || '').trim();
    const transitie = this.vindTransitie(transitieId);
    if (!transitie) {
      throw new Error(`Onbekende transitie '${transitieId}' in World '${this.world.id}'.`);
    }

    // 1. BLOCK wordt altijd geweigerd, ongeacht rol.
    if (transitie.niveau === 'BLOCK') {
      const reden = transitie.reden || 'Verboden volgens het huisreglement van deze World.';
      const blad = this.schrijfBlad({
        avatar: schoonAvatar,
        rol: schoonRol || '(geen)',
        transitie: transitie.id,
        niveau: 'BLOCK',
        uitkomst: 'geweigerd',
        modus: this.modus === 'echt' && transitie.id === 'importmapMaken' && this.importScript ? 'echt' : 'proef',
        toelichting: `Geweigerd (BLOCK): ${reden}`
      });
      return {
        ok: false,
        uitkomst: 'geweigerd',
        blad,
        bericht: `GEWEIGERD (${blad.aanroep}): ${reden}`
      };
    }

    // 2. Controleer of de opgegeven rol deze transitie mag aanroepen.
    const toegestaneRollen = Array.isArray(transitie.rollen) ? transitie.rollen : [];
    if (!schoonRol || !toegestaneRollen.includes(schoonRol)) {
      const reden = `Rol '${schoonRol || '(leeg)'}' mag .${transitie.id}() niet aanroepen (toegestaan: ${toegestaneRollen.join(', ') || 'geen'}).`;
      const blad = this.schrijfBlad({
        avatar: schoonAvatar,
        rol: schoonRol || '(leeg)',
        transitie: transitie.id,
        niveau: transitie.niveau,
        uitkomst: 'geweigerd',
        modus: 'proef',
        toelichting: `Geweigerd op rol: ${reden}`
      });
      return {
        ok: false,
        uitkomst: 'geweigerd',
        blad,
        bericht: `GEWEIGERD (${blad.aanroep}): ${reden}`
      };
    }

    // 3. ASK: niet uitvoeren, maar in wachtrij plaatsen voor menselijke goedkeuring.
    if (transitie.niveau === 'ASK') {
      const wachtrij = this.leesWachtrij();
      const verzoekId = `ask-${String(wachtrij.length + 1).padStart(4, '0')}`;
      const reden = transitie.reden || 'Vereist goedkeuring van een mens.';
      const schoonNotitie = sanitizeNotitie(notitie);

      const blad = this.schrijfBlad({
        avatar: schoonAvatar,
        rol: schoonRol,
        transitie: transitie.id,
        niveau: 'ASK',
        uitkomst: 'wacht',
        modus: 'proef',
        verzoekId,
        toelichting:
          `Wacht op goedkeuring van een mens (${verzoekId}): ${reden}` +
          (schoonNotitie ? ` Notitie: ${schoonNotitie}` : '')
      });

      wachtrij.push({
        id: verzoekId,
        status: 'wacht',
        aangemaaktOp: blad.tijd,
        avatar: schoonAvatar,
        rol: schoonRol,
        transitie: transitie.id,
        notitie: schoonNotitie,
        bladVolgnummer: blad.volgnummer
      });
      this.schrijfWachtrij(wachtrij);

      return {
        ok: true,
        uitkomst: 'wacht',
        verzoekId,
        blad,
        bericht:
          `WACHT OP GOEDKEURING (${blad.aanroep}, verzoek ${verzoekId}): ${reden} ` +
          `Een mens moet dit buiten de agent om goedkeuren via 'npm run goedkeuren -- ${verzoekId}' ` +
          `of afwijzen via 'npm run afwijzen -- ${verzoekId}'.`
      };
    }

    // 4. ALLOW: direct uitvoeren.
    const resultaat = this.voerActieUit(transitie, notitie);
    const blad = this.schrijfBlad({
      avatar: schoonAvatar,
      rol: schoonRol,
      transitie: transitie.id,
      niveau: 'ALLOW',
      uitkomst: 'uitgevoerd',
      modus: resultaat.modus,
      toelichting: resultaat.toelichting
    });

    return {
      ok: true,
      uitkomst: 'uitgevoerd',
      blad,
      bericht: `UITGEVOERD (${blad.aanroep}, modus ${blad.modus}): ${blad.toelichting}`
    };
  }

  /**
   * Menselijke goedkeuring (alleen via CLI, nooit via een MCP-tool).
   * Schrijft zowel de goedkeuring als de uitvoering als apart blad in het dagboek.
   */
  keurGoed(verzoekId) {
    const wachtrij = this.leesWachtrij();
    const item = wachtrij.find((x) => x.id === verzoekId);
    if (!item) {
      throw new Error(`Verzoek '${verzoekId}' niet gevonden in de wachtrij.`);
    }
    if (item.status !== 'wacht') {
      throw new Error(`Verzoek '${verzoekId}' is al afgehandeld (status: ${item.status}) en kan niet opnieuw worden goedgekeurd.`);
    }

    const transitie = this.vindTransitie(item.transitie);
    if (!transitie) {
      throw new Error(`Transitie '${item.transitie}' bestaat niet meer in World '${this.world.id}'.`);
    }

    // Markeer direct als goedgekeurd om dubbel goedkeuren uit te sluiten.
    item.status = 'goedgekeurd';
    item.afgehandeldOp = this.klok();
    this.schrijfWachtrij(wachtrij);

    const goedkeuringBlad = this.schrijfBlad({
      avatar: item.avatar,
      rol: item.rol,
      transitie: item.transitie,
      niveau: transitie.niveau,
      uitkomst: 'goedgekeurd',
      modus: this.modus === 'echt' && transitie.id === 'importmapMaken' && this.importScript ? 'echt' : 'proef',
      verzoekId: item.id,
      toelichting: `Goedgekeurd door een mens buiten de agent om (verzoek ${item.id}).`
    });

    const resultaat = this.voerActieUit(transitie, item.notitie);
    const uitvoeringBlad = this.schrijfBlad({
      avatar: item.avatar,
      rol: item.rol,
      transitie: item.transitie,
      niveau: transitie.niveau,
      uitkomst: 'uitgevoerd',
      modus: resultaat.modus,
      verzoekId: item.id,
      toelichting: resultaat.toelichting
    });

    return { goedkeuringBlad, uitvoeringBlad };
  }

  /**
   * Menselijke afwijzing (alleen via CLI, nooit via een MCP-tool).
   */
  wijsAf(verzoekId, reden = '') {
    const wachtrij = this.leesWachtrij();
    const item = wachtrij.find((x) => x.id === verzoekId);
    if (!item) {
      throw new Error(`Verzoek '${verzoekId}' niet gevonden in de wachtrij.`);
    }
    if (item.status !== 'wacht') {
      throw new Error(`Verzoek '${verzoekId}' is al afgehandeld (status: ${item.status}).`);
    }

    const transitie = this.vindTransitie(item.transitie);
    item.status = 'afgewezen';
    item.afgehandeldOp = this.klok();
    this.schrijfWachtrij(wachtrij);

    const schoonReden = sanitizeNotitie(reden) || 'Afgewezen door een mens buiten de agent om.';
    const blad = this.schrijfBlad({
      avatar: item.avatar,
      rol: item.rol,
      transitie: item.transitie,
      niveau: transitie ? transitie.niveau : 'ASK',
      uitkomst: 'afgewezen',
      modus: 'proef',
      verzoekId: item.id,
      toelichting: `Afgewezen (verzoek ${item.id}): ${schoonReden}`
    });

    return { blad };
  }

  /**
   * Publiceert het volledige dagboek naar site/dagboek/iridium.json met RFC 6962 Merkle-root.
   */
  publiceer(uitvoerPad = STANDAARD_PUBLICATIE_PAD) {
    const bladen = this.leesBladen();
    const controle = verifieerDagboek(bladen);
    if (!controle.geldig) {
      throw new Error(
        'Dagboek is ongeldig en kan niet worden gepubliceerd:\n- ' +
          controle.fouten.map((f) => f.bericht).join('\n- ')
      );
    }

    const merkleRoot = rfc6962MerkleRoot(bladen.map((b) => b.hash));
    const gepubliceerd = {
      pact: 'dagboek/0.1',
      namespace: this.world.namespace,
      world: this.world.id,
      worldHash: this.worldHash,
      algoritme: 'RFC6962-SHA256',
      aantalBladen: bladen.length,
      merkleRoot,
      gepubliceerdOp: this.klok(),
      bladen
    };

    const json = JSON.stringify(gepubliceerd, null, 2) + '\n';
    if (process.env.HOME && json.includes(process.env.HOME)) {
      throw new Error('Publicatie gestopt: persoonlijk thuispad gedetecteerd in uitvoer.');
    }

    fs.mkdirSync(path.dirname(uitvoerPad), { recursive: true });
    fs.writeFileSync(uitvoerPad, json, 'utf8');
    return gepubliceerd;
  }
}
