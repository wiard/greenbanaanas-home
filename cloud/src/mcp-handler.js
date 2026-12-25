import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { z } from 'zod';
import { WORLD, WORLD_HASH } from './world.js';

/**
 * Maakt een stateless Streamable HTTP MCP-server voor een geauthenticeerde avatar.
 * - De avatar-id en maximale rol komen altijd uit het geverifieerde OAuth-token (props).
 * - Een externe agent kan zichzelf nooit promoveren naar 'eigenaar' en kan nooit een ASK goedkeuren.
 * - Uitvoering in de cloud is altijd in proefmodus.
 */
export function maakCloudMcpServer({ props, env }) {
  const avatarId = String(props?.avatarId || '');
  const ingelogdeRol = props?.rol === 'eigenaar' ? 'eigenaar' : 'agent';
  const hourlyLimit = Math.max(1, Number.parseInt(env.RATE_LIMIT_HOURLY || '30', 10) || 30);
  const dailyLimit = Math.max(1, Number.parseInt(env.RATE_LIMIT_DAILY || '200', 10) || 200);

  const stub = env.STUDIO_WORLD.get(env.STUDIO_WORLD.idFromName(WORLD.id));

  const server = new McpServer({
    name: `greenbanaanas-${WORLD.id}`,
    version: '0.2.0'
  });

  for (const transitie of WORLD.transities) {
    const toolNaam = `${WORLD.id}.${transitie.id}`;
    const rollenTekst = transitie.rollen.length
      ? `Toegestane rollen: ${transitie.rollen.join(', ')}.`
      : 'Verboden voor elke rol.';
    const redenTekst = transitie.reden ? ` Reden: ${transitie.reden}` : '';
    const description = `[${transitie.niveau}] ${transitie.label}. ${rollenTekst}${redenTekst} (Cloud draait altijd in proefmodus.)`;

    server.registerTool(
      toolNaam,
      {
        title: `${WORLD.naam}: ${transitie.label}`,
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
            )
        }
      },
      async ({ notitie, rol: gevraagdeRol }) => {
        // Strikte rolbeveiliging: alleen de eigenaar mag als 'eigenaar' optreden (en mag optioneel downgraden naar 'agent').
        const effectieveRol =
          ingelogdeRol === 'eigenaar'
            ? gevraagdeRol === 'agent'
              ? 'agent'
              : 'eigenaar'
            : 'agent';

        const res = await stub.verwerkAanroep({
          avatar: avatarId,
          rol: effectieveRol,
          transitieId: transitie.id,
          notitie: notitie || '',
          hourlyLimit,
          dailyLimit
        });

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

        return {
          isError: !res.ok,
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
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

  return server;
}

/**
 * Verwerkt een geauthenticeerd Streamable HTTP MCP-verzoek op /mcp.
 */
export async function handleMcpRequest(request, env, ctx) {
  if (!ctx?.props?.avatarId) {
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
