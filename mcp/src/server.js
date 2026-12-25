import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { StudioEngine } from './dagboek.js';
import { haalNamespaceTransities } from './grondwet.js';

/**
 * Bouwt de MCP-server voor de World iridium.
 * Elke transitie uit site/worlds/iridium.json wordt geregistreerd als tool 'iridium.<transitie>'.
 * Er is opzettelijk geen tool waarmee een agent een ASK-verzoek kan goedkeuren.
 */
export function maakServer(options = {}) {
  const engine = new StudioEngine(options);
  const server = new McpServer({
    name: `greenbanaanas-${engine.world.id}`,
    version: '0.1.0'
  });

  const toegestaneRollenLijst = engine.world.rollen.map((r) => r.id).join(', ');

  for (const transitie of engine.world.transities) {
    const toolNaam = `${engine.world.id}.${transitie.id}`;
    const rollenTekst = transitie.rollen.length
      ? `Toegestane rollen: ${transitie.rollen.join(', ')}.`
      : 'Verboden voor elke agent-rol.';
    const redenTekst = transitie.reden ? ` Reden: ${transitie.reden}` : '';
    const description = `[${transitie.niveau}] ${transitie.label}. ${rollenTekst}${redenTekst}`;

    server.registerTool(
      toolNaam,
      {
        title: `${engine.world.naam}: ${transitie.label}`,
        description,
        inputSchema: {
          avatar: z
            .string()
            .default('BANANA-0001')
            .describe('Avatar-id binnen greenbanaanas (standaard BANANA-0001).'),
          rol: z
            .string()
            .describe(`Rol waarmee de avatar deze transitie aanroept (${toegestaneRollenLijst}).`),
          notitie: z
            .string()
            .optional()
            .describe('Optionele korte toelichting zonder gevoelige gegevens of lokale paden.')
        }
      },
      async ({ avatar, rol, notitie }) => {
        const res = engine.verwerkAanroep({
          avatar: avatar || 'BANANA-0001',
          rol,
          transitieId: transitie.id,
          notitie: notitie || ''
        });

        return {
          isError: !res.ok,
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  aanroep: res.blad.aanroep,
                  niveau: res.blad.niveau,
                  uitkomst: res.uitkomst,
                  modus: res.blad.modus,
                  verzoekId: res.verzoekId || null,
                  volgnummer: res.blad.volgnummer,
                  hash: res.blad.hash,
                  worldHash: engine.worldHash,
                  grondwetHash: res.blad.grondwetHash || engine.grondwetHash,
                  bericht: res.bericht
                },
                null,
                2
              )
            }
          ]
        };
      }
    );
  }

  // Namespace-transities uit grondwet.json (zoals dagboekNotitie, gelden in elke World).
  for (const transitie of haalNamespaceTransities(engine.grondwet)) {
    const toolNaam = `${engine.world.id}.${transitie.id}`;
    const toegestaneRollen = Array.isArray(transitie.rollen) ? transitie.rollen : [];
    const maxLengte = Number(transitie.maxLengte) || 500;
    const omschrijving = transitie.omschrijving ? ` ${transitie.omschrijving}` : '';
    const description = `[${transitie.niveau}] ${transitie.label} (grondwet-transitie; toegestane rollen: ${toegestaneRollen.join(', ') || 'geen'}).${omschrijving}`;

    const notitieSchema = transitie.notitieVerplicht
      ? z
          .string()
          .min(1, 'Notitie mag niet leeg zijn.')
          .max(maxLengte, `Notitie mag hooguit ${maxLengte} tekens zijn.`)
      : z.string().max(maxLengte, `Notitie mag hooguit ${maxLengte} tekens zijn.`).optional();

    server.registerTool(
      toolNaam,
      {
        title: `${engine.world.naam}: ${transitie.label}`,
        description,
        inputSchema: {
          avatar: z
            .string()
            .default('eigenaar')
            .describe('Avatar-id binnen greenbanaanas (standaard eigenaar voor grondwet-notities).'),
          rol: z
            .string()
            .describe(`Rol waarmee deze grondwet-transitie wordt aangeroepen (vereist: ${toegestaneRollen.join(', ')}).`),
          notitie: notitieSchema.describe(
            `Notitie of rechtzetting (max. ${maxLengte} tekens, zonder gevoelige gegevens of lokale paden).`
          )
        }
      },
      async ({ avatar, rol, notitie }) => {
        const res = engine.verwerkAanroep({
          avatar: avatar || 'eigenaar',
          rol,
          transitieId: transitie.id,
          notitie: notitie || ''
        });

        return {
          isError: !res.ok,
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  aanroep: res.blad.aanroep,
                  niveau: res.blad.niveau,
                  uitkomst: res.uitkomst,
                  modus: res.blad.modus,
                  verzoekId: res.verzoekId || null,
                  volgnummer: res.blad.volgnummer,
                  hash: res.blad.hash,
                  worldHash: engine.worldHash,
                  grondwetHash: res.blad.grondwetHash || engine.grondwetHash,
                  bericht: res.bericht
                },
                null,
                2
              )
            }
          ]
        };
      }
    );
  }

  return { server, engine };
}

async function main() {
  const { server, engine } = maakServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(
    `[greenbanaanas-mcp] World '${engine.world.id}' geladen (worldHash ${engine.worldHash.slice(0, 12)}, grondwet v${engine.grondwet.versie} ${engine.grondwetHash.slice(0, 12)}, modus ${engine.modus}, ${engine.world.transities.length + haalNamespaceTransities(engine.grondwet).length} tools).`
  );
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectRun) {
  main().catch((err) => {
    console.error('[greenbanaanas-mcp] Starten mislukt:', err.message);
    process.exit(1);
  });
}
