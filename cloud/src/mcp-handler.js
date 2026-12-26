import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { z } from 'zod';
import { WANDERER_AVATAR_ID } from './wanderer.js';
import { GRONDWET_HASH, NAMESPACE_TRANSITIES, WORLD, WORLDS, WORLD_HASH } from './world.js';

function bouwToolResultaat(res, avatarId) {
  if (res.rateLimited) {
    return {
      isError: true,
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              uitkomst: 'limiet',
              bericht: res.bericht,
              avatar: avatarId
            },
            null,
            2
          )
        }
      ]
    };
  }

  const body = {
    aanroep: res.blad.aanroep,
    avatar: res.blad.avatar,
    rol: res.blad.rol,
    niveau: res.blad.niveau,
    uitkomst: res.uitkomst,
    modus: res.blad.modus,
    verzoekId: res.verzoekId || null,
    volgnummer: res.blad.volgnummer,
    hash: res.blad.hash,
    worldHash: WORLD_HASH,
    grondwetHash: res.blad.grondwetHash || GRONDWET_HASH,
    bericht: res.bericht
  };
  if (res.blad.publiekeSleutelHash) {
    body.publiekeSleutelHash = res.blad.publiekeSleutelHash;
  }

  return {
    isError: !res.ok,
    content: [
      {
        type: 'text',
        text: JSON.stringify(body, null, 2)
      }
    ]
  };
}

/**
 * Maakt een stateless Streamable HTTP MCP-server voor een geauthenticeerde gebruiker/avatar.
 * - De eigenaar (OWNER_GITHUB_ID) verschijnt als 'eigenaar' met rol 'eigenaar' (geen BANANA-nummer).
 * - Andere GitHub-gebruikers verschijnen als BANANA-0002 en hoger met rol 'agent'.
 * - BANANA-0001 (The Wanderer) wordt uitsluitend geaccepteerd met een geldige Ed25519-handtekening.
 * - Een externe agent kan zichzelf nooit promoveren naar 'eigenaar' en kan nooit een ASK goedkeuren.
 * - Uitvoering in de cloud is altijd in proefmodus.
 */
export function maakCloudMcpServer({ props, env }) {
  const ownerGithubId = String(env.OWNER_GITHUB_ID || '').trim();
  const isEigenaarSessie =
    props?.rol === 'eigenaar' ||
    Boolean(ownerGithubId && String(props?.githubId || '').trim() === ownerGithubId);
  const ingelogdeRol = isEigenaarSessie ? 'eigenaar' : 'agent';
  const sessieAvatarId = isEigenaarSessie ? 'eigenaar' : String(props?.avatarId || '');
  const hourlyLimit = Math.max(1, Number.parseInt(env.RATE_LIMIT_HOURLY || '30', 10) || 30);
  const dailyLimit = Math.max(1, Number.parseInt(env.RATE_LIMIT_DAILY || '200', 10) || 200);

  const stub = env.STUDIO_WORLD.get(env.STUDIO_WORLD.idFromName(WORLD.id));

  const server = new McpServer({
    name: 'greenbanaanas-mcp',
    version: '0.2.2'
  });

  // Tot taak 3 bedient de bestaande stub uitsluitend iridium.
  const nogNietBeschikbaar = (world) => ({
    isError: true,
    content: [
      {
        type: 'text',
        text: JSON.stringify({
          uitkomst: 'niet-beschikbaar',
          bericht: `World '${world.id}' is geladen; uitvoering is nog niet beschikbaar.`
        })
      }
    ]
  });

  for (const { world } of WORLDS) {
    for (const transitie of world.transities) {
      const toolNaam = `${world.id}.${transitie.id}`;
      const rollenTekst = transitie.rollen.length
        ? `Toegestane rollen: ${transitie.rollen.join(', ')}.`
        : 'Verboden voor elke rol.';
      const redenTekst = transitie.reden ? ` Reden: ${transitie.reden}` : '';
      const description = `[${transitie.niveau}] ${transitie.label}. ${rollenTekst}${redenTekst} (Cloud draait altijd in proefmodus.)`;

      server.registerTool(
        toolNaam,
        {
          title: `${world.naam}: ${transitie.label}`,
          description,
          inputSchema: {
            notitie: z
              .string()
              .max(240, 'Notitie mag hooguit 240 tekens zijn.')
              .optional()
              .describe('Optionele korte toelichting (max. 240 tekens, zonder persoonlijke gegevens).'),
            rol: z
              .enum(['agent', 'eigenaar'])
              .optional()
              .describe(
                'Optioneel voor de eigenaar om bewust als "agent" te testen. Een agent kan nooit naar "eigenaar" opschalen.'
              ),
            avatar: z
              .string()
              .max(32)
              .optional()
              .describe(
                'Optioneel: geef "BANANA-0001" op om namens The Wanderer aan te roepen (vereist geldige Ed25519-handtekening).'
              ),
            handtekening: z
              .string()
              .max(256)
              .optional()
              .describe(
                'Base64-gecodeerde Ed25519-handtekening over de canonieke aanroep (verplicht bij avatar "BANANA-0001").'
              ),
            tijdstip: z
              .string()
              .max(64)
              .optional()
              .describe('Optioneel ISO-tijdstip dat is meeondertekend in de canonieke aanroep.'),
            nonce: z
              .string()
              .max(128)
              .optional()
              .describe('Optionele eenmalige nonce die is meeondertekend in de canonieke aanroep.')
          }
        },
        async ({ notitie, rol: gevraagdeRol, avatar: gevraagdeAvatar, handtekening, tijdstip, nonce }) => {
          if (world.id !== WORLD.id) return nogNietBeschikbaar(world);
          const schoonGevraagd = String(gevraagdeAvatar || '').trim();
          let doelAvatar = sessieAvatarId;
          let effectieveRol;

          if (schoonGevraagd === WANDERER_AVATAR_ID) {
            // BANANA-0001 is The Wanderer (altijd rol 'agent', cryptografisch gecontroleerd in StudioWorldDO).
            doelAvatar = WANDERER_AVATAR_ID;
            effectieveRol = 'agent';
          } else if (schoonGevraagd && schoonGevraagd !== sessieAvatarId) {
            return {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: JSON.stringify(
                    {
                      uitkomst: 'geweigerd',
                      bericht: `Ongeldige avatar '${schoonGevraagd}': je mag alleen als '${sessieAvatarId}' of met een geldige Ed25519-handtekening als '${WANDERER_AVATAR_ID}' aanroepen.`
                    },
                    null,
                    2
                  )
                }
              ]
            };
          } else {
            // Strikte rolbeveiliging: alleen de eigenaar mag als 'eigenaar' optreden (en mag optioneel downgraden naar 'agent').
            effectieveRol =
              ingelogdeRol === 'eigenaar'
                ? gevraagdeRol === 'agent'
                  ? 'agent'
                  : 'eigenaar'
                : 'agent';
          }

          const res = await stub.verwerkAanroep({
            avatar: doelAvatar,
            rol: effectieveRol,
            transitieId: transitie.id,
            notitie: notitie || '',
            handtekening: handtekening || '',
            tijdstip: tijdstip || '',
            nonce: nonce || '',
            hourlyLimit,
            dailyLimit
          });

          return bouwToolResultaat(res, doelAvatar);
        }
      );
    }

    // Namespace-transities uit grondwet.json (zoals dagboekNotitie, uitsluitend voor bevoegde rollen achter OAuth).
    for (const transitie of NAMESPACE_TRANSITIES) {
      const toegestaneRollen = Array.isArray(transitie.rollen) ? transitie.rollen : [];
      if (!toegestaneRollen.includes(ingelogdeRol)) {
        continue;
      }
      const maxLengte = Number(transitie.maxLengte) || 500;
      const notitieSchema = transitie.notitieVerplicht
        ? z
            .string()
            .min(1, 'Notitie mag niet leeg zijn.')
            .max(maxLengte, `Notitie mag hooguit ${maxLengte} tekens zijn.`)
        : z.string().max(maxLengte, `Notitie mag hooguit ${maxLengte} tekens zijn.`).optional();
      const omschrijving = transitie.omschrijving ? ` ${transitie.omschrijving}` : '';
      const description = `[${transitie.niveau}] ${transitie.label} (grondwet-transitie; rollen: ${toegestaneRollen.join(', ')}).${omschrijving}`;

      server.registerTool(
        `${world.id}.${transitie.id}`,
        {
          title: `${world.naam}: ${transitie.label}`,
          description,
          inputSchema: {
            notitie: notitieSchema.describe(
              `De rechtzetting of notitie voor het openbare dagboek (max. ${maxLengte} tekens, zonder persoonsgegevens of geheimen).`
            )
          }
        },
        async ({ notitie }) => {
          if (world.id !== WORLD.id) return nogNietBeschikbaar(world);
          const res = await stub.verwerkAanroep({
            avatar: sessieAvatarId,
            rol: ingelogdeRol,
            transitieId: transitie.id,
            notitie: notitie || '',
            hourlyLimit,
            dailyLimit
          });
          return bouwToolResultaat(res, sessieAvatarId);
        }
      );
    }

  }

  return server;
}

/**
 * Verwerkt een geauthenticeerd Streamable HTTP MCP-verzoek op /mcp.
 */
export async function handleMcpRequest(request, env, ctx) {
  if (!ctx?.props?.avatarId && ctx?.props?.rol !== 'eigenaar') {
    return new Response(JSON.stringify({ error: 'Geen geldige avatar-sessie.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  const server = maakCloudMcpServer({ props: ctx.props, env });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
    maxRequestBodySize: 64 * 1024
  });

  await server.connect(transport);
  try {
    return await transport.handleRequest(request);
  } finally {
    await transport.close().catch(() => {});
  }
}
