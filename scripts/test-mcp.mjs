/**
 * Test réel du connecteur avec le client officiel du SDK MCP. Le serveur doit tourner (npm run dev).
 *   node scripts/test-mcp.mjs [http://localhost:4720/mcp] [--full] [--sans-ajout]
 * Vérifie chaque outil sur le jeu d'exemple et le widget (test-widget.mjs), puis (sauf --sans-ajout) ajoute des fichiers dans donnees/
 * (un .md, un CSV en Windows-1252, un .xlsx mal structuré), relance le build et vérifie qu'ils sont
 * pris sans toucher au code, avant de les retirer.
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { CAS } from './test-cas.mjs'
import { testerAjouts } from './test-ajouts.mjs'
import { testerWidget } from './test-widget.mjs'

const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:4720/mcp'
const full = process.argv.includes('--full')
let failures = 0
let checks = 0

export function check(label, ok, detail = '') {
  checks++
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}${detail ? ` — ${detail}` : ''}`)
  if (!ok) failures++
}
const firstText = (r) => r.content?.find((c) => c.type === 'text')?.text ?? ''

async function connecter() {
  const client = new Client({ name: 'test-connecteur', version: '0.0.1' })
  await client.connect(new StreamableHTTPClientTransport(new URL(url)))
  return client
}

export async function appeler(name, args) {
  const client = await connecter()
  try {
    const r = await client.callTool({ name, arguments: args })
    return { erreur: !!r.isError, texte: firstText(r) }
  } finally {
    await client.close()
  }
}

const t0 = Date.now()
const client = await connecter()
check('connexion + initialize', true, `${Date.now() - t0} ms`)
check('nom du serveur', client.getServerVersion()?.name === 'achats-exemplia-exemple-fictif', JSON.stringify(client.getServerVersion()))
const instr = client.getInstructions() ?? ''
check('instructions : nom, règles, citer, ne pas inventer', /Achats Exemplia/.test(instr) && /Cite toujours ta source/.test(instr) && /n'est pas dans les fichiers/.test(instr))
check('instructions : le commentaire de connecteur.md est retiré', !/CARTE D'IDENTIT|commentaire/.test(instr) && !/<!--|-->/.test(instr))
check('instructions : liste des fichiers', /fournisseurs\.csv/.test(instr) && /stocks-entrepot\.xlsx › Stocks/.test(instr))

const { tools } = await client.listTools()
const names = tools.map((t) => t.name).sort()
const base = names.filter((n) => !n.startsWith('supabase_'))
check('4 outils de fichiers listés (+ 2 si Supabase est relié)', base.join(',') === 'chercher,filtrer_tableau,lire,sommaire' && [0, 2].includes(names.length - base.length), names.join(', '))
for (const t of tools) check(`description ${t.name}`, (t.description ?? '').length > 150 && t.annotations?.readOnlyHint === true)
check('filtrer_tableau décrit les tableaux et colonnes', /achats_2025_eur/.test(tools.find((t) => t.name === 'filtrer_tableau').description))
await testerWidget(client, check)
await client.close()

for (const [name, args, ok, attendErreur = false] of CAS) {
  const t = Date.now()
  const r = await appeler(name, args)
  check(`${name} ${JSON.stringify(args)}`, r.erreur === attendErreur && ok(r.texte), `${Date.now() - t} ms, ${r.texte.length} car.`)
  if (full || (!ok(r.texte) && r.texte)) console.log(r.texte.slice(0, 1500) + '\n')
}

const get = await fetch(url, { headers: { accept: 'application/json' } }).then((r) => r.json())
check('GET /mcp : fiche lisible pour la page', get.nom === 'Achats Exemplia (exemple fictif)' && get.fichiers.length === 6, `${get.fichiers.length} sources`)

if (!process.argv.includes('--sans-ajout')) await testerAjouts(url, appeler, check)

console.log(`\n${checks - failures}/${checks} vérifications réussies`)
process.exit(failures ? 1 : 0)
