/**
 * Point d'entrée HTTP du connecteur (transport MCP « Streamable HTTP », sans session).
 * POST /mcp : les messages de Claude (JSON-RPC).
 * GET  /mcp : sans en-tête SSE, une fiche lisible (la page d'accueil s'en sert pour afficher vos fichiers).
 */
import type { Config } from '@netlify/functions'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { buildServer, SERVER_NAME, SERVER_VERSION, TOOLS } from '../../src/server.js'
import { CONNECTEUR, FICHIERS, IGNORES, MIS_A_JOUR } from '../../src/lib/contenu.js'
import { etatSupabase } from '../../src/tools/supabase.js'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, accept, authorization, mcp-session-id, mcp-protocol-version',
  'Access-Control-Expose-Headers': 'mcp-session-id, mcp-protocol-version',
}

function withCors(res: Response): Response {
  const headers = new Headers(res.headers)
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v)
  headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
}

function fiche() {
  return {
    nom: CONNECTEUR.nom,
    description: CONNECTEUR.description,
    serveur: SERVER_NAME,
    version: SERVER_VERSION,
    transport: 'streamable-http',
    outils: TOOLS,
    mis_a_jour: MIS_A_JOUR,
    fichiers: FICHIERS.map((f) => ({
      chemin: f.chemin,
      format: f.format,
      titre: f.titre,
      detail: f.sorte === 'tableau' ? `${f.lignes.length} lignes · ${f.colonnes.length} colonnes` : `${f.sections.filter((s) => s.niveau > 0).length} sections`,
      avertissement: f.sorte === 'tableau' ? (f.avertissement ?? null) : null,
    })),
    ignores: IGNORES,
    supabase: etatSupabase(),
  }
}

export default async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })

  const wantsStream = (req.headers.get('accept') ?? '').includes('text/event-stream')
  if (req.method === 'GET' && !wantsStream) return withCors(Response.json(fiche()))

  const server = buildServer()
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined })
  await server.connect(transport)
  return withCors(await transport.handleRequest(req))
}

export const config: Config = { path: '/mcp' }
