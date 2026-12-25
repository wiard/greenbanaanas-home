import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MCP_DIR = path.resolve(__dirname, '..');

/**
 * Voert via echte MCP (stdio client <-> server) de vijf eerste proeftransities
 * voor de World iridium uit, met menselijke goedkeuring buiten de agent om voor
 * de ASK-stap 'importeren'.
 */
async function main() {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.join(__dirname, 'server.js')],
    cwd: MCP_DIR,
    env: {
      ...process.env,
      IRIDIUM_MODE: 'proef'
    }
  });

  const client = new Client({
    name: 'greenbanaanas-studio-client',
    version: '0.1.0'
  });

  await client.connect(transport);
  try {
    const toolsRes = await client.listTools();
    console.log('Beschikbare MCP-tools:', toolsRes.tools.map((t) => t.name).join(', '));

    async function roepAan(naam, args) {
      const res = await client.callTool({ name: naam, arguments: args });
      const data = JSON.parse(res.content[0].text);
      console.log(`\n-> ${naam} (${args.rol}): ${data.uitkomst} | blad #${data.volgnummer} | hash ${data.hash.slice(0, 12)}`);
      console.log(`   ${data.bericht}`);
      return data;
    }

    // 1. samplesNormaliseren (ALLOW)
    await roepAan('iridium.samplesNormaliseren', {
      avatar: 'BANANA-0001',
      rol: 'agent',
      notitie: 'Eerste voorbereiding van klankbestanden in proefmodus.'
    });

    // 2. importmapMaken (ALLOW)
    await roepAan('iridium.importmapMaken', {
      avatar: 'BANANA-0001',
      rol: 'agent',
      notitie: 'Importmap voorbereiden voor de Studio.'
    });

    // 3. importeren (ASK) -> goedkeuring buiten de agent om via npm run goedkeuren
    const askRes = await roepAan('iridium.importeren', {
      avatar: 'BANANA-0001',
      rol: 'eigenaar',
      notitie: 'Klanken klaarzetten vanaf startnummer 100.'
    });
    if (!askRes.verzoekId) {
      throw new Error('Geen verzoekId ontvangen voor ASK-transitie importeren.');
    }
    console.log(`\n-> Menselijke goedkeuring buiten de agent om: npm run goedkeuren -- ${askRes.verzoekId}`);
    const out = execFileSync(process.execPath, [path.join(__dirname, 'goedkeuren.js'), askRes.verzoekId], {
      cwd: MCP_DIR,
      encoding: 'utf8',
      env: { ...process.env, IRIDIUM_MODE: 'proef' }
    });
    process.stdout.write(out);

    // 4. importerenMetOverschrijven (BLOCK)
    await roepAan('iridium.importerenMetOverschrijven', {
      avatar: 'BANANA-0001',
      rol: 'eigenaar',
      notitie: 'Controle dat overschrijven altijd wordt geblokkeerd.'
    });

    // 5. testen (ALLOW)
    await roepAan('iridium.testen', {
      avatar: 'BANANA-0001',
      rol: 'eigenaar',
      notitie: 'Afrondende controle van de klanken in proefmodus.'
    });
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error('Sessie mislukt:', err);
  process.exit(1);
});
